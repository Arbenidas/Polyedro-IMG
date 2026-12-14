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
/** Lo que sale de investigar y dirigir, antes de generar imágenes. */
export type IdeaPlan = { request: IdeaRequest; research: { brief: string; sources: Array<{ title: string; url: string }> }; piece: DirectedPiece };
export type IdeaApproach = "editorial" | "full-ai";
export type BuiltInStyleId =
  | "desk-collage"
  | "zine-process"
  | "retro-postit"
  | "mixed-media"
  | "swiss-grid"
  | "maximalism"
  | "fluid-editorial"
  | "naive-imperfect"
  | "desk-photo"
  | "web-card"
  | "paper-folder"
  | "composition-guide"
  | "sticker-desk"
  | "editorial-paper"
  | "photo-editorial"
  | "swiss-editorial"
  | "data-editorial"
  | "anatomy-grid"
  | "clay-editorial";
export type StudioStyleId = BuiltInStyleId | (string & {});
export type IdeaRequest = { idea: string; format: IdeaFormat; approach?: IdeaApproach; style?: StudioStyleId; /** Estilo propio sacado de las referencias: sustituye a los estilos predeterminados. */ customStyle?: string; palette?: CarouselPalette; instruction?: string; referenceImageUrl?: string;
  /** Fotos propias de la persona (retrato, producto…) para las láminas de Arte IA. */
  photos?: string[];
  /** Estética de una inspiración Arte IA que se copia tal cual al generar. */
  styleLock?: { style: string; palette?: string[] };
  /** Guía según el tipo de publicación (marca personal, técnico, producto). */
  guidance?: string;
  /** Logo de la marca en data URL: se coloca como capa en cada lámina. */
  logo?: string };
/** Contenido de una pieza dirigida por la IA: imágenes por generar y su estilo común. */
export type DirectedContent = EditorialOutputContent & { directorArt?: PendingArt[]; directorDesign?: DirectorDesign };

export type StudioStylePreset = {
  id: StudioStyleId;
  label: string;
  detail: string;
  image: string;
  swatch: string;
};

export const CAROUSEL_STYLES: StudioStylePreset[] = [
  { id: "desk-collage", label: "Desk Collage", detail: "Tapete verde, recortes y tiras", image: "/styles/ref-desk-collage.jpg", swatch: "linear-gradient(135deg,#3f6a3c 55%,#f2df3a 55%)" },
  { id: "zine-process", label: "Zine & Process", detail: "Foto cálida, serif y doodles", image: "/styles/ref-zine-process.jpg", swatch: "linear-gradient(135deg,#1d4ed8 55%,#f5f0e4 55%)" },
  { id: "retro-postit", label: "Retro & Post-its", detail: "Objeto retro y notas a mano", image: "/styles/ref-retro-postit.jpg", swatch: "linear-gradient(135deg,#2a2c29 55%,#4ade80 55%)" },
  { id: "mixed-media", label: "Mixed Media", detail: "B&N halftone, color y marcador", image: "/styles/ref-mixed-media.jpg", swatch: "linear-gradient(135deg,#e84a27 55%,#f7df34 55%)" },
  { id: "swiss-grid", label: "Swiss Grid", detail: "Retícula estricta y alto impacto", image: "/styles/ref-swiss-grid.jpg", swatch: "linear-gradient(135deg,#f5f2eb 58%,#e63b1f 58%)" },
  { id: "maximalism", label: "Maximalism", detail: "Papel rasgado, multiply y rayones", image: "/styles/ref-maximalism.jpg", swatch: "linear-gradient(135deg,#e63b4b 50%,#2563eb 50%)" },
  { id: "fluid-editorial", label: "Fluid Editorial", detail: "Máscaras fluidas y minimalismo", image: "/styles/ref-fluid-editorial.jpg", swatch: "linear-gradient(135deg,#f6f4ef 55%,#0f766e 55%)" },
  { id: "naive-imperfect", label: "Naive / Riso", detail: "Trazo a mano, crayón y riso", image: "/styles/ref-naive-imperfect.jpg", swatch: "linear-gradient(135deg,#f7f3e8 50%,#2563eb 50%)" },
  { id: "desk-photo", label: "Real Setup", detail: "Foto real de escritorio y texto mínimo", image: "/styles/ref-desk-photo.jpg", swatch: "linear-gradient(135deg,#1a1a1a 55%,#f2f0ec 55%)" },
  { id: "web-card", label: "Web Card", detail: "Serif, buscador y captura con notas", image: "/styles/ref-web-card.jpg", swatch: "linear-gradient(135deg,#fbf5f4 55%,#efe4fa 55%)" },
  { id: "paper-folder", label: "Paper Folder", detail: "Carpeta de papel, serif y garabatos", image: "/styles/ref-paper-folder.jpg", swatch: "linear-gradient(135deg,#f3e7c6 55%,#7a1f1f 55%)" },
  { id: "composition-guide", label: "Photo Guide", detail: "Flat-lay luminoso con guías punteadas", image: "/styles/ref-composition-guide.jpg", swatch: "linear-gradient(135deg,#f4f3f1 55%,#141413 55%)" },
  { id: "sticker-desk", label: "Sticker Desk", detail: "Foto cenital, stickers y lettering", image: "/styles/ref-sticker-desk.jpg", swatch: "linear-gradient(135deg,#7a5434 55%,#fff3a6 55%)" },
  { id: "editorial-paper", label: "Editorial Paper", detail: "Revista en papel crema y naranja", image: "/styles/ref-editorial-paper.jpg", swatch: "linear-gradient(135deg,#f5f2eb 55%,#e85527 55%)" },
  { id: "photo-editorial", label: "Quiet Light", detail: "Foto de cine con mucho aire arriba", image: "/styles/ref-photo-editorial.jpg", swatch: "linear-gradient(135deg,#c9b8a3 55%,#ffffff 55%)" },
  { id: "swiss-editorial", label: "Checklist", detail: "Blanco, naranja y casillas suizas", image: "/styles/ref-swiss-editorial.jpg", swatch: "linear-gradient(135deg,#ffffff 55%,#ff4f00 55%)" },
  { id: "data-editorial", label: "Data Story", detail: "Cifra monumental y barra de datos", image: "/styles/ref-data-editorial.jpg", swatch: "linear-gradient(135deg,#f7f5f0 55%,#141413 55%)" },
  { id: "anatomy-grid", label: "Anatomy", detail: "Tarjeta con resaltados y etiquetas", image: "/styles/ref-anatomy-grid.jpg", swatch: "linear-gradient(135deg,#f6f4ee 55%,#f59e0b 55%)" },
  { id: "clay-editorial", label: "Clay 3D", detail: "Escultura de arcilla mate y cálida", image: "/styles/ref-clay-editorial.jpg", swatch: "linear-gradient(135deg,#faf4ea 55%,#e05a2b 55%)" },
];

