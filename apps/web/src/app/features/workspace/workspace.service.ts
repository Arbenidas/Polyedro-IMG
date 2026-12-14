import { LocalVisualsService } from "./local-visuals.service";
import { Injectable, signal } from "@angular/core";
import type { Dossier, EditorialDiscovery, EditorialIdea, EditorialOutput, OutputKind, EditorialOutputContent, WebSearchAnswer, CarouselPalette } from "@polyedro/contracts";
import type { Database, Json } from "@polyedro/contracts/database";
import { SupabaseService } from "../../supabase.service";
import { runtimeConfig } from "../../core/runtime-config";
import { backendHeaders } from "../../core/coordinated-backend";
import { AiProviderPreferencesService } from "../../core/ai-provider-preferences.service";
import { mergeEdits } from "./carousel-system";
import { composeSocialSlides, slidesFromDoc } from "../carousel/carousel-bridge";
import { loadSocialFonts } from "./output-export";
import { needsResearch } from "./editorial-ideas";

export type SavedTopic = Database["public"]["Tables"]["editorial_topics"]["Row"];
export type SavedTopicSummary = Pick<SavedTopic,"id"|"owner_id"|"brand_id"|"title"|"radar_item_id"|"updated_at"|"created_at"|"series_id"|"series_position"> & Partial<Pick<SavedTopic,"body"|"sources"|"researched_at">>;
export type OutputSummary = Pick<EditorialOutput,"id"|"owner_id"|"brand_id"|"topic_id"|"kind"|"title"|"created_at"|"updated_at">;
export type RegisteredSource = Database["public"]["Tables"]["editorial_sources"]["Row"];
export type OutputJob = {id:string;brand_id:string;topic_id:string;status:"queued"|"running"|"succeeded"|"failed"|"cancelled";phase:string;result_output_id:string|null;error_code:string|null;error_message:string|null;created_at:string;started_at:string|null;finished_at:string|null;updated_at:string};
export class WorkspaceApiError extends Error { constructor(message:string,readonly code:string,readonly status:number){super(message);this.name="WorkspaceApiError";} }
export const RADAR_INTERESTS = [
  {id:"mobile",label:"Móvil"},
  {id:"frontend",label:"Frontend"},
  {id:"backend",label:"Backend y APIs"},
  {id:"java",label:"Java y JVM"},
  {id:"cloud",label:"Cloud y DevOps"},
  {id:"data",label:"Datos"},
  {id:"ai",label:"IA para desarrollo"},
  {id:"models",label:"Modelos de IA"},
  {id:"business",label:"Negocios y startups"},
  {id:"marketing",label:"Marketing y creadores"},
  {id:"economy",label:"Economía y consumo"},
  {id:"science-health",label:"Ciencia, salud y bienestar"},
  {id:"climate-energy",label:"Clima, energía y agricultura"},
  {id:"education-work",label:"Educación y trabajo"},
  {id:"design-culture",label:"Diseño y cultura"},
] as const;
/** The local feed catalog covers the same areas as the authenticated radar. */
export const LOCAL_RADAR_INTERESTS = RADAR_INTERESTS;
export const RADAR_INTEREST_LIMIT = 8;
export const RADAR_FRESHNESS_DAYS = [7, 14, 30] as const;
export const RADAR_TOPIC_LIMIT = 8;
/** Países del público. El radar busca en español y menciona el país en la consulta. */
export const RADAR_COUNTRIES = [
  {code:"MX",label:"México"},{code:"SV",label:"El Salvador"},{code:"GT",label:"Guatemala"},{code:"HN",label:"Honduras"},
  {code:"CR",label:"Costa Rica"},{code:"PA",label:"Panamá"},{code:"CO",label:"Colombia"},{code:"PE",label:"Perú"},
  {code:"CL",label:"Chile"},{code:"AR",label:"Argentina"},{code:"EC",label:"Ecuador"},{code:"DO",label:"República Dominicana"},
  {code:"ES",label:"España"},{code:"US",label:"Estados Unidos (hispanohablantes)"},
] as const;
/** `interests` son las áreas sugeridas; `topics`, los temas que escribe cada persona. */
export type RadarPreferences = { interests: string[]; focusTerms: string[]; freshnessDays: number; topics: string[]; country: string | null };
const DEFAULT_RADAR_PREFERENCES: RadarPreferences = {
  interests: RADAR_INTERESTS.slice(0,RADAR_INTEREST_LIMIT).map(item => item.id), focusTerms: [], freshnessDays: 7, topics: [], country: null,
};
/** El mismo slug que usa el worker del radar para etiquetar los hallazgos de un tema propio. */
export function radarTopicSlug(topic: string): string {
  return topic.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/g, "");
}
export function radarTopicTag(topic: string): string { return "topic:" + radarTopicSlug(topic); }
/** Limpia y deduplica los temas que escribe la persona: 2–60 caracteres, máximo 8. */
export function normalizeRadarTopics(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>(); const out: string[] = [];
  for (const value of values) {
    if (typeof value !== "string") continue;
    const topic = value.replace(/\s+/g, " ").trim();
    const slug = radarTopicSlug(topic);
    if (topic.length < 2 || topic.length > 60 || !slug || seen.has(slug)) continue;
    seen.add(slug); out.push(topic);
    if (out.length >= RADAR_TOPIC_LIMIT) break;
  }
  return out;
}
export function topicDossier(topic: SavedTopic): Dossier {
  if (topic.dossier && typeof topic.dossier === "object" && !Array.isArray(topic.dossier)) return topic.dossier as unknown as Dossier;
  return { title: topic.title, summary: topic.body, sources: Array.isArray(topic.sources) ? topic.sources as unknown as Dossier["sources"] : [],
    facts: topic.key_takeaways instanceof Array ? topic.key_takeaways.map(text => ({ text: String(text), url: "" })) : [],
    whyItMatters: "", angle: "", verifiedAt: topic.researched_at ?? topic.updated_at, evidenceStatus: "authored", warning: "Ficha conservada de la versión anterior. Revisa sus fuentes antes de publicar." };
}

