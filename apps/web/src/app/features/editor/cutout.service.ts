import { runtimeConfig } from '../../core/runtime-config';
import { Injectable } from '@angular/core';
export type BackgroundRemovalProgress={label:string;progress?:number};
export type BackgroundRemovalResult={width:number;height:number;pixels:Uint8ClampedArray};
@Injectable({providedIn:'root'})
export class CutoutService {
  removeBackground(blob:Blob,onProgress:(progress:BackgroundRemovalProgress)=>void,signal?:AbortSignal,ownsModelLease=false):Promise<BackgroundRemovalResult>{
    if(runtimeConfig.devNoAuth&&!ownsModelLease)return this.reserved(blob,onProgress,signal??new AbortController().signal);
    return this.runWorker(blob,onProgress,signal);
  }
  private async reserved(blob:Blob,onProgress:(progress:BackgroundRemovalProgress)=>void,signal:AbortSignal){
    if(!navigator.locks)throw new Error('No se pueden coordinar los modelos entre pestañas.');
    return navigator.locks.request('polyedro-local-models',{mode:'exclusive',signal},async()=>{
      const base=runtimeConfig.apiBaseUrl+'/visuals/local';
      const api=async(path:string,method='GET',body?:unknown)=>{const response=await fetch(base+path,{method,headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});const value=await response.json();if(!response.ok)throw new Error(value.error??'No se pudo reservar el runtime local.');return value as {id:string;state:string;error?:string};};
      let job:{id:string}|undefined;let heartbeat:ReturnType<typeof setInterval>|undefined;const operation=new AbortController();const combined=AbortSignal.any([signal,operation.signal]);
      try{onProgress({label:'Esperando a que los modelos liberen la memoria…'});job=await api('/jobs','POST',{kind:'cutout',slideId:'library',elementId:crypto.randomUUID()});
        while(true){combined.throwIfAborted();const state=await api('/jobs/'+job.id);if(state.state==='ready')break;if(state.state==='failed'||state.state==='cancelled')throw new Error(state.error??'Recorte cancelado.');await new Promise(resolve=>setTimeout(resolve,500));}
        heartbeat=setInterval(()=>{void api('/jobs/'+job!.id).then(j=>{if(j.state==='cancelled')operation.abort();}).catch(()=>{});},10_000);
        const result=await this.runWorker(blob,onProgress,combined);await api('/jobs/'+job.id+'/finish','POST',{});return result;
      }finally{if(heartbeat)clearInterval(heartbeat);if(job)await api('/jobs/'+job.id,'DELETE').catch(()=>{});}
    });
  }
  private runWorker(blob:Blob,onProgress:(progress:BackgroundRemovalProgress)=>void,signal?:AbortSignal):Promise<BackgroundRemovalResult>{
    if(signal?.aborted)return Promise.reject(new DOMException('Recorte cancelado','AbortError'));
    return new Promise((resolve,reject)=>{
      let worker:Worker;let retried=false;
      const cleanup=()=>{worker?.terminate();signal?.removeEventListener('abort',abort);};
      const abort=()=>{cleanup();reject(new DOMException('Recorte cancelado','AbortError'));};
      const start=(forceWasm=false)=>{
        worker=new Worker(new URL('./background-removal.worker',import.meta.url),{type:'module'});
        worker.onmessage=({data}:MessageEvent<Record<string,unknown>>)=>{
          if(data['type']==='state'){onProgress({label:String(data['label']??'Preparando recorte…')});return;}
          if(data['type']==='progress'){const raw=typeof data['progress']==='number'?data['progress']:undefined;onProgress({label:'Descargando el modelo de recorte…',progress:raw===undefined?undefined:raw<=1?raw*100:raw});return;}
          if(data['type']==='error'){
            console.warn('[Polyedro recorte]',data['message']);
            if(data['retryWithWasm']&&!retried&&!signal?.aborted){retried=true;worker.terminate();onProgress({label:'WebGPU no admite este modelo. Preparando modo compatible…'});start(true);return;}
            cleanup();reject(new Error(String(data['message']??'No se pudo ejecutar el recorte automático.')));return;
          }
          if(data['type']==='result'){cleanup();resolve({width:Number(data['width']),height:Number(data['height']),pixels:new Uint8ClampedArray(data['pixels'] as ArrayBuffer)});}
        };
        worker.onerror=event=>{console.warn('[Polyedro recorte]',event.message);cleanup();reject(new Error(event.message||'El worker de recorte dejó de responder.'));};
        worker.postMessage({blob,forceWasm});
      };
      signal?.addEventListener('abort',abort,{once:true});start();
    });
  }
}
