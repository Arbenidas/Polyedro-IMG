import { Injectable } from '@angular/core';
import type { LocalGeneration, LocalTechnique, LocalVisualPrompt, SocialCanvasElement } from '@polyedro/contracts';
import { LocalVisualsService, canvasBlob, variedTechniquePlan, type VisualProposal } from './local-visuals.service';
import { GenerationService } from '../generation/generation.service';
import { RemoteAssetService } from '../editor/remote-asset.service';
import { CutoutService } from '../editor/cutout.service';
import type { CutoutEditorSource, CutoutSaveEvent } from '../editor/cutout-editor.component';
import type { LibraryAsset } from '../editor/editor.models';
import { runtimeConfig } from '../../core/runtime-config';
import { OpenAiImagesService } from '../studio/openai-images.service';

export type WorkbenchAsset = {localAssetId?:string;assetPath?:string};
export function assetReference(element:WorkbenchAsset){return element.assetPath??element.localAssetId;}

/** Component scoped: production references always point to private remote assets. */
@Injectable()
export class WorkbenchVisualsService {
  localMode=false;
  brandId='';
  constructor(private readonly local:LocalVisualsService,private readonly hosted:GenerationService,private readonly remote:RemoteAssetService,private readonly cutout:CutoutService,private readonly openai:OpenAiImagesService){}
  status(){return this.localMode?this.local.status():this.hosted.workbenchRequest<{ready:boolean;busy:boolean;reason?:string}>('status');}
  async proposal(context:string,technique:LocalTechnique,palette:string[],signal?:AbortSignal,purpose?:'stickers'):Promise<VisualProposal>{
    if(this.localMode)return this.local.proposal(context,technique,palette,signal,purpose);
    const result=await this.hosted.workbenchRequest<VisualProposal>('proposal',{context,technique,palette,...(purpose?{purpose}:{})},signal);
    if(!result.prompt||!Array.isArray(result.objects)||result.objects.length<2||result.objects.length>4||result.objects.some(o=>!o.description?.trim()))throw new Error('La propuesta de objetos está incompleta.');
    const mix=variedTechniquePlan(technique,result.objects.length);
    return {...result,prompt:{...result.prompt,technique,palette},styleMode:'varied',objects:result.objects.map((object,index)=>({...object,selected:true,technique:mix[index]??technique,techniqueMode:'auto'}))};
  }
  async store(blob:Blob,name:string,originalId?:string):Promise<WorkbenchAsset>{
    if(this.localMode)return {localAssetId:await this.local.store(blob,name,originalId)};
    if(!this.brandId)throw new Error('No se encontró la marca de esta pieza.');
    if(!['image/png','image/jpeg','image/webp'].includes(blob.type)||blob.size>8*1024*1024)throw new Error('Usa una imagen de menos de 8 MB.');
    const extension=blob.type==='image/jpeg'?'jpg':blob.type==='image/webp'?'webp':'png';
    const asset=await this.remote.upload({brandId:this.brandId,file:blob,name:`${name.replace(/\.(png|jpe?g|webp)$/i,'').trim().slice(0,240)||'Imagen'}.${extension}`,kind:'social-slide-art',tags:['workbench']});
    return {assetPath:asset.storage_path,localAssetId:undefined};
  }
  async image(input:{slideId:string;elementId:string;prompt:LocalVisualPrompt;description:string;mode?:'object'|'illustration';aspectRatio?:number;seed?:number},progress:(stage:string)=>void,signal:AbortSignal):Promise<WorkbenchAsset&{generation:LocalGeneration}>{
    const useOpenAi=runtimeConfig.imageProvider==='openai';
    if(this.localMode&&!useOpenAi)return this.local.image(input,progress,signal);
    progress('dibujar');
    // OpenAI dibuja los objetos ya recortados (fondo transparente): no hace falta el modelo de quitar fondos.
    const result:{image:string;model:string;provider:string;transparent?:boolean}=useOpenAi
      ?await this.openai.generate({operation:'image',description:input.description,prompt:input.prompt,mode:input.mode??'object',aspectRatio:input.aspectRatio},signal)
      :await this.hosted.workbenchRequest<{image:string;model:string;provider:string}>('image',input,signal);
    signal.throwIfAborted();
    if(!/^data:image\/(png|jpeg|webp);base64,/.test(result.image))throw new Error('La API no devolvió una imagen válida.');
    const original=await (await fetch(result.image,{signal})).blob();
    const bitmap=await createImageBitmap(original);const width=bitmap.width,height=bitmap.height;bitmap.close();
    progress('guardar');const originalRef=await this.store(original,input.description+' · original');
    let imageRef=originalRef,maskRef:WorkbenchAsset|undefined,cutoutFailed=false,cutoutError:string|undefined;
    if(input.mode!=='illustration'&&!result.transparent){
      try{
        progress('recortar');
        const cut=await this.cutout.removeBackground(original,()=>progress('recortar'),signal);
        signal.throwIfAborted();const canvas=document.createElement('canvas');canvas.width=cut.width;canvas.height=cut.height;
        const ctx=canvas.getContext('2d')!;ctx.putImageData(new ImageData(new Uint8ClampedArray(cut.pixels),cut.width,cut.height),0,0);
        progress('guardar');imageRef=await this.store(await canvasBlob(canvas),input.description+' · recortado');
        const mask=new Uint8ClampedArray(cut.pixels.length);for(let i=0;i<mask.length;i+=4){mask[i]=mask[i+1]=mask[i+2]=255;mask[i+3]=cut.pixels[i+3];}
        ctx.putImageData(new ImageData(mask,cut.width,cut.height),0,0);maskRef=await this.store(await canvasBlob(canvas),'Máscara');
      }catch(error){if(signal.aborted)throw error;cutoutFailed=true;cutoutError=error instanceof Error?error.message:String(error);}
    }
    signal.throwIfAborted();
    return {...imageRef,generation:{prompt:input.prompt,description:input.description,model:result.model,provider:result.provider,mode:input.mode??'object',width,height,createdAt:new Date().toISOString(),originalAssetPath:originalRef.assetPath,originalAssetId:originalRef.localAssetId,maskAssetPath:maskRef?.assetPath,cutoutFailed,cutoutError}};
  }
  async rewrite(input:{slideId:string;elementId:string;text:string;context:string;instruction:string},progress:(stage:string)=>void,signal:AbortSignal){
    if(this.localMode)return this.local.rewrite(input,progress,signal);
    progress('preparar');const result=await this.hosted.workbenchRequest<{text:string}>('rewrite',input,signal);
    if(!result.text?.trim())throw new Error('La nueva redacción está vacía.');return result.text;
  }
  draft<T>(kind:'carousel',input:Record<string,unknown>,signal:AbortSignal){return this.localMode?this.local.draft<T>(kind,input,signal):this.hosted.workbenchRequest<T>('slide',input,signal);}
  private async remoteBlob(path:string,signal:AbortSignal){
    const {data,error}=await this.remote.signedUrl(path);if(error||!data?.signedUrl)throw error??new Error('No se encontró el original.');
    const response=await fetch(data.signedUrl,{signal});if(!response.ok)throw new Error('No se pudo descargar el original.');return response.blob();
  }
  async review(element:SocialCanvasElement,slideId:string,signal:AbortSignal):Promise<{source:CutoutEditorSource;release:()=>void}>{
    const generation=element.generation;if(!generation)throw new Error('Esta imagen no tiene original.');
    if(!this.localMode){
      if(!generation.originalAssetPath)throw new Error('Esta imagen solo tiene un original local. Ábrela en su navegador de origen.');
      const blob=await this.remoteBlob(generation.originalAssetPath,signal);const id=generation.originalAssetPath;
      const asset={id,name:generation.description,kind:'illustration',format:'png',source:'ai',themes:[],tags:[],style:'hosted',colors:generation.prompt.palette,aspectRatio:generation.width/generation.height,compatibleBackgrounds:['light','dark','color'],hash:id,useCount:0,createdAt:generation.createdAt,version:1} as LibraryAsset;
      const now=new Date().toISOString();const existing=generation.maskAssetPath?{outputAssetId:element.assetPath??id,sourceAssetId:id,alphaMask:await this.remoteBlob(generation.maskAssetPath,signal),modelId:'manual',modelRevision:'1',outlineColor:generation.cutoutStyle?.outlineColor??'#ffffff',outlineWidth:generation.cutoutStyle?.outlineWidth??0,shadowBlur:generation.cutoutStyle?.shadowBlur??0,createdAt:now,updatedAt:now}:undefined;
      signal.throwIfAborted();return {source:{asset,blob,existing},release:()=>{}};
    }
    // Keep the local model lease until the user closes the manual editor.
    return new Promise((resolve,reject)=>{void this.local.exclusive(async()=>{
      const job=await this.local.reviewLease(slideId,element.id,signal);let heartbeat:ReturnType<typeof setInterval>|undefined;
      try{
        const id=generation.originalAssetId;if(!id)throw new Error('No se encontró el original local.');
        const asset=await this.local.library.asset(id),blob=await this.local.library.readLargeBlob(id);if(!asset||!blob)throw new Error('No se encontró el original.');
        const existing=await this.local.library.cutout(element.localAssetId??'');signal.throwIfAborted();
        await new Promise<void>(done=>{const release=()=>{signal.removeEventListener('abort',release);done();};signal.addEventListener('abort',release,{once:true});heartbeat=setInterval(()=>{void this.local.api<{state:string}>('/jobs/'+job.id).then(j=>{if(j.state==='cancelled')release();}).catch(()=>{});},10000);resolve({source:{asset,blob,existing},release});});
      }finally{if(heartbeat)clearInterval(heartbeat);await this.local.api('/jobs/'+job.id,'DELETE').catch(()=>{});}
    },signal).catch(reject);});
  }
  async saveCutout(event:CutoutSaveEvent){
    const image=await this.store(event.resultBlob,'Recorte revisado',event.sourceAssetId),mask=await this.store(event.alphaMask,'Máscara revisada',event.sourceAssetId);
    if(this.localMode){const now=new Date().toISOString();await this.local.library.saveCutout({outputAssetId:image.localAssetId!,sourceAssetId:event.sourceAssetId,alphaMask:event.alphaMask,modelId:'manual',modelRevision:'1',outlineColor:event.outlineColor,outlineWidth:event.outlineWidth,shadowBlur:event.shadowBlur,createdAt:now,updatedAt:now});}
    return {image,mask};
  }
}
