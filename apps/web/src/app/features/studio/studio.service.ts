import { Injectable } from "@angular/core";
import type { CarouselDoc, CarouselPalette, CarouselStyleId, Dossier, EditorialOutput, EditorialOutputContent, SocialCanvasElement, SocialCanvasScene, SocialDesign } from "@polyedro/contracts";
import type { Json } from "@polyedro/contracts/database";
import { SupabaseService } from "../../supabase.service";
import { WorkspaceService } from "../workspace/workspace.service";
import { RemoteAssetService } from "../editor/remote-asset.service";
import { LocalVisualsService } from "../workspace/local-visuals.service";
import { OpenAiImagesService, type ImageQuality } from "./openai-images.service";
import { composeDirectedSlide, ensureFonts, type DirectedPiece, type DirectorDesign, type PendingArt } from "./director-compose";

export type CanvasFormat = { id: "portrait" | "square" | "story"; label: string; detail: string; width: number; height: number };
export const CANVAS_FORMATS: CanvasFormat[] = [
  { id: "portrait", label: "Retrato 4:5", detail: "Instagram y LinkedIn", width: 1080, height: 1350 },
  { id: "square", label: "Cuadrado 1:1", detail: "Feed clásico", width: 1080, height: 1080 },
  { id: "story", label: "Vertical 9:16", detail: "Stories, Reels, TikTok", width: 1080, height: 1920 },
];

export const CREATIVE_STYLES: Array<{ id: string; label: string; prompt: string; swatch: string }> = [
  { id: "editorial-photo", label: "Foto editorial", prompt: "Editorial magazine photograph, natural light, rich film color, shallow depth of field.", swatch: "linear-gradient(135deg,#dfd8cc,#8c7a6b)" },
  { id: "riso", label: "Risografía", prompt: "Risograph print in two flat inks with visible grain and slight misregistration, bold simple shapes.", swatch: "linear-gradient(135deg,#ff5e7e,#2b4c9b)" },
  { id: "clay", label: "3D arcilla", prompt: "Soft matte clay 3D render, rounded tactile forms, studio lighting, playful.", swatch: "linear-gradient(135deg,#f3a683,#e64b22)" },
  { id: "collage", label: "Collage", prompt: "Vintage halftone paper collage, cut edges, mixed textures, high contrast.", swatch: "linear-gradient(135deg,#e9e2d0,#171613)" },
  { id: "swiss", label: "Póster suizo", prompt: "Swiss international style poster art, strict grid, bold geometric shapes, flat color, lots of negative space.", swatch: "linear-gradient(135deg,#e64b22,#f5f2eb)" },
  { id: "neon", label: "Neón", prompt: "Cinematic neon-lit scene, deep shadows, saturated magenta and cyan glow, moody atmosphere.", swatch: "linear-gradient(135deg,#ff2bd6,#22d3ee)" },
];

export type IdeaFormat = "carousel" | "single";
export type IdeaApproach = "editorial" | "full-ai";
export type StudioStyleId = "editorial-paper" | "photo-editorial" | "swiss-editorial" | "data-editorial" | "anatomy-grid" | "clay-editorial";
export type IdeaRequest = { idea: string; format: IdeaFormat; approach?: IdeaApproach; style?: StudioStyleId; palette?: CarouselPalette; instruction?: string };
/** Contenido de una pieza dirigida por la IA: imágenes por generar y su estilo común. */
export type DirectedContent = EditorialOutputContent & { directorArt?: PendingArt[]; directorDesign?: DirectorDesign };

export const CAROUSEL_STYLES: Array<{ id: StudioStyleId; label: string; detail: string; swatch: string }> = [
  { id: "editorial-paper", label: "Editorial papel", detail: "Papel crema, naranja y stickers", swatch: "linear-gradient(135deg,#f5f2eb 55%,#e85527 55%)" },
  { id: "photo-editorial", label: "Foto editorial", detail: "Foto a sangre + aire superior", swatch: "linear-gradient(180deg,#5d768d 55%,#3b4f3a 55%)" },
  { id: "swiss-editorial", label: "Suizo / Checklist", detail: "Blanco puro y retícula 8pt", swatch: "linear-gradient(135deg,#ffffff 62%,#ff4f00 62%)" },
  { id: "data-editorial", label: "Periodismo datos", detail: "Cifra monumental + barra", swatch: "linear-gradient(135deg,#f7f5f0 55%,#141413 55%)" },
  { id: "anatomy-grid", label: "Anatomía técnica", detail: "Papel milimetrado + callouts", swatch: "linear-gradient(135deg,#f6f4ee 50%,#2563eb 50%)" },
  { id: "clay-editorial", label: "3D Clay cálido", detail: "Arcilla mate sobre crema", swatch: "linear-gradient(135deg,#faf4ea 50%,#e05a2b 50%)" },
];

