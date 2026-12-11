import { Injectable } from '@angular/core';
import type { LocalGeneration, LocalTechnique, LocalVisualPrompt } from '@polyedro/contracts';
import { runtimeConfig } from '../../core/runtime-config';
import { LocalLibraryService } from '../editor/local-library.service';
import { CutoutService } from '../editor/cutout.service';
import type { LibraryAsset } from '../editor/editor.models';
import { variedTechniquePlan } from './local-visual-techniques';
export { variedTechniquePlan } from './local-visual-techniques';

export type VisualProposal={prompt:LocalVisualPrompt;styleMode?:'varied'|'unified';objects:Array<{description:string;selected:boolean;technique:LocalTechnique;techniqueMode?:'auto'|'manual';state?:'done'|'failed';error?:string}>};
export type VisualJob={id:string;slideId:string;elementId:string;state:'running'|'ready'|'completed'|'failed'|'cancelled';stage:string;error?:string;result?:Record<string,unknown>};
export const LOCAL_TECHNIQUES:Array<{id:LocalTechnique;label:string}>=[{id:'screenprint',label:'Serigrafía sobre papel'},{id:'risograph',label:'Risografía'},{id:'paper-collage',label:'Collage de papel'},{id:'woodcut',label:'Xilografía'},{id:'technical-watercolor',label:'Acuarela técnica'},{id:'photographic-duotone',label:'Duotono tramado'},{id:'editorial-photography',label:'Fotografía editorial'},{id:'clay-sculpture',label:'Escultura de arcilla'},{id:'ink-drawing',label:'Dibujo a tinta'},{id:'pencil-study',label:'Estudio a lápiz'},{id:'gouache',label:'Gouache'},{id:'vector-editorial',label:'Ilustración gráfica'}];
@Injectable({providedIn:'root'})
export class LocalVisualsService {
  private readonly base=runtimeConfig.apiBaseUrl+'/visuals/local';
  private readonly modelKey='polyedro-local-text-model';
  private readonly urls=new Map<string,string>();
  constructor(readonly library:LocalLibraryService,private readonly cutout:CutoutService){}
  async api<T>(path:string,method='GET',body?:unknown,signal?:AbortSignal):Promise<T>{
    if(!runtimeConfig.devNoAuth)throw new Error('La generación local solo está disponible en desarrollo en este Mac.');
    const payload=body&&typeof body==='object'&&!Array.isArray(body)?{...(body as Record<string,unknown>),model:(body as Record<string,unknown>)['model']??this.selectedModel()}:body;
    const response=await fetch(this.base+path,{method,headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(payload):undefined,signal});
    const data=await response.json().catch(()=>null);
    if(!response.ok)throw new Error(typeof data?.error==='string'?data.error:data?.error?.message??'No se pudo conectar al runtime local.');return data as T;
  }
  /** Borrador con el flujo de producción (mismo prompt, validación y reparación), sin guardarlo en el servidor. */
  output<T>(input:Record<string,unknown>,signal?:AbortSignal){return this.api<T>('/output','POST',input,signal);}
  /** Imagen de portada del carrusel v2 con el mismo prompt que producción. */
  carouselArt(input:Record<string,unknown>){return this.api<{image:string}>('/carousel-art','POST',input);}
  selectedModel(){try{return localStorage.getItem(this.modelKey)||'qwen3.5:9b';}catch{return 'qwen3.5:9b';}}
  selectModel(model:string){if(!/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,119}$/.test(model))throw new Error('El nombre del modelo local no es válido.');localStorage.setItem(this.modelKey,model);}
  status(){return this.api<{ready:boolean;busy:boolean;runtime?:boolean;qwen?:boolean;weights?:boolean;metal?:boolean;reason?:string;model?:string;models?:string[]}>('/status?model='+encodeURIComponent(this.selectedModel()));}
  async exclusive<T>(work:()=>Promise<T>,signal?:AbortSignal):Promise<T>{
    if(!navigator.locks)throw new Error('Este navegador no permite coordinar modelos entre pestañas. Usa Chrome, Edge o Safari actualizado.');
    return navigator.locks.request('polyedro-local-models',{mode:'exclusive',signal},work);
  }
  proposal(context:string,technique:LocalTechnique,palette:string[],signal?:AbortSignal,purpose?:'stickers'){return this.exclusive(async()=>{
    const result=await this.api<VisualProposal>('/proposal','POST',{context,technique,palette,...(purpose?{purpose}:{})},signal);
    const mix=variedTechniquePlan(technique,result.objects.length);
    return {...result,styleMode:'varied' as const,objects:result.objects.map((o,index)=>({...o,selected:true,technique:mix[index]??technique,techniqueMode:'auto' as const}))};
  },signal);}
  private async poll(id:string,progress:(stage:string)=>void,signal:AbortSignal){
    while(true){signal.throwIfAborted();const job=await this.api<VisualJob>('/jobs/'+id,'GET',undefined,signal);progress(job.stage);
      if(job.state==='ready'||job.state==='completed')return job;
      if(job.state==='failed'||job.state==='cancelled')throw new Error(job.error||'Trabajo cancelado.');
      await new Promise<void>((resolve,reject)=>{const abort=()=>{clearTimeout(timer);reject(new DOMException('Cancelado','AbortError'));};const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},700);signal.addEventListener('abort',abort,{once:true});});
    }
  }
  async store(blob:Blob,name:string,originalId?:string):Promise<string>{
    const bitmap=await createImageBitmap(blob);const aspectRatio=bitmap.width/bitmap.height;bitmap.close();
    const id=crypto.randomUUID();const asset:LibraryAsset={id,name,kind:'illustration',format:blob.type==='image/jpeg'?'jpeg':blob.type==='image/webp'?'webp':'png',source:'ai',themes:[],tags:['local-social'],style:'local',colors:[],aspectRatio,compatibleBackgrounds:['light','dark','color'],hash:id,useCount:0,createdAt:new Date().toISOString(),version:1,derivedFromAssetId:originalId};
    await this.library.saveAsset(asset,{deduplicate:false});await this.library.writeLargeBlob(id,blob);return id;
  }
  async resolve(id:string){if(this.urls.has(id))return this.urls.get(id)!;const blob=await this.library.readLargeBlob(id);if(!blob)throw new Error('No se encontró el asset local. Abre la pieza en el navegador donde la guardaste.');const url=URL.createObjectURL(blob);this.urls.set(id,url);return url;}
  async image(input:{slideId:string;elementId:string;prompt:LocalVisualPrompt;description:string;mode?:'object'|'illustration';orientation?:'landscape'|'portrait'|'square';seed?:number},progress:(stage:string)=>void,signal:AbortSignal){
    return this.exclusive(async()=>{
      const operation=new AbortController();signal=AbortSignal.any([signal,operation.signal]);let heartbeat:ReturnType<typeof setInterval>|undefined;let job:VisualJob|undefined;
      try{
        progress('preparar');job=await this.api<VisualJob>('/jobs','POST',{kind:'image',...input});signal.throwIfAborted();
        const ready=await this.poll(job.id,progress,signal);heartbeat=setInterval(()=>{void this.api<VisualJob>('/jobs/'+job!.id).then(j=>{if(j.state==='cancelled')operation.abort();}).catch(()=>{});},10_000);const response=await fetch(this.base+'/jobs/'+job.id+'/image',{signal});if(!response.ok)throw new Error('No se pudo recuperar la imagen terminada.');const original=await response.blob();
        progress('guardar');const originalAssetId=await this.store(original,input.description);
        let localAssetId=originalAssetId,maskAssetId:string|undefined,cutoutFailed=false,cutoutError:string|undefined;
        if(input.mode!=='illustration'){
          try{progress('recortar');const cut=await this.cutout.removeBackground(original,()=>progress('recortar'),signal,true);signal.throwIfAborted();
            const canvas=document.createElement('canvas');canvas.width=cut.width;canvas.height=cut.height;const ctx=canvas.getContext('2d')!;ctx.putImageData(new ImageData(new Uint8ClampedArray(cut.pixels),cut.width,cut.height),0,0);
            localAssetId=await this.store(await canvasBlob(canvas),input.description+' · recortado',originalAssetId);
            const pixels=new Uint8ClampedArray(cut.pixels.length);for(let i=0;i<pixels.length;i+=4){pixels[i]=pixels[i+1]=pixels[i+2]=255;pixels[i+3]=cut.pixels[i+3];}ctx.putImageData(new ImageData(pixels,cut.width,cut.height),0,0);maskAssetId=await this.store(await canvasBlob(canvas),'Máscara',originalAssetId);
            const now=new Date().toISOString();await this.library.saveCutout({outputAssetId:localAssetId,sourceAssetId:originalAssetId,alphaMask:await this.library.readLargeBlob(maskAssetId) as Blob,modelId:'onnx-community/ISNet-ONNX',modelRevision:'3fe6e3db3e32c69aadde61fe388ddb1a0574440c',outlineColor:'#ffffff',outlineWidth:0,shadowBlur:0,createdAt:now,updatedAt:now});
          }catch(error){if(signal.aborted)throw error;cutoutFailed=true;cutoutError=error instanceof Error?error.message:String(error);console.warn("[Polyedro recorte]",cutoutError);}
        }
        signal.throwIfAborted();progress('guardar');
        const generation={...ready.result,createdAt:new Date().toISOString(),originalAssetId,maskAssetId,cutoutFailed,cutoutError} as LocalGeneration;
        await this.api('/jobs/'+job.id+'/finish','POST',{});return {localAssetId,generation};
      }finally{if(heartbeat)clearInterval(heartbeat);if(job)await this.api('/jobs/'+job.id,'DELETE').catch(()=>{});}
    },signal);
  }
  async rewrite(input:{slideId:string;elementId:string;text:string;context:string;instruction:string},progress:(stage:string)=>void,signal:AbortSignal){return this.exclusive(async()=>{
    let job:VisualJob|undefined;try{job=await this.api('/jobs','POST',{kind:'text',...input});signal.throwIfAborted();const result=await this.poll(job!.id,progress,signal);await this.api('/jobs/'+job!.id+'/finish','POST',{});return String(result.result?.['text']??'');}finally{if(job)await this.api('/jobs/'+job.id,'DELETE').catch(()=>{});}
  },signal);}
  async draft<T>(kind:'topic'|'article'|'carousel'|'ideas'|'script',input:Record<string,unknown>,signal:AbortSignal){return this.exclusive(async()=>{
    let job:VisualJob|undefined;try{job=await this.api('/jobs','POST',{kind,slideId:crypto.randomUUID(),elementId:kind,...input});const ready=await this.poll(job!.id,()=>{},signal);await this.api('/jobs/'+job!.id+'/finish','POST',{});return ready.result as T;}finally{if(job)await this.api('/jobs/'+job.id,'DELETE').catch(()=>{});}
  },signal);}
  async reviewLease(slideId:string,elementId:string,signal:AbortSignal){const job=await this.api<VisualJob>('/jobs','POST',{kind:'cutout',slideId,elementId});try{await this.poll(job.id,()=>{},signal);return job;}catch(error){await this.api('/jobs/'+job.id,'DELETE').catch(()=>{});throw error;}}
}
export function canvasBlob(canvas:HTMLCanvasElement){return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('No se pudo guardar el PNG.')),'image/png'));}
