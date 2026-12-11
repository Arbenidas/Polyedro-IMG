import { runtimeConfig } from "../../core/runtime-config";
import { Injectable } from "@angular/core";
import { SupabaseService } from "../../supabase.service";
import { parseExpansion, searchTerm } from "./radar.logic";
import type { ExpansionLevel, RadarExpansion, RadarItem, RadarRun } from "./radar.logic";
import { backendHeaders } from "../../core/coordinated-backend";
import { AiProviderPreferencesService } from "../../core/ai-provider-preferences.service";
import type { Database, Json } from "@polyedro/contracts/database";

type PublicStory = Database["public"]["Tables"]["editorial_public_radar_items"]["Row"];
type PublicState = Database["public"]["Tables"]["editorial_public_radar_state"]["Row"];

/** Qué parte del archivo se pide. `all` es todo lo que ha pasado por el radar,
 *  incluido lo que descartaste: saber qué dijiste que no también es historial. */
export type ArchiveScope = "saved" | "used" | "all";

/** Techo de una consulta del archivo. A diez temas al día son unos ocho meses;
 *  el filtro y el buscador van al servidor justamente para no depender de esto. */
export const ARCHIVE_LIMIT = 300;

@Injectable({ providedIn: "root" })
export class RadarService {
  constructor(private readonly supabase: SupabaseService, private readonly providers: AiProviderPreferencesService) {}