export type CreativeRequest = { title: string; prompt: string; style: string; format: CanvasFormat; palette: string[]; quality: ImageQuality };

const DEFAULT_DESIGN: SocialDesign = { theme: "paper", layout: "editorial", typography: "sans", brand: "" };

/**
 * Piezas creadas desde el estudio (sin pasar por la investigación). Se guardan
 * como cualquier otra salida social de Polyedro: ficha «authored» + salida.
 */
@Injectable({ providedIn: "root" })
export class StudioService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly workspace: WorkspaceService,
    private readonly assets: RemoteAssetService,
    private readonly localVisuals: LocalVisualsService,
    private readonly openai: OpenAiImagesService,
  ) {}

  /**
   * Idea → pieza: GPT investiga en la web y escribe el carrusel v2 (o una sola
   * lámina). El editor compone las láminas y genera la portada al abrirla.
   */
  async createFromIdea(brandId: string, request: IdeaRequest, signal?: AbortSignal, onStage?: (stage: "research" | "direct" | "compose") => void): Promise<EditorialOutput> {
    // 1. Investigar: brief con datos, ángulo y referencias visuales.
    onStage?.("research");
    const research = await this.job<{ brief: string; sources: Array<{ title: string; url: string }> }>("research", { idea: request.idea, instruction: request.instruction }, signal);
    // 2. Dirigir: concepto, paleta, tipografía y capas de cada lámina.
    onStage?.("direct");
    const piece = await this.job<DirectedPiece>("direct", { ...request, brief: research.brief, sources: research.sources }, signal);
    // 3. Componer las capas; las imágenes quedan pendientes para el editor.
    onStage?.("compose");
    await ensureFonts([piece.fonts.display, piece.fonts.text, piece.fonts.accent]);
    const now = new Date().toISOString();
    const dossier: Dossier = {
      title: piece.title, summary: piece.hook || piece.caption.slice(0, 280), whyItMatters: piece.caption, angle: piece.concept,
      verifiedAt: now, evidenceStatus: piece.sources.length ? "sources" : "authored",
      warning: piece.sources.length ? "Investigado con búsqueda web de OpenAI; revisa las fuentes antes de publicar." : "Sin fuentes: revisa los datos antes de publicar.",
      facts: [], sources: piece.sources.map(source => ({ url: source.url, title: source.title, snippet: "" })), originalText: request.idea, researchQuery: request.idea,
    };
    const pending: PendingArt[] = [];
    const slides = [];
    for (const [index, slide] of piece.slides.entries()) {
      const id = crypto.randomUUID();
      const scene = await composeDirectedSlide(slide, index, piece.slides.length, piece, id, pending);
      const words = slide.layers.flatMap(l => l.type === "text" ? [l.text] : []);
      slides.push({ id, heading: slide.heading || words[0] || piece.title, body: words.slice(1).join(" "), kicker: "", type: (index === 0 ? "cover" : index === piece.slides.length - 1 ? "closing" : "explain") as "cover" | "explain" | "closing", scene });
    }
    const content: DirectedContent = {
      format: request.format, hook: piece.hook, caption: piece.caption, cta: piece.cta,
      design: { ...DEFAULT_DESIGN, typography: "sans" }, slides, directorArt: pending,
      directorDesign: { approach: piece.approach ?? request.approach ?? "editorial", colors: piece.colors, fonts: piece.fonts, imageStyle: piece.imageStyle, concept: piece.concept },
    };
    return this.insert(brandId, piece.title, dossier, content);
  }

  /**
   * Las llamadas largas de la IA corren en segundo plano en OpenAI: se lanza el
   * trabajo y se consulta cada pocos segundos hasta que termina (máx. 8 min).
   */
  private async job<T>(step: "research" | "direct", body: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
    const { job } = await this.openai.invoke<{ job: string }>({ operation: step, ...body }, signal, 60_000);
    const deadline = Date.now() + 8 * 60_000;
    while (Date.now() < deadline) {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, 4000);
        signal?.addEventListener("abort", () => { clearTimeout(timer); reject(new DOMException("Cancelado", "AbortError")); }, { once: true });
      });
      const polled = await this.openai.invoke<{ status: "running" | "done"; result?: T }>({ operation: "job", job, step, ...body }, signal, 60_000);
      if (polled.status === "done" && polled.result) return polled.result;
    }
    throw new Error("La IA tardó demasiado. Reintenta.");
  }

  /** Lienzo con una imagen creativa de fondo y un titular editable encima. */
  async createCreative(brandId: string, request: CreativeRequest, signal?: AbortSignal): Promise<EditorialOutput> {
    const style = CREATIVE_STYLES.find(item => item.id === request.style) ?? CREATIVE_STYLES[0]!;
    const { width, height } = request.format;
    const image = await this.openai.generate({ operation: "creative", prompt: request.prompt, style: style.prompt, palette: request.palette, aspectRatio: width / height, quality: request.quality }, signal);
    const blob = await (await fetch(image.image)).blob();
    const asset = await this.store(brandId, blob, `${request.title || "imagen-creativa"}.png`);
    const background: SocialCanvasElement = {
      id: crypto.randomUUID(), type: "image", role: "illustration", x: 0, y: 0, width, height, imageFit: "cover", ...asset,
      generation: { prompt: { technique: "vector-editorial", palette: request.palette, scene: request.prompt, objects: [], relation: "", composition: "full bleed", light: "", mood: style.label }, description: request.prompt, model: image.model, provider: "openai", mode: "illustration", width, height, createdAt: new Date().toISOString(), originalAssetPath: asset.assetPath, originalAssetId: asset.localAssetId },
    };
    const scene = this.scene(width, height, request.palette[0] ?? "#171613", [background, ...this.headline(request.title, width, height)]);
    return this.createOutput(brandId, request.title || "Imagen creativa", scene, request.prompt);
  }

  /** Lienzo vacío con un titular, para diseñar a mano. */
  async createBlank(brandId: string, title: string, format: CanvasFormat, background = "#f5f2eb"): Promise<EditorialOutput> {
    const scene = this.scene(format.width, format.height, background, this.headline(title || "Tu titular aquí", format.width, format.height, "#171613"));
    return this.createOutput(brandId, title || "Lienzo en blanco", scene, "Lienzo en blanco del estudio");
  }

  private scene(width: number, height: number, background: string, elements: SocialCanvasElement[]): SocialCanvasScene {
    return { version: 1, width, height, background, elements };
  }

  private headline(text: string, width: number, height: number, fill = "#ffffff"): SocialCanvasElement[] {
    if (!text.trim()) return [];
    const margin = 80;
    return [{
      id: crypto.randomUUID(), type: "text", role: "custom", name: "Titular", text: text.trim(), x: margin, y: Math.round(height * 0.68), width: width - margin * 2, height: 260,
      fontSize: width > 1000 && height > 1500 ? 104 : 92, fontWeight: 700, fontFamily: "Inter Tight", fill, lineHeight: 1.02, textAlign: "left",
      shadow: fill === "#ffffff" ? { color: "rgba(0,0,0,.45)", blur: 24, offsetX: 0, offsetY: 4 } : undefined,
    }];
  }

  private async store(brandId: string, blob: Blob, name: string): Promise<{ assetPath?: string; localAssetId?: string }> {
    if (this.workspace.local) return { localAssetId: await this.localVisuals.store(blob, name) };
    const asset = await this.assets.upload({ brandId, file: blob, name, kind: "social-slide-art", tags: ["polyedro-img", "creative"] });
    return { assetPath: asset.storage_path as string };
  }

  private async createOutput(brandId: string, title: string, scene: SocialCanvasScene, summary: string): Promise<EditorialOutput> {
    const now = new Date().toISOString();
    const dossier: Dossier = {
      title, summary, whyItMatters: "Pieza visual creada en Polyedro IMG.", angle: "Diseño libre", verifiedAt: now,
      evidenceStatus: "authored", warning: "Pieza creada a mano en el estudio de imágenes; no tiene investigación.", facts: [], sources: [],
    };
    const content: EditorialOutputContent = {
      format: "single", hook: title, caption: "", cta: "", design: DEFAULT_DESIGN,
      slides: [{ id: crypto.randomUUID(), heading: title, body: "", kicker: "", type: "cover", scene }],
    };
    return this.insert(brandId, title, dossier, content);
  }

  private async insert(brandId: string, title: string, dossier: Dossier, content: EditorialOutputContent): Promise<EditorialOutput> {
    const now = new Date().toISOString();
    const topic = await this.workspace.saveDossier(brandId, dossier);
    if (this.workspace.local) {
      const row: EditorialOutput = { id: crypto.randomUUID(), owner_id: "local", brand_id: brandId, topic_id: topic.id, kind: "social", title: title.slice(0, 200), instruction: "Polyedro IMG", content, created_at: now, updated_at: now };
      localStorage.setItem("polyedro-v2-outputs", JSON.stringify([row, ...JSON.parse(localStorage.getItem("polyedro-v2-outputs") ?? "[]")]));
      return row;
    }
    const { data, error } = await this.supabase.client.from("editorial_outputs")
      .insert({ owner_id: topic.owner_id, brand_id: brandId, topic_id: topic.id, kind: "social", title: title.slice(0, 200), instruction: "Polyedro IMG", content: content as unknown as Json })
      .select("*").single();
    if (error || !data) throw error ?? new Error("No se pudo crear la pieza.");
    return data as unknown as EditorialOutput;
  }
}
