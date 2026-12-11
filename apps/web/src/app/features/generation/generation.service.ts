import { Injectable } from "@angular/core";
import { runtimeConfig } from "../../core/runtime-config";
import { backendHeaders } from "../../core/coordinated-backend";
import { SupabaseService } from "../../supabase.service";
import { AiProviderPreferencesService } from "../../core/ai-provider-preferences.service";
import { ModuleAvailabilityService } from "../../core/module-availability.service";
import type { EditorialBrand } from "../../editorial.models";
import type { ContentPreferences } from "../content/content.models";
import type { EditorialFeedbackProfile } from "../content/editorial-feedback.service";
import type { VisualGenerationMode } from "../editor/editor.models";
import type { TopicDraft } from "../topic/topic.models";
import type { KnowledgeBrief } from "@polyedro/contracts";

export type EditorialPlanRequest = {
  brand: EditorialBrand;
  sourceText: string;
  preferences: ContentPreferences;
  availableAssets: Array<{ id: string; name: string; technology?: string; tags: string[] }>;
  feedbackProfile?: EditorialFeedbackProfile;
  /** Contexto del TopicDraft aprobado (Fase 2). La IA lo usa para extraer
   *  ideas específicas del texto en vez de headers/markdown genéricos. */
  draft?: {
    title: string;
    category?: string;
    keyTakeaways?: string[];
    sources?: string[];
    knowledgeBrief?: KnowledgeBrief;
  };
  /** Gramática de secuencia (arcos, intención por rol y número de láminas).
   *  Sin esto el modelo no sabe en qué orden se va a leer lo que escribe. */
  narrative?: {
    slideCount?: number;
    roleIntentions?: Record<string, string>;
    arcs?: Array<{ id: string; description: string; sequence: string[] }>;
  };
};

/** Especificación de asset VECTORIAL editable devuelta por generate-editorial-asset
 *  (razonamiento DeepSeek). El editor la convierte en capas SVG editables. */
export type ResearchProgressEvent = {
  step: "searching" | "found" | "reading" | "brief" | "draft" | "done" | "error";
  label: string;
  progress: number;
  sources?: Array<{ title: string; url: string }>;
  message?: string;
  draft?: TopicDraft;
};

export type VectorAssetSpec = {
  concept: string;
  palette: string[];
  shapes: Array<{
    type: "rect" | "circle" | "ellipse" | "line" | "arrow" | "text";
    name?: string;
    role?: "shape" | "label" | "connector" | "measurement" | "illustration";
    x: number; y: number; width: number; height: number;
    fill: string; stroke?: string; strokeWidth: number;
    radius?: number; rotation?: number; label?: string;
  }>;
  stickers: string[];
  motif: string;
  rationale: string;
  provider?: string;
  model?: string;
  style?: string;
};

export type VisualIntentRequest = {
  selectedText?: string;
  slideContext: string;
  palette: string[];
  previousSignatures: string[];
  requestedMode: VisualGenerationMode;
  assetOnly?: boolean;
  knowledgeBrief?: KnowledgeBrief;
};

export type VectorAssetRequest = {
  prompt: string;
  palette?: string[];
  style?: string;
  context?: Record<string, unknown>;
};