  /** Vista rápida o detalle de un tema. Se generan la primera vez que alguien los pide y quedan guardados. */
  async expand(brandId: string, item: RadarItem, level: ExpansionLevel, signal?: AbortSignal): Promise<RadarExpansion> {
    const current = parseExpansion(item.expansion);
    if (current[level]) return current;
    const headers: Record<string, string> = { "Content-Type": "application/json", "X-Polyedro-Text-Provider": this.providers.generation(), ...backendHeaders(runtimeConfig.backendRevision) };
    let url: string; let body: Record<string, unknown>;
    if (runtimeConfig.devNoAuth) {
      url = runtimeConfig.apiBaseUrl + "/radar/local/expansion";
      body = { level, item: { title: item.title, summary_es: item.summary_es, publisher: item.publisher, published_at: item.published_at, citations: item.citations, score_breakdown: item.score_breakdown, knowledge_brief: item.knowledge_brief }, quick: current.quick ?? null };
    } else {
      const { data } = await this.supabase.client.auth.getSession();
      headers["Authorization"] = `Bearer ${data.session?.access_token ?? ""}`;
      url = `${runtimeConfig.apiBaseUrl}/radar/items/${encodeURIComponent(item.id)}/expansion`;
      body = { brandId, level };
    }
    const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), cache: "no-store",
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(90_000)]) : AbortSignal.timeout(90_000) });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.error?.message ?? result?.message ?? (level === "quick" ? "No se pudo preparar la vista rápida." : "No se pudo preparar el detalle."));
    const merged = { ...(item.expansion && typeof item.expansion === "object" && !Array.isArray(item.expansion) ? item.expansion : {}), ...(result?.expansion ?? {}) } as Json;
    if (runtimeConfig.devNoAuth) this.saveLocalExpansion(brandId, item.id, merged);
    return parseExpansion(merged);
  }
  private saveLocalExpansion(brandId: string, itemId: string, expansion: Json) {
    try {
      const feed = this.localFeed(brandId);
      localStorage.setItem(this.key(brandId), JSON.stringify({ ...feed, items: feed.items.map((i) => i.id === itemId ? { ...i, expansion } : i) }));
    } catch { /* sin almacenamiento local: se vuelve a generar la próxima vez */ }
  }

  private key(brandId:string){return 'polyedro-local-radar:'+brandId;}
  private localFeed(brandId:string):{run:RadarRun|null;items:RadarItem[]}{try{return JSON.parse(localStorage.getItem(this.key(brandId))??'{"run":null,"items":[]}');}catch{return {run:null,items:[]};}}
  private mergeLocalFeed(brandId:string,result:{run:RadarRun;items:RadarItem[]}) {
    const previous=this.localFeed(brandId);const records=new Map(previous.items.map(item=>[item.id,item]));
    for(const item of result.items as RadarItem[]){const old=records.get(item.id);records.set(item.id,{...item,brand_id:brandId,...(old?{status:old.status,first_seen_at:old.first_seen_at,saved_at:old.saved_at,used_at:old.used_at,opened_at:old.opened_at,dismissed_at:old.dismissed_at}:{})});}
    const items=[...records.values()].sort((a,b)=>a.position-b.position||b.last_seen_at.localeCompare(a.last_seen_at));
    const retained=items.filter(i=>['saved','used','dismissed','discarded'].includes(i.status));const rest=items.filter(i=>!['saved','used','dismissed','discarded'].includes(i.status)).slice(0,300);
    localStorage.setItem(this.key(brandId),JSON.stringify({run:{...result.run,brand_id:brandId},items:[...retained,...rest]}));
  }
  async refreshLocalRss(brandId:string,interests:string[]=[],signal?:AbortSignal):Promise<{run:RadarRun;items:RadarItem[];failures:Array<{source:string;message:string}>;warning?:string}>{
    const response=await fetch(runtimeConfig.apiBaseUrl+'/radar/local/refresh',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({interests}),signal,cache:'no-store'});
    const data=await response.json().catch(()=>null);
    if(!response.ok||!data?.items)throw new Error(data?.error??'No se pudo actualizar el radar oficial.');
    const result={run:data.run as RadarRun,items:data.items as RadarItem[],failures:(data.failures??[]) as Array<{source:string;message:string}>};
    this.mergeLocalFeed(brandId,result);return result;
  }
  async refreshLocal(brandId:string,interests:string[]=[],progress?:(stage:string)=>void,signal?:AbortSignal):Promise<{run:RadarRun;items:RadarItem[];failures:Array<{source:string;message:string}>;warning?:string}>{
    try {
      const result=await this.localRun<{run:RadarRun;items:RadarItem[];failures:Array<{source:string;message:string}>;warning?:string}>('refresh-radar',{interests,model:this.localModel()},progress,signal);
      this.mergeLocalFeed(brandId,result);return result;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      progress?.('Leyendo fuentes editoriales y rankeando por tracción…');
      const fallback=await this.refreshLocalRss(brandId,interests,signal);
      return {...fallback,warning:'Radar actualizado con fuentes oficiales y ranking de tracción.'};
    }
  }
  async refreshLocalIndex(progress?:(stage:string)=>void,signal?:AbortSignal){return this.localRun<{indexedDocuments:number;documentCount:number;indexBytes:number;sources:Array<{source:string;status:string;documents?:number;message?:string}>}>('refresh-index',{},progress,signal);}
  private localModel(){try{return localStorage.getItem('polyedro-local-text-model')??'qwen3.5:9b';}catch{return 'qwen3.5:9b';}}
  private async localRun<T>(operation:string,body:Record<string,unknown>,progress?:(stage:string)=>void,signal?:AbortSignal):Promise<T>{
    const base=runtimeConfig.apiBaseUrl+'/radar/local/runs';const controller=new AbortController();const active=signal?AbortSignal.any([signal,controller.signal]):controller.signal;let id='';
    const request=async(path:string,method='GET',payload?:unknown)=>{const response=await fetch(base+path,{method,headers:payload?{'Content-Type':'application/json'}:undefined,body:payload?JSON.stringify(payload):undefined,signal:active,cache:'no-store'});const data=await response.json().catch(()=>null);if(!response.ok)throw new Error(typeof data?.error==='string'?data.error:data?.error?.message??data?.message??'No se pudo completar el trabajo local.');return data as {id:string;state:string;stage:string;message?:string;result?:T};};
    try{const started=await request('','POST',{operation,...body});id=started.id;if(!id)throw new Error('La API local no devolvió el identificador del trabajo.');
      while(true){active.throwIfAborted();const job=await request('/'+encodeURIComponent(id));progress?.(job.stage);if(job.state==='completed'||job.state==='partial'){if(!job.result)throw new Error(job.message||'El trabajo no devolvió resultados.');return job.result;}if(job.state==='cancelled'&&job.result){const partial=job.result as T&{warning?:string};partial.warning=partial.warning||'Se canceló el trabajo y se conservaron los resultados locales ya reunidos.';return partial;}if(job.state==='failed'||job.state==='cancelled')throw new Error(job.message||'El trabajo local no terminó.');
        await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>{active.removeEventListener('abort',abort);resolve();},850);const abort=()=>{clearTimeout(timer);reject(new DOMException('Cancelado','AbortError'));};active.addEventListener('abort',abort,{once:true});});}
    }catch(error){if(id&&active.aborted)void fetch(base+'/'+encodeURIComponent(id),{method:'DELETE',keepalive:true}).catch(()=>{});throw error;}
  }
  async latestFeed(brandId: string): Promise<{ run: RadarRun | null; items: RadarItem[] }> {
    if(runtimeConfig.devNoAuth){
      const feed=this.localFeed(brandId);
      if(feed.items.length>0)return {...feed,items:feed.items.filter(i=>i.run_id===feed.run?.id)};
      try {
        const response=await fetch(runtimeConfig.apiBaseUrl+'/radar/local',{cache:'no-store'});
        if(response.ok){
          const data=await response.json();
          if(Array.isArray(data?.items)&&data.items.length){
            this.mergeLocalFeed(brandId,{run:data.run as RadarRun,items:data.items as RadarItem[]});
            const fresh=this.localFeed(brandId);
            return {...fresh,items:fresh.items.filter(i=>i.run_id===fresh.run?.id)};
          }
        }
      } catch { /* sin conexión al backend aún: muestra estado vacío amigable */ }
      return {run:null,items:[]};
    }
    const { data: feed, error: feedError } = await this.supabase.client.rpc("latest_editorial_radar", { p_brand_id: brandId });
    if (feedError) throw feedError;
    return feed ? feed as unknown as { run: RadarRun; items: RadarItem[] } : { run: null, items: [] };
  }

  /** Public, curated stories plus this account's private read/save state. */
  async publicFeed(brandId: string): Promise<RadarItem[]> {
    if(runtimeConfig.devNoAuth)return [];
    const [{data:userResult,error:userError},{data:rows,error}] = await Promise.all([
      this.supabase.client.auth.getUser(),
      this.supabase.client.from("editorial_public_radar_items").select("*").eq("active",true).order("published_at",{ascending:false}).limit(100),
    ]);
    if(userError||!userResult.user||userResult.user.is_anonymous)throw userError??new Error("Inicia sesión para consultar el radar.");
    if(error)throw error;
    const stories=(rows??[]) as PublicStory[];
    if(!stories.length)return [];
    const ids=stories.map(story=>story.id);
    const {data:states,error:stateError}=await this.supabase.client.from("editorial_public_radar_state")
      .select("*").eq("owner_id",userResult.user.id).in("item_id",ids);
    if(stateError)throw stateError;
    const byId=new Map((states??[]).map(state=>[state.item_id,state]));
    return stories.map((story,index)=>this.mapPublicStory(story,brandId,userResult.user.id,byId.get(story.id),index));
  }

  async run(id: string): Promise<RadarRun | null> {
    const { data, error } = await this.supabase.client.from("editorial_radar_runs").select("*").eq("id", id).maybeSingle();
    if (error) throw error; return data;
  }

  /** Latest attempt is independent of the last feed that has publishable items. */
  async latestAttempt(brandId: string): Promise<RadarRun | null> {
    if(runtimeConfig.devNoAuth)return this.localFeed(brandId).run;
    const {data,error}=await this.supabase.client.from("editorial_radar_runs").select("*")
      .eq("brand_id",brandId).order("started_at",{ascending:false}).limit(1).maybeSingle();
    if(error)throw error;return data;
  }


  /**
   * El archivo: temas de TODAS las corridas, no solo la última. `latestFeed`
   * filtra por `run_id`, así que un tema guardado ayer seguía en la base pero
   * ya no había ninguna consulta que lo pidiera.
   */
  async archive(
    brandId: string,
    scope: ArchiveScope,
    options: { lane?: string; query?: string } = {},
  ): Promise<RadarItem[]> {
    if(runtimeConfig.devNoAuth){const term=(options.query??'').trim().toLocaleLowerCase('es');return this.localFeed(brandId).items.filter(i=>(scope==='all'||i.status===scope)&&(!options.lane||i.category===options.lane)&&`${i.title} ${i.publisher} ${i.summary_es} ${i.canonical_url}`.toLocaleLowerCase('es').includes(term));}
    let request = this.supabase.client
      .from("editorial_radar_items")
      .select("*")
      .eq("brand_id", brandId);
    if (scope !== "all") request = request.eq("status", scope);
    if (options.lane) request = request.eq("category", options.lane);
    const term = searchTerm(options.query);
    if (term) request = request.or(`title.ilike.*${term}*,summary_es.ilike.*${term}*`);
    const { data, error } = await request
      .order("first_seen_at", { ascending: false })
      .limit(ARCHIVE_LIMIT);
    if (error) throw error;
    return data ?? [];
  }

  async item(brandId: string, itemId: string): Promise<RadarItem | null> {
    if(runtimeConfig.devNoAuth)return this.localFeed(brandId).items.find(i=>i.id===itemId)??null;
    const { data, error } = await this.supabase.client.rpc("editorial_radar_item_snapshot",{p_brand_id:brandId,p_item_id:itemId});
    if (error) throw error;
    if(data)return data as unknown as RadarItem;
    const {data:story,error:storyError}=await this.supabase.client.from("editorial_public_radar_items").select("*").eq("id",itemId).eq("active",true).maybeSingle();
    if(storyError)throw storyError;if(!story)return null;
    const {data:userResult,error:userError}=await this.supabase.client.auth.getUser();
    if(userError||!userResult.user)throw userError??new Error("Inicia sesión para consultar el hallazgo.");
    const {data:state,error:stateError}=await this.supabase.client.from("editorial_public_radar_state").select("*")
      .eq("owner_id",userResult.user.id).eq("item_id",itemId).maybeSingle();
    if(stateError)throw stateError;
    return this.mapPublicStory(story as PublicStory,brandId,userResult.user.id,state??undefined,0);
  }

  markRead(item: RadarItem) {
    if (item.status !== "unread") return Promise.resolve();
    return this.patch(item, { status: "read", opened_at: new Date().toISOString() });
  }

  save(item: RadarItem) {
    return this.patch(item, { status: "saved", saved_at: new Date().toISOString() });
  }

  dismiss(item: RadarItem) {
    return this.patch(item, { status: "dismissed", dismissed_at: new Date().toISOString() });
  }

  markUsed(item: RadarItem) {
    return this.patch(item, { status: "used", used_at: new Date().toISOString() });
  }

  restore(item:RadarItem){return this.patch(item,{status:'read',dismissed_at:null});}
  private async patch(item:RadarItem, values: Partial<RadarItem>) {
    const id=item.id,brandId=item.brand_id;
    if(runtimeConfig.devNoAuth){const feed=this.localFeed(brandId);feed.items=feed.items.map(row=>row.id===id?{...row,...values}:row);localStorage.setItem(this.key(brandId),JSON.stringify(feed));return;}
    if(item.shared_item){
      const {data,error}=await this.supabase.client.auth.getUser();if(error||!data.user||data.user.is_anonymous)throw error??new Error("Inicia sesión para guardar este hallazgo.");
      const state:Database["public"]["Tables"]["editorial_public_radar_state"]["Insert"]={owner_id:data.user.id,item_id:id,status:String(values.status??item.status),
        ...(values.opened_at!==undefined?{opened_at:values.opened_at}:{}),...(values.saved_at!==undefined?{saved_at:values.saved_at}:{}),
        ...(values.dismissed_at!==undefined?{dismissed_at:values.dismissed_at}:{}),...(values.used_at!==undefined?{used_at:values.used_at}:{})};
      const result=await this.supabase.client.from("editorial_public_radar_state").upsert(state,{onConflict:"owner_id,item_id"});if(result.error)throw result.error;return;
    }
    const changes:Database["public"]["Tables"]["editorial_radar_items"]["Update"]={
      ...(values.status!==undefined?{status:values.status}:{}),...(values.opened_at!==undefined?{opened_at:values.opened_at}:{}),
      ...(values.saved_at!==undefined?{saved_at:values.saved_at}:{}),...(values.dismissed_at!==undefined?{dismissed_at:values.dismissed_at}:{}),
      ...(values.used_at!==undefined?{used_at:values.used_at}:{})};
    const { error } = await this.supabase.client
      .from("editorial_radar_items")
      .update(changes)
      .eq("id", id);
    if (error) throw error;
  }

  private mapPublicStory(story:PublicStory,brandId:string,ownerId:string,state:PublicState|undefined,index:number):RadarItem {
    const published=story.published_at;
    return {brand_id:brandId,canonical_url:story.canonical_url,category:story.category,citations:story.citations,discard_reason:"",dismissed_at:state?.dismissed_at??null,
      first_seen_at:published,hook_angles:[] as unknown as Json,expansion:{} as Json,id:story.id,knowledge_brief:{} as Json,language:"es",last_seen_at:published,opened_at:state?.opened_at??null,
      original_url:story.canonical_url,owner_id:ownerId,position:index+1,primer_es:"",published_at:published,publisher:story.publisher,run_id:"",saved_at:state?.saved_at??null,
      score:70,score_breakdown:{} as Json,social_hook:"",status:state?.status??"unread",suggested_angle:"",summary_es:story.summary_es,tags:story.tags,takeaways:story.takeaways,
      theme_key:"",title:story.title,topic_category:story.topic_category,url_hash:"",used_at:state?.used_at??null,why_it_matters:story.why_it_matters,shared_item:true} as RadarItem;
  }
}