/** La pieza que se creará con la investigación: orienta qué material busca la IA. */
export interface ResearchOutput { kind: string; format?: string; instruction?: string }

@Injectable({ providedIn: "root" })
export class WorkspaceService {
  readonly local = runtimeConfig.devNoAuth;
  readonly outputJobsEnabled = runtimeConfig.outputJobsEnabled;
  readonly liveExplanation = signal<{topicId:string;answer:WebSearchAnswer|null;busy:boolean}|null>(null);
  private sessionEpoch = 0;
  private readonly pendingRequests = new Set<AbortController>();
  get accountEpoch(){return this.sessionEpoch;}
  constructor(private readonly supabase: SupabaseService, private readonly providers: AiProviderPreferencesService, private readonly localVisuals:LocalVisualsService) {}
  clearSessionState() { this.sessionEpoch++; this.liveExplanation.set(null); for (const request of this.pendingRequests) request.abort(); this.pendingRequests.clear(); }
  private assertSessionEpoch(epoch:number) { if(epoch!==this.sessionEpoch)throw new DOMException("La sesión cambió durante la operación.","AbortError"); }
  async api<T>(path: string, body?: unknown, extraHeaders:Record<string,string>={}): Promise<T> {
    const epoch = this.sessionEpoch;
    const controller = new AbortController(); this.pendingRequests.add(controller);
    try {
      const { data } = await this.supabase.client.auth.getSession();
      const response = await fetch(`${runtimeConfig.apiBaseUrl}/workspace${path}`, {
        method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}`,
          "X-Polyedro-Text-Provider": this.providers.generation(),...extraHeaders,...backendHeaders(runtimeConfig.backendRevision) }, body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.any([AbortSignal.timeout(120_000), controller.signal]),
        cache: "no-store",
      });
      const result = await response.json();
      this.assertSessionEpoch(epoch);
      if (!response.ok) throw new WorkspaceApiError(result?.error?.message ?? result?.message ?? "No se pudo completar la operación.",result?.error?.code??"",response.status);
      return result as T;
    } finally { this.pendingRequests.delete(controller); }
  }
  startOutputJob(topic:SavedTopic,kind:OutputKind,instruction:string,format:string,draft?:EditorialOutputContent,depth?:"short"|"explainer",idempotencyKey:string=crypto.randomUUID(),palette?:CarouselPalette):Promise<OutputJob>{
    return this.api<OutputJob>(`/topics/${topic.id}/output-jobs`,{kind,instruction,format:kind==="blog"?(format==="guide"?"guide":"article"):format,idempotencyKey,...(draft?{draft}:{}),...(kind==="script"&&depth?{depth}:{}),...(kind==="social"&&palette?{palette}:{})},{"Idempotency-Key":idempotencyKey});
  }
  cancelOutputJob(id:string):Promise<OutputJob>{return this.api<OutputJob>(`/output-jobs/${encodeURIComponent(id)}/cancel`,{});}
  async topics(brandId: string): Promise<SavedTopicSummary[]> {
    const epoch=this.sessionEpoch;
    if (this.local) return this.readLocal<SavedTopic>("topics").filter(t => t.brand_id === brandId).sort((a,b)=>Date.parse(b.updated_at)-Date.parse(a.updated_at));
    const { data, error } = await this.supabase.client.from("editorial_topics").select("id,owner_id,brand_id,title,body,sources,researched_at,radar_item_id,updated_at,created_at,series_id,series_position").eq("brand_id", brandId).order("updated_at", { ascending: false });
    this.assertSessionEpoch(epoch);if (error) throw error; return data ?? [];
  }
  async topic(id: string): Promise<SavedTopic | null> {
    const epoch=this.sessionEpoch;
    if (this.local) return this.readLocal<SavedTopic>("topics").find(t => t.id === id) ?? null;
    const { data, error } = await this.supabase.client.from("editorial_topics").select("*").eq("id", id).maybeSingle();
    this.assertSessionEpoch(epoch);if (error) throw error; return data;
  }
  async saveDossier(brandId: string, dossier: Dossier, options: { id?: string; radarItemId?: string; publicRadarItemId?:string } = {}): Promise<SavedTopic> {
    const epoch=this.sessionEpoch;
    let id = options.id;
    if(!id&&options.publicRadarItemId&&!this.local){
      const existing=await this.supabase.client.from("editorial_topics").select("id").eq("brand_id",brandId).eq("public_radar_item_id",options.publicRadarItemId).maybeSingle();
      if(existing.error)throw existing.error;id=existing.data?.id;
    }
    if (!id && options.radarItemId) {
      const existing = (await this.topics(brandId)).find(t => t.radar_item_id === options.radarItemId); id = existing?.id;
      if (!this.local && !id) {
        const found = await this.supabase.client.from("editorial_topics").select("id").eq("brand_id", brandId).eq("radar_item_id", options.radarItemId).maybeSingle();
        if (found.error) throw found.error; id = found.data?.id;
      }
    }
    const user = this.local ? { id: "local" } : await this.user();
    const values = { id: id ?? crypto.randomUUID(), owner_id: user.id, brand_id: brandId, title: dossier.title.trim().slice(0, 300),
      body: dossier.summary, category: "explainer", dossier: dossier as unknown as Json, sources: dossier.sources as unknown as Json,
      ...(dossier.knowledgeBrief ? {knowledge_brief:dossier.knowledgeBrief as unknown as Json} : {}),
      key_takeaways: dossier.facts.map(f => f.text), researched_at: dossier.evidenceStatus === "sources" ? dossier.verifiedAt : null,
      ...(options.publicRadarItemId?{public_radar_item_id:options.publicRadarItemId}:{}),
      ...(options.radarItemId ? { radar_item_id: options.radarItemId } : {}) };
    if (!values.title) throw new Error("Añade un título a la ficha.");
    if (this.local) {
      const previous = id ? await this.topic(id) : null;
      const row = { ...previous, ...values, created_at: previous?.created_at ?? new Date().toISOString(), updated_at: new Date().toISOString(),
        knowledge_brief: values.knowledge_brief ?? previous?.knowledge_brief ?? null, model: "", provider: "", quality_audit: null, radar_item_id: options.radarItemId ?? previous?.radar_item_id ?? null,
        research_meta: null, series_id: previous?.series_id ?? null, series_position: previous?.series_position ?? null, series_meta: previous?.series_meta ?? null } as SavedTopic;
      this.storeLocal("topics", row); return row;
    }
    const { data, error } = await this.supabase.client.from("editorial_topics").upsert(values,options.publicRadarItemId?{onConflict:"owner_id,public_radar_item_id"}:undefined).select().single();
    this.assertSessionEpoch(epoch);if (error) throw error; return data;
  }
  /** Investiga un tema que ya trae su fuente original (p. ej. del Radar): esa página se lee como evidencia
   *  y su título ayuda a reconocer otras fuentes del mismo tema aunque la pregunta esté en otro idioma. */
  async investigateFromSource(brandId: string, sourceUrl: string, question: string): Promise<Dossier> {
    return this.api<Dossier>("/research", { brandId, includeWeb: true, url: sourceUrl, query: question.trim().slice(0, 300) });
  }
  async investigate(brandId: string, input: string, mode: "idea" | "text" | "auto" = "auto", includeWeb = true, localAi = false, thinking = true, progress?:(stage:string)=>void, signal?:AbortSignal): Promise<Dossier> {
    if(mode==='auto')mode=input.trim().length>180 || input.trim().includes('\n') || /[.!]\s+\S/.test(input.trim()) ? 'text' : 'idea';
    if (this.local) return this.localResearchRun(input,thinking,progress,signal);
    return this.api<Dossier>("/research", { brandId, includeWeb, ...( /^https?:\/\/\S+$/i.test(input.trim()) ? { url: input.trim() } : mode === "text" ? { text: input } : { query: input.trim() }) });
  }
  /** Igual que `investigate`, pero consume los eventos NDJSON del servidor para
   *  mostrar los pasos y las fuentes a medida que llegan. Si el endpoint no
   *  existe (API antigua) cae al flujo plano. */
  async investigateStream(brandId: string, input: string, includeWeb: boolean, onEvent: (event:{step:string;label?:string;progress?:number;sources?:Array<{title:string;url:string}>})=>void, signal?:AbortSignal, thinking = true, output?: ResearchOutput): Promise<Dossier> {
    if (this.local) return this.localResearchRun(input, thinking, label => onEvent({ step: "local", label }), signal);
    const epoch=this.sessionEpoch;const sessionAbort=new AbortController();this.pendingRequests.add(sessionAbort);
    const raw = input.trim();
    // `input` va tal cual: el servidor separa el enlace y la IA decide si es una pregunta, un tema o unas notas.
    // Los campos clásicos solo sirven a una API anterior que todavía no lea `input`.
    const body = { brandId, includeWeb, input: raw, ...(output ? { output } : {}), ...( /^https?:\/\/\S+$/i.test(raw) ? { url: raw } : raw.length > 180 || raw.includes("\n") || /[.!]\s+\S/.test(raw) ? { text: input } : { query: raw }) };
    try {
    const { data } = await this.supabase.client.auth.getSession();
    const timeout = AbortSignal.timeout(240_000);
    const signals=[timeout,sessionAbort.signal,...(signal?[signal]:[])];
    const response = await fetch(`${runtimeConfig.apiBaseUrl}/workspace/research/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}`, "X-Polyedro-Text-Provider": this.providers.generation(), ...backendHeaders(runtimeConfig.backendRevision) },
      body: JSON.stringify(body), signal: AbortSignal.any(signals), cache: "no-store",
    });
    if (response.status === 404) return this.investigate(brandId, input, "auto", includeWeb, false, thinking, undefined, signal);
    if (!response.ok) { const payload = await response.json().catch(() => null) as {error?:{message?:string}} | null; throw new Error(payload?.error?.message ?? `No se pudo investigar (${response.status}).`); }
    if (!response.body) return this.investigate(brandId, input, "auto", includeWeb, false, thinking, undefined, signal);
    const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = ""; let dossier: Dossier | undefined;
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n"); buffer = lines.pop() ?? "";
      for (const line of lines) {
        const trimmed = line.trim(); if (!trimmed) continue;
        let event: {step?:string;label?:string;progress?:number;sources?:Array<{title:string;url:string}>;dossier?:Dossier;message?:string};
        try { event = JSON.parse(trimmed); } catch { continue; }
        if (event.step === "error") throw new Error(event.message || event.label || "La investigación falló.");
        onEvent({ step: event.step ?? "", label: event.label, progress: event.progress, sources: event.sources });
        if (event.dossier) dossier = event.dossier;
      }
    }
    if(epoch!==this.sessionEpoch)throw new DOMException("La sesión cambió durante la investigación.","AbortError");
    if (!dossier) throw new Error("La investigación no devolvió el resumen.");
    return dossier;
    } finally { this.pendingRequests.delete(sessionAbort); }
  }
  startLiveExplanation(brandId:string,topicId:string,query:string,dossier?:Dossier) {
    if(!this.local&&dossier?.summary.trim()){
      this.liveExplanation.set({topicId,answer:{text:dossier.summary,sources:dossier.sources.map(source=>({url:source.url,title:source.title}))},busy:false});return;
    }
    if(this.local||query.trim().length<2||query.length>300)return;
    this.liveExplanation.set({topicId,answer:null,busy:true});
    // Show a web-search summary transiently beside the saved topic.
    void this.webSearch(brandId,query).then(answer=>{
      if(this.liveExplanation()?.topicId===topicId)this.liveExplanation.set({topicId,answer,busy:false});
    }).catch(()=>{if(this.liveExplanation()?.topicId===topicId)this.liveExplanation.set(null);});
  }
  clearLiveExplanation(topicId:string) {if(this.liveExplanation()?.topicId===topicId)this.liveExplanation.set(null);}
  async explainLocal(dossier:Dossier):Promise<Dossier>{
    if(!this.local)throw new Error('La explicación local solo está disponible en este Mac.');
    if(dossier.sources[0]?.url)return this.localResearch(dossier.sources[0].url);
    return this.localVisuals.draft<Dossier>('topic',{context:dossier.title+'\n'+dossier.summary,thinking:true},AbortSignal.timeout(1_380_000));
  }
  async localResearch(url:string):Promise<Dossier>{
    if(!this.local)throw new Error('La lectura local solo está disponible en este Mac.');
    const response=await fetch(runtimeConfig.apiBaseUrl+'/radar/local/article',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),signal:AbortSignal.timeout(30_000)});
    const source=await response.json();if(!response.ok)throw new Error(typeof source.error==='string'?source.error:'No se pudo leer la publicación original.');
    return this.localVisuals.draft<Dossier>('topic',{context:source.title,sources:[{url:source.url,title:source.title,snippet:source.snippet,evidence:source.evidence,siteName:source.siteName}],thinking:true},AbortSignal.timeout(1_380_000));
  }
  private async localResearchRun(input:string,thinking:boolean,progress?:(stage:string)=>void,signal?:AbortSignal):Promise<Dossier>{
    const raw=input.trim();const isUrl=/^https:\/\/\S+$/i.test(raw);
    const query=isUrl?raw:(raw.length>500?raw.split(/\n|(?<=[.!?])\s+/).find(part=>part.trim().length>20)?.trim().slice(0,450)??raw.slice(0,450):raw);
    const controller=new AbortController();const activeSignal=signal?AbortSignal.any([signal,controller.signal]):controller.signal;
    const base=runtimeConfig.apiBaseUrl+'/radar/local/runs';let runId='';
    const request=async(path:string,method='GET',body?:unknown)=>{
      const response=await fetch(base+path,{method,headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,signal:activeSignal,cache:'no-store'});
      const result=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(typeof result?.error==='string'?result.error:result?.error?.message??result?.message??'Falló la investigación local.');
      return result as {id:string;state:string;stage:string;message?:string;result?:Dossier};
    };
    try{
      progress?.('Preparando la búsqueda local');
      const started=await request('','POST',{operation:'research',query,context:raw,thinking,model:this.localVisuals.selectedModel()});runId=started.id;
      if(!runId)throw new Error('La API local no devolvió el identificador de investigación.');
      while(true){
        activeSignal.throwIfAborted();
        const job=await request('/'+encodeURIComponent(runId));progress?.(job.stage);
        if(job.state==='completed'||job.state==='partial'){
          if(!job.result?.summary?.trim())throw new Error(job.message||'La investigación no reunió evidencia suficiente.');
          if(job.message&&!job.result.warning)job.result.warning=job.message;
          return job.result;
        }
        if(job.state==='failed'||job.state==='cancelled')throw new Error(job.message||'La investigación local no terminó.');
        await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>{activeSignal.removeEventListener('abort',abort);resolve();},800);const abort=()=>{clearTimeout(timer);reject(new DOMException('Cancelado','AbortError'));};activeSignal.addEventListener('abort',abort,{once:true});});
      }
    }catch(error){
      if(runId&&activeSignal.aborted)void fetch(base+'/'+encodeURIComponent(runId),{method:'DELETE',headers:{'Content-Type':'application/json'},keepalive:true}).catch(()=>{});
      throw error;
    }
  }
  async webSearch(brandId: string, query: string): Promise<WebSearchAnswer> {
    if(this.local)throw new Error("La búsqueda web autenticada requiere una sesión real. Esta vista local usa la búsqueda web configurada en este Mac.");
    return this.api<WebSearchAnswer>("/search/web",{brandId,query});
  }
  async discoverIdeas(brandId:string,input:{query?:string;text?:string;topicId?:string;includeWeb?:boolean}):Promise<EditorialDiscovery>{
    if(this.local){
      const selected=input.topicId?await this.topic(input.topicId):undefined;
      if(input.topicId&&!selected)throw new Error('No se encontró el tema guardado.');
      const original=input.text?.trim()??'';const query=input.query?.trim()??selected?.title??'';
      const dossier=selected?topicDossier(selected):{title:(query||original.split('\n',1)[0]||'Ideas de contenido').slice(0,180),summary:original,whyItMatters:'',angle:'',verifiedAt:new Date().toISOString(),evidenceStatus:'authored' as const,warning:'Propuestas locales sin verificación web. Investiga versiones, requisitos y comandos antes de publicar.',facts:[],sources:[],originalText:original||query,researchQuery:query||original.slice(0,180),researchMode:original?'notes' as const:'proposal' as const};
      const generated=await this.localVisuals.draft<{ideas:EditorialIdea[]}>('ideas',{query,text:original,dossier:{title:dossier.title,summary:dossier.summary,sources:dossier.sources,facts:dossier.facts}},AbortSignal.timeout(540_000));
      if(!Array.isArray(generated.ideas)||generated.ideas.length<3)throw new Error('El modelo local no preparó tres propuestas utilizables. Vuelve a intentarlo.');
      return {dossier,ideas:generated.ideas,needsResearch:!selected&&!original||Boolean(selected&&needsResearch(dossier))};
    }
    return this.api<EditorialDiscovery>('/ideas/discover',{brandId,...input});
  }
  async outputs(brandId: string, topicId?: string): Promise<OutputSummary[]> {
    const epoch=this.sessionEpoch;
    if (this.local) return this.readLocal<EditorialOutput>("outputs").filter(o => o.brand_id === brandId && (!topicId || o.topic_id === topicId)).sort((a,b)=>Date.parse(b.updated_at)-Date.parse(a.updated_at));
    let request = this.supabase.client.from("editorial_outputs").select("id,owner_id,brand_id,topic_id,kind,title,created_at,updated_at").eq("brand_id", brandId);
    if (topicId) request = request.eq("topic_id", topicId);
    const { data, error } = await request.order("updated_at", { ascending: false });
    this.assertSessionEpoch(epoch);if (error) throw error; return (data ?? []) as OutputSummary[];
  }
  async socialGalleryOutputs(brandId: string, limit = 24): Promise<EditorialOutput[]> {
    const epoch = this.sessionEpoch;
    if (this.local) {
      return this.readLocal<EditorialOutput>("outputs")
        .filter(o => o.brand_id === brandId && o.kind === "social")
        .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
        .slice(0, limit);
    }
    const { data, error } = await this.supabase.client
      .from("editorial_outputs")
      .select("id,owner_id,brand_id,topic_id,kind,title,content,created_at,updated_at")
      .eq("brand_id", brandId)
      .eq("kind", "social")
      .order("updated_at", { ascending: false })
      .limit(limit);
    this.assertSessionEpoch(epoch);
    if (error) throw error;
    return (data ?? []) as unknown as EditorialOutput[];
  }
  /** Biblioteca pública: piezas de las cuentas de biblioteca (img_library_owners), solo lectura. */
  async libraryOutputs(limit = 96): Promise<EditorialOutput[]> {
    if (this.local) return [];
    const client = this.supabase.client as unknown as { from(t: string): { select(c: string): PromiseLike<{ data: { owner_id: string }[] | null; error: unknown }> } };
    const owners = await client.from("img_library_owners").select("owner_id");
    const ids = (owners.data ?? []).map(row => row.owner_id);
    if (!ids.length) return [];
    const { data, error } = await this.supabase.client
      .from("editorial_outputs")
      .select("id,owner_id,brand_id,topic_id,kind,title,content,created_at,updated_at")
      .in("owner_id", ids)
      .eq("kind", "social")
      .order("updated_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as unknown as EditorialOutput[];
  }
  async output(id: string): Promise<EditorialOutput | null> {
    const epoch=this.sessionEpoch;
    if (this.local) return this.readLocal<EditorialOutput>("outputs").find(o => o.id === id) ?? null;
    const { data, error } = await this.supabase.client.from("editorial_outputs").select("*").eq("id", id).maybeSingle();
    this.assertSessionEpoch(epoch);if (error) throw error; return data as unknown as EditorialOutput | null;
  }
  async saveOutput(output: EditorialOutput): Promise<void> {
    const epoch=this.sessionEpoch;
    if(new TextEncoder().encode(JSON.stringify(output.content)).length>8_000_000)throw new Error("La pieza es demasiado grande (incluye los recursos de IA). Quita una lámina o simplifica el diseño antes de guardar.");
    if (this.local) { this.storeLocal("outputs", output); return; }
    const { data, error } = await this.supabase.client.from("editorial_outputs").update({ title: output.title, content: output.content as unknown as Json })
      .eq("id", output.id).eq("updated_at", output.updated_at).select("updated_at").maybeSingle();
    this.assertSessionEpoch(epoch);if (error) throw error;
    if (!data) throw new Error("Esta pieza cambió en otra pestaña. Copia tus cambios antes de volver a abrirla.");
    output.updated_at = data.updated_at;
  }
  /** Crea directamente un guion editable precargado desde una estructura viral clonada. */
  async createScriptFromTemplate(
    brandId: string,
    title: string,
    content: EditorialOutputContent,
    summary: string,
    sourceUrl?: string,
  ): Promise<EditorialOutput> {
    const now = new Date().toISOString();
    const dossier: Dossier = {
      title,
      summary: summary || [content.hook, content.body].filter(Boolean).join("\n\n").slice(0, 600),
      whyItMatters: "Estructura adaptada desde un video viral recreable.",
      angle: "Adaptación original de ritmo, gancho y arquetipos visuales.",
      verifiedAt: now,
      evidenceStatus: "authored",
      warning: "Guion precargado desde una estructura viral. Revisa los datos y personaliza los ejemplos con tu voz.",
      facts: [],
      sources: sourceUrl && sourceUrl.startsWith("https://") ? [{ url: sourceUrl, title, snippet: summary || title }] : [],
    };
    const topic = await this.saveDossier(brandId, dossier);
    if (this.local) {
      const created: EditorialOutput = {
        id: crypto.randomUUID(),
        owner_id: "local",
        brand_id: brandId,
        topic_id: topic.id,
        kind: "script",
        title: title.slice(0, 200),
        instruction: "Estructura viral clonada",
        content,
        created_at: now,
        updated_at: now,
      };
      this.storeLocal("outputs", created);
      return created;
    }
    const { data, error } = await this.supabase.client
      .from("editorial_outputs")
      .insert({
        owner_id: topic.owner_id,
        brand_id: brandId,
        topic_id: topic.id,
        kind: "script",
        title: title.slice(0, 200),
        instruction: "Estructura viral clonada",
        content: content as unknown as Json,
      })
      .select("*")
      .single();
    if (error || !data) throw error ?? new Error("No se pudo crear el guion precargado.");
    return data as unknown as EditorialOutput;
  }
  async generate(topic: SavedTopic, kind: OutputKind, instruction: string, format: string, draft?:EditorialOutputContent, signal?:AbortSignal, depth?: "short" | "explainer", palette?: CarouselPalette): Promise<EditorialOutput> {
    if (this.local) {
      const d=topicDossier(topic);
      let outputTitle=d.title;
      // Offline editor exercise: reuse the user's own text, without inventing research or calling AI.
      const paragraphs=d.summary.split(/\n\s*\n/).filter(Boolean);
      const slides=format==='carousel'&&paragraphs.length>1 ? paragraphs.slice(0,5).map((body,index)=>({heading:index===0?d.title:body.split(/[.!?]\s/)[0]!.slice(0,100),body:body.slice(0,450),type:index===0?'cover' as const:'explain' as const})) : [{heading:d.title,body:d.summary.slice(0,450),type:'cover' as const}];
      const content: EditorialOutputContent = kind==='social' ? {format:format==='carousel'?'carousel':'single',hook:d.title,caption:d.summary,cta:'',slides,design:draft?.design??{theme:'ink',layout:'editorial',typography:'sans',brand:''}} : kind==='script' ? {hook:d.title,body:d.summary,cta:''} : {markdown:`# ${d.title}\n\n${d.summary}`,slug:'',targetQuery:'',metaDescription:'',articleMode:format==='guide'?'guide':'article'};
      if(kind==='social'){
        // Mismo flujo que producción (OutputService: prompt v2, validación y reparación) a través de la API local sin login.
        const generated=await this.localVisuals.output<{title:string;content:EditorialOutputContent}>({kind,format,instruction,topic:{title:d.title,dossier:d},...(draft?{draft}:{}),...(palette?{palette}:{})},signal??AbortSignal.timeout(600_000));
        outputTitle=generated.title||d.title;
        Object.assign(content,generated.content);content.design=draft?.design??{theme:'paper',layout:'editorial',typography:'sans',brand:''};
        if(content.carousel){content.slides=slidesFromDoc(content.carousel,crypto.randomUUID());content.design={...content.design,direction:content.carousel.style};}
        else content.slides=content.slides?.map(slide=>({...slide,id:crypto.randomUUID()}));
      }
      if(kind==='blog'){
        const generated=await this.localVisuals.draft<EditorialOutputContent&{title:string}>('article',{dossier:d,instruction,mode:format==='guide'?'guide':'article'},signal??AbortSignal.timeout(1_380_000));
        const {title,...articleContent}=generated;outputTitle=title||d.title;
        Object.assign(content,articleContent);content.articleMode=format==='guide'?'guide':'article';
      }
      if(kind==='script'){
        const generated=await this.localVisuals.draft<EditorialOutputContent&{title:string}>('script',{dossier:d,instruction,depth:depth??'short',...(draft?{draft:{hook:draft.hook,body:draft.body,cta:draft.cta,scriptText:draft.scriptText}}:{})},signal??AbortSignal.timeout(1_380_000));
        const {title,...scriptContent}=generated;outputTitle=title||d.title;
        Object.assign(content,scriptContent);content.depth=depth??'short';
        content.design=draft?.design??{theme:'ink',layout:'editorial',typography:'sans',brand:''};
        content.resourceFormat=draft?.resourceFormat??generated.resourceFormat;
        content.transparentResources=draft?.transparentResources??false;
        content.visualResources=content.visualResources?.map(resource=>({...resource,id:crypto.randomUUID()}));
      }
      content.sources=d.sources;
      if(kind==='social'&&content.slides)content.slides=composeSocialSlides(content.slides,content.design?.direction,content.design?.brand??'',mergeEdits);
      const row: EditorialOutput={id:crypto.randomUUID(),owner_id:'local',brand_id:topic.brand_id,topic_id:topic.id,kind,title:outputTitle,instruction,content,created_at:new Date().toISOString(),updated_at:new Date().toISOString()};
      this.storeLocal('outputs',row);return row;
    }
    const output=await this.api<EditorialOutput>(`/topics/${topic.id}/outputs`, { kind, instruction, format:kind==='blog'?(format==='guide'?'guide':'article'):format, ...(draft?{draft}:{}), ...(kind==='script'&&depth?{depth}:{}), ...(kind==='social'&&palette?{palette}:{}) });
    if(kind==='social'&&output.content.slides?.length){
      // Un solo camino de render: motor del carrusel v2.
      await this.composeSocialScenes(output);
      await this.saveOutput(output);
    }
    return output;
  }
  /** Compone las escenas del carrusel v2 conservando lo que la persona editó. */
  private async composeSocialScenes(output:EditorialOutput){
    const content=output.content;
    await loadSocialFonts(content).catch(()=>undefined);
    if(content.carousel&&!(content.slides??[]).some(slide=>slide.carousel)){
      content.slides=slidesFromDoc(content.carousel,output.id);
      content.design={...(content.design??{theme:'paper',layout:'editorial',typography:'sans',brand:''}),direction:content.carousel.style};
    }
    const slides=(content.slides??[]).map(slide=>({...slide,id:slide.id??crypto.randomUUID()}));
    for(const slide of slides){delete slide.diagramScene;delete slide.diagramSvg;}
    content.slides=composeSocialSlides(slides,content.design?.direction,content.design?.brand??'',mergeEdits);
  }
  async sources(brandId: string): Promise<RegisteredSource[]> {
    const epoch=this.sessionEpoch;
    if (this.local) return [];
    const { data, error } = await this.supabase.client.from("editorial_sources").select("*").eq("brand_id", brandId).order("priority", { ascending: false });
    this.assertSessionEpoch(epoch);if (error) throw error; return data ?? [];
  }
  async radarPreferences(brandId:string):Promise<RadarPreferences> {
    if(this.local){
      try{
        const saved=JSON.parse(localStorage.getItem('polyedro-radar-preferences:'+brandId)??'null');
        if(saved&&typeof saved==='object')return this.normalizeRadarPreferences(saved);
        // Read the first local setting key written by earlier builds.
        const legacy=JSON.parse(localStorage.getItem('polyedro-radar-interests:'+brandId)??'null');
        return this.normalizeRadarPreferences({interests:legacy});
      }catch{return {...DEFAULT_RADAR_PREFERENCES};}
    }
    const epoch=this.sessionEpoch;
    const {data,error}=await this.supabase.client.from("editorial_brands").select("radar_interests,radar_focus_terms,radar_freshness_days,radar_topics,radar_audience_country").eq("id",brandId).single();
    this.assertSessionEpoch(epoch);if(error)throw error;
    return this.normalizeRadarPreferences({interests:data.radar_interests,focusTerms:data.radar_focus_terms,freshnessDays:data.radar_freshness_days,topics:data.radar_topics,country:data.radar_audience_country});
  }
  async saveRadarPreferences(brandId:string,preferences:Partial<RadarPreferences>):Promise<void> {
    const epoch=this.sessionEpoch;
    const normalized=this.normalizeRadarPreferences({...await this.radarPreferences(brandId),...preferences});
    if(this.local){localStorage.setItem('polyedro-radar-preferences:'+brandId,JSON.stringify(normalized));return;}
    const {error}=await this.supabase.client.from("editorial_brands").update({radar_interests:normalized.interests,radar_focus_terms:normalized.focusTerms,radar_freshness_days:normalized.freshnessDays,radar_topics:normalized.topics,radar_audience_country:normalized.country}).eq("id",brandId);
    this.assertSessionEpoch(epoch);if(error)throw error;
  }
  /** Una cuenta nueva elige de qué quiere crear contenido antes de ver su primer radar. */
  async radarWelcomePending(brandId:string):Promise<boolean> {
    if(this.local)return false;
    const epoch=this.sessionEpoch;
    const {data,error}=await this.supabase.client.from("editorial_brands").select("radar_onboarded_at").eq("id",brandId).maybeSingle();
    this.assertSessionEpoch(epoch);
    // Si no se puede consultar (p. ej. la migración aún no llegó), se entra al radar como siempre.
    if(error||!data)return false;
    return !data.radar_onboarded_at;
  }
  async completeRadarWelcome(brandId:string,preferences:Partial<RadarPreferences>):Promise<void> {
    await this.saveRadarPreferences(brandId,preferences);
    if(this.local)return;
    const epoch=this.sessionEpoch;
    const {error}=await this.supabase.client.from("editorial_brands").update({radar_onboarded_at:new Date().toISOString()}).eq("id",brandId);
    this.assertSessionEpoch(epoch);if(error)throw error;
  }
  private normalizeRadarPreferences(value:unknown):RadarPreferences {
    const saved=value&&typeof value==='object'?value as Record<string,unknown>:{};
    const validIds=new Set<string>((this.local?LOCAL_RADAR_INTERESTS:RADAR_INTERESTS).map(item=>item.id));
    const interests=Array.isArray(saved['interests'])? [...new Set(saved['interests'].filter((id):id is string=>typeof id==='string'&&validIds.has(id)))].slice(0,RADAR_INTEREST_LIMIT):[];
    const focusTerms=Array.isArray(saved['focusTerms'])?[...new Set(saved['focusTerms'].filter((term):term is string=>typeof term==='string').map(term=>term.trim()).filter(term=>term.length>=2&&term.length<=48))].slice(0,12):[];
    const freshness=Number(saved['freshnessDays']);
    const topics=normalizeRadarTopics(saved['topics']);
    const country=typeof saved['country']==='string'&&/^[A-Z]{2}$/.test(saved['country'])?saved['country']:null;
    // Con temas propios las áreas son opcionales; sin nada elegido se usan las sugeridas.
    return {interests:interests.length||topics.length?interests:[...DEFAULT_RADAR_PREFERENCES.interests],focusTerms,freshnessDays:(RADAR_FRESHNESS_DAYS as readonly number[]).includes(freshness)?freshness:7,topics,country};
  }
  async saveSource(brandId: string, source: Partial<RegisteredSource>): Promise<void> {
    const user = await this.user();
    const { error } = await this.supabase.client.from("editorial_sources").upsert({ ...source, owner_id: user.id, brand_id: brandId,
      source_key: source.source_key ?? `custom-${crypto.randomUUID()}`, label: source.label ?? "", kind: source.kind ?? "rss", url: source.url ?? "" });
    if (error) throw error;
  }
  private async user() { const { data, error } = await this.supabase.client.auth.getUser(); if (error || !data.user) throw new Error("Vuelve a iniciar sesión."); return data.user; }
  private readLocal<T>(key: string): T[] { try { return JSON.parse(localStorage.getItem(`polyedro-v2-${key}`) ?? "[]") as T[]; } catch { return []; } }
  private storeLocal<T extends { id: string }>(key: string, row: T) { const rows = this.readLocal<T>(key); localStorage.setItem(`polyedro-v2-${key}`, JSON.stringify([row, ...rows.filter(r => r.id !== row.id)])); }
}
