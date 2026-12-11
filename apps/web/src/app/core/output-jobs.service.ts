import { Injectable, computed, signal } from "@angular/core";
import { WorkspaceService, type OutputJob } from "../features/workspace/workspace.service";
import { runtimeConfig } from "./runtime-config";

@Injectable({providedIn:"root"})
export class OutputJobsService {
  readonly jobs=signal<OutputJob[]>([]);
  readonly active=computed(()=>this.jobs().filter(job=>job.status==="queued"||job.status==="running"));
  readonly latest=computed(()=>this.active()[0]??this.jobs()[0]??null);
  readonly enabled=runtimeConfig.outputJobsEnabled;
  private timer:ReturnType<typeof setTimeout>|undefined;
  private started=false;
  private generation=0;
  private readonly listeners=new Set<(jobs:OutputJob[])=>void>();
  constructor(private readonly workspace:WorkspaceService){}

  subscribe(listener:(jobs:OutputJob[])=>void){this.listeners.add(listener);listener(this.jobs());return()=>this.listeners.delete(listener);}
  private publish(jobs:OutputJob[]){this.jobs.set(jobs);for(const listener of this.listeners){try{listener(jobs);}catch{/* One detached view must not interrupt the others. */}}}

  start(){if(this.started||this.workspace.local||!this.enabled)return;this.started=true;this.generation++;void this.refresh(this.generation);}
  clear(){this.started=false;this.generation++;if(this.timer)clearTimeout(this.timer);this.timer=undefined;this.publish([]);}
  async refresh(generation=this.generation){
    if(!this.started||generation!==this.generation)return;
    try{const jobs=await this.workspace.api<OutputJob[]>("/output-jobs");if(generation!==this.generation)return;this.publish(jobs);}
    catch(error){
      // Keep the last successful snapshot visible during a temporary API
      // outage; dropping it would make completed work look lost.
      if(error instanceof DOMException&&error.name==="AbortError")return;
    }
    finally{if(this.started&&generation===this.generation){if(this.timer)clearTimeout(this.timer);this.timer=setTimeout(()=>void this.refresh(generation),this.active().length?8_000:45_000);}}
  }
  async cancel(id:string){const generation=this.generation;const updated=await this.workspace.cancelOutputJob(id);if(generation===this.generation)this.publish([updated,...this.jobs().filter(item=>item.id!==id)]);return updated;}
  upsert(job:OutputJob){this.publish([job,...this.jobs().filter(item=>item.id!==job.id)].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)));}
}