export function styleReferenceImageFor(styleId?: string): string | undefined {
  return CAROUSEL_STYLES.find(s => s.id === styleId)?.image;
}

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
  /** Investigar y dirigir en un paso: lo que se crea antes de gastar en imágenes. */
  async createFromIdea(brandId: string, request: IdeaRequest, signal?: AbortSignal, onStage?: (stage: "research" | "direct" | "compose") => void): Promise<EditorialOutput> {
    const plan = await this.planFromIdea(request, signal, onStage);
    onStage?.("compose");
    return this.buildFromPlan(brandId, plan);
  }

  /** 1 y 2: investiga y dirige. Devuelve el plan para que la persona lo revise antes de generar las imágenes. */
  async planFromIdea(request: IdeaRequest, signal?: AbortSignal, onStage?: (stage: "research" | "direct") => void): Promise<IdeaPlan> {
    // 1. Investigar: brief con datos, ángulo y referencias visuales.
    onStage?.("research");
    const instruction = [request.guidance, request.instruction].filter(Boolean).join(" ").slice(0, 600) || undefined;
    const research = await this.job<{ brief: string; sources: Array<{ title: string; url: string }> }>("research", { idea: request.idea, instruction }, signal);
    // 2. Dirigir: concepto, paleta, tipografía y capas de cada lámina.
    onStage?.("direct");
    return { request, research, piece: await this.direct(request, research, signal) };
  }

  /** Vuelve a dirigir con un cambio pedido por la persona, sin repetir la investigación. */
  async replan(plan: IdeaPlan, change: string, signal?: AbortSignal): Promise<IdeaPlan> {
    const request = { ...plan.request, instruction: [plan.request.instruction, `Cambios pedidos sobre la propuesta anterior «${plan.piece.title}»: ${change}`].filter(Boolean).join(" ").slice(0, 900) };
    return { request, research: plan.research, piece: await this.direct(request, plan.research, signal) };
  }

  private direct(request: IdeaRequest, research: IdeaPlan["research"], signal?: AbortSignal) {
    const { logo, guidance, customStyle, photos, styleLock, ...direct } = request;
    if (photos?.length) Object.assign(direct, { instruction: [direct.instruction, `La persona adjunta ${photos.length === 1 ? "una foto propia" : `${photos.length} fotos propias`} (su retrato, su producto o su trabajo) que deben aparecer en la pieza. En el prompt de cada lámina donde salga, escribe literalmente "the attached photo" y descríbela como sujeto principal; no inventes otro sujeto en su lugar.`].filter(Boolean).join(" ").slice(0, 1200) });
    if (customStyle) Object.assign(direct, { style: `propio: ${customStyle}`.slice(0, 200) });
    const idea = guidance ? `${request.idea}\n\nTIPO DE PUBLICACIÓN: ${guidance}` : request.idea;
    return this.job<DirectedPiece>("direct", { ...direct, idea, brief: research.brief, sources: research.sources }, signal);
  }

  /** 3: compone las capas del plan revisado y crea la pieza; las imágenes se generan en el editor. */
  async buildFromPlan(brandId: string, plan: IdeaPlan): Promise<EditorialOutput> {
    const { request, piece } = plan;
    const { logo } = request;
    // Componer las capas; las imágenes quedan pendientes para el editor.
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
    if (logo) await this.placeLogo(brandId, logo, slides.map(s => s.scene));
    const styleReferenceUrl = request.referenceImageUrl ?? styleReferenceImageFor(request.style);
    const content: DirectedContent = {
      format: request.format, hook: piece.hook, caption: piece.caption, cta: piece.cta,
      sources: dossier.sources,
      design: { ...DEFAULT_DESIGN, typography: "sans" }, slides, directorArt: pending,
      directorDesign: {
        approach: piece.approach ?? request.approach ?? "editorial",
        ...(request.style ? { style: request.style } : {}),
        ...(styleReferenceUrl ? { styleReferenceUrl } : {}),
        ...(request.photos?.length ? { photos: request.photos } : {}),
        ...(request.styleLock ? { styleLock: request.styleLock } : {}),
        colors: piece.colors, fonts: piece.fonts, imageStyle: piece.imageStyle, concept: piece.concept,
      },
    };
    return this.insert(brandId, piece.title, dossier, content);
  }

  /** Añade el logo como capa editable, arriba a la izquierda y del mismo tamaño en todas las láminas. */
  private async placeLogo(brandId: string, logo: string, scenes: SocialCanvasScene[]) {
    const blob = await (await fetch(logo)).blob();
    const size = await new Promise<{ w: number; h: number }>(resolve => { const img = new Image(); img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight }); img.onerror = () => resolve({ w: 1, h: 1 }); img.src = logo; });
    const asset = await this.store(brandId, blob, "logo.png");
    for (const scene of scenes) {
      const box = 84, ratio = size.w / size.h, width = Math.round(Math.min(260, box * Math.max(1, ratio))), height = Math.round(width / Math.max(ratio, 0.01));
      scene.elements.push({ id: crypto.randomUUID(), type: "image", role: "logo", name: "Logo", x: scene.width - 56 - width, y: scene.height - 48 - Math.min(height, box), width, height: Math.min(height, box), imageFit: "contain", ...asset });
    }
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
  async createBlank(brandId: string, title: string, format: CanvasFormat, background = "#f5f2eb", empty = false): Promise<EditorialOutput> {
    const scene = this.scene(format.width, format.height, background, empty ? [] : this.headline(title || "Tu titular aquí", format.width, format.height, "#171613"));
    return this.createOutput(brandId, title || "Lienzo en blanco", scene, "Lienzo en blanco del estudio");
  }

  /** Pieza nueva a partir de una plantilla ya armada (showroom de plantillas). */
  async createFromScene(brandId: string, title: string, scene: SocialCanvasScene): Promise<EditorialOutput> {
    return this.createOutput(brandId, title, scene, "Creada desde una plantilla del showroom");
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

  /** «Usar» una pieza de la biblioteca: copia editable en la galería propia (el original no se toca). */
  copyFromLibrary(brandId: string, piece: EditorialOutput): Promise<EditorialOutput> {
    const now = new Date().toISOString();
    const title = piece.title || "Pieza de la biblioteca";
    const dossier: Dossier = {
      title, summary: "Copia de una pieza de la biblioteca de Polyedro IMG.", whyItMatters: "Punto de partida de la biblioteca pública.",
      angle: "Copia editable", verifiedAt: now, evidenceStatus: "authored",
      warning: "Copia de la biblioteca: revisa textos y datos antes de publicar.", facts: [], sources: [],
    };
    return this.insert(brandId, title, dossier, structuredClone(piece.content));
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