@Injectable({ providedIn: "root" })
export class GenerationService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly providers: AiProviderPreferencesService,
    private readonly modules: ModuleAvailabilityService,
  ) {}








  /** Reescribe el copy de una lámina (headline + body) con Smart Brevity. */
  async regenerateSlide(input: {
    slide: { headline: string; body: string; role: string };
    brand?: { name: string; description?: string };
    planContext?: {
      topic?: string;
      caption?: string;
      cta?: string;
      contentType?: string;
      narrativeArc?: string;
      slidePosition?: number;
      slideTotal?: number;
      previousSlide?: { headline: string; body?: string };
      nextSlide?: { headline: string; body?: string };
    };
    goal?: string;
    audience?: string;
    knowledgeBrief?: KnowledgeBrief;
  }) {
    return this.protectedPost<{ slide: { headline: string; body: string } }>("/slides/regenerate", input);
  }











  // ---------------------------------------------------------------------------
  // Koboyo icons (hand-drawn) — resuelven iconos contextuales para las slides.
  // Las llamadas pasan por el API Quarkus; el browser no toca el MCP.
  // ---------------------------------------------------------------------------


  /** Una ilustración para UNA lámina, solo cuando alguien la pide en el editor.
   *  La key de Gemini no toca el navegador: la imagen vuelve como data URL. */
  async generateSlideImage(input: {
    headline: string;
    body?: string;
    subject?: string;
    palette?: string[];
    orientation?: "square" | "vertical" | "landscape";
    /** Relación ancho/alto del espacio donde se insertará la ilustración. */
    aspectRatio?: number;
    /** La dirección de arte del carrusel decide la técnica del dibujo. */
    direction?: string;
  }) {
    return this.protectedPost<{ image: string; model: string; prompt: string }>("/visuals/image", input);
  }

  async generateSlideArt(input: {headline:string;body?:string;palette?:string[];direction?:string}) {
    return this.protectedPost<{image:string;model:string;prompt:string}>("/visuals/slide-art",input);
  }




  /** El temario de una serie: una llamada, sin research. El research de cada
   *  lección se paga después, lección a lección, que es lo caro. */
  async seriesSyllabus(input: { technology: string; lessonCount: number; readingLevel: string; knownAlready?: string }) {
    await this.modules.requireActive("series");
    return this.protectedPost<{
      title: string;
      technology: string;
      readingLevel: string;
      lessons: { position: number; title: string; objective: string; covers: string[]; prerequisite: string }[];
    }>("/series/syllabus", input);
  }

  /** Canvas actions share the selected hosted text provider and session. */
  async workbenchRequest<T>(operation: 'status'|'proposal'|'rewrite'|'slide'|'image'|'carousel-art'|'video'|'video/status'|'edit-plan'|'align-captions', body?: unknown, signal?: AbortSignal): Promise<T> {
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),GENERATION_TIMEOUT_MS);
    try{
      const headers=await this.authorizedHeaders();
      const combined=signal?AbortSignal.any([signal,controller.signal]):controller.signal;
      combined.throwIfAborted();
      const response=await fetch(`${runtimeConfig.apiBaseUrl}/visuals/workbench/${operation}`,{method:operation==='status'||operation==='video/status'?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),signal:combined});
      const result=await response.json();
      if(!response.ok)throw new Error(result?.error?.message??`La generación falló (${response.status}).`);
      return result as T;
    }catch(error){if(controller.signal.aborted&&!signal?.aborted)throw new Error('La generación tardó demasiado. Reintenta.');throw error;}
    finally{clearTimeout(timer);}
  }

  private async protectedPost<T>(path: string, body: unknown): Promise<T> {
    const response = await fetchWithDeadline(`${runtimeConfig.apiBaseUrl}${path}`, GENERATION_TIMEOUT_MS, "La generación tardó demasiado y se canceló. Reintenta.", {
      method: "POST",
      headers: await this.authorizedHeaders(),
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => null) as { error?: { message?: string } } | null;
      throw new Error(payload?.error?.message ?? `La llamada falló (${response.status})`);
    }
    return response.json() as Promise<T>;
  }

  private async authorizedHeaders() {
    // Leer la sesión es cosa de milisegundos. Cuando se colgaba, la petición
    // no llegaba a salir y la pantalla se quedaba pensando para siempre.
    const { data, error } = await withDeadline(
      this.supabase.client.auth.getSession(),
      15_000,
      "No se pudo leer la sesión. Recarga la página y vuelve a intentarlo.",
    );
    if (error || !data.session?.access_token) {
      throw new Error("La sesión expiró. Vuelve a iniciar sesión.");
    }
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session.access_token}`,
      "X-Polyedro-Text-Provider": this.providers.generation(),
      ...backendHeaders(runtimeConfig.backendRevision),
    };
  }
}

/** Cloud Run corta a los 300 s: pasado eso no hay respuesta que esperar. */
const GENERATION_TIMEOUT_MS = 300_000;
/** Una promesa que no resuelve nunca es indistinguible de una pantalla colgada.
 *  Esto la convierte en un error que se puede leer. */
async function withDeadline<T>(promise: PromiseLike<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/** El plazo cubre hasta las cabeceras. El cuerpo puede seguir llegando después:
 *  una investigación legítima tarda dos o tres minutos. */
async function fetchWithDeadline(url: string, ms: number, message: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw new Error(message);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export type KoboyoIcon = {
  slug: string;
  name: string;
  category: string;
  width: number;
  height: number;
};

export type KoboyoIconWithSvg = KoboyoIcon & { svg: string };
