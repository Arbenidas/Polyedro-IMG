import { isQuotaError } from "../../core/maintenance";
import { CommonModule } from "@angular/common";
import { Component, ElementRef, OnDestroy, OnInit, ViewChild, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import type { Dossier, EditorialOutput, EditorialOutputContent, SocialCanvasElement, SocialCanvasScene, SocialDesign, SocialSlide } from "@polyedro/contracts";
import { WorkspaceService, topicDossier } from "../workspace/workspace.service";
import { downloadBlob, exportSlide, loadSocialFonts, socialDesign, socialPalette } from "../workspace/output-export";
import { drawDiagram } from "../workspace/social-diagram";
import { GenerationService } from "../generation/generation.service";
import { RemoteAssetService } from "../editor/remote-asset.service";
import { SocialWorkbenchComponent } from "../workspace/social-workbench.component";
import { LocalVisualsService } from "../workspace/local-visuals.service";
import { createSocialScene, renderSocialScene } from "../workspace/social-canvas";
import { mergeEdits, syncSlideFromScene } from "../workspace/carousel-system";
import { composeSocialSlide, slidesFromDoc, withSlideText } from "../carousel/carousel-bridge";
import { chromaKey, generateCarouselArt } from "../carousel/carousel-art";
import type { DirectedContent, StudioStyleId } from "./studio.service";
import { ensureFonts, sceneFamilies, type PendingArt } from "./director-compose";
import { cloneSceneWithNewIds, recolorScene, refreshSceneFolio, remapSceneFonts, syncSceneText } from "../workspace/social-scene.mutations";
import { OutputHistory } from "../workspace/output-editor.history";
import { runtimeConfig } from "../../core/runtime-config";
import { OpenAiImagesService } from "./openai-images.service";
import { SavedCompositionsService } from "./saved-compositions.service";

const SLIDE_LIMIT = 10;

/**
 * Editor de carrusel / imagen única de Polyedro IMG. Abre las mismas piezas
 * (`editorial_outputs` de tipo social) que polyedro-editorial y las guarda en
 * la misma base. Cada lámina es una escena Fabric editable por capas.
 */
@Component({
  selector: "poly-carousel-editor",
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SocialWorkbenchComponent],
  templateUrl: "./carousel-editor.component.html",
  styleUrls: ["../workspace/workspace.css", "./carousel-editor.component.css"],
})
export class CarouselEditorComponent implements OnInit, OnDestroy {
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "local-brand";
  readonly output = signal<EditorialOutput | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal("");
  readonly notice = signal("");
  /** Imágenes que la IA no pudo pintar: se muestran fijas con «Reintentar» hasta resolverlas. */
  /** Láminas que la IA está creando ahora mismo (ids): la tira y el lienzo muestran la carga. */
  readonly pendingSlides = signal<string[]>([]);
  readonly failedArt = signal<{ count: number; reason: string; cap: boolean } | null>(null);
  readonly dirty = signal(false);
  readonly slideIndex = signal(0);
  readonly exporting = signal(false);
  readonly explanation = signal<Dossier | null>(null);
  readonly coverArtBusy = signal(false);
  @ViewChild("publishDialog") publishDialog?: ElementRef<HTMLDialogElement>;
  private previewTimer?: ReturnType<typeof setTimeout>;
  private readonly assetCache = new Map<string, Promise<string>>();
  private readonly history = new OutputHistory<EditorialOutputContent>();
  private historyTimer?: ReturnType<typeof setTimeout>;
  private applyingHistory = false;
  private readonly accountEpochAtStart: number;
  private readonly onKeydown = (event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey)) return;
    const target = event.target as HTMLElement | null;
    if (target && !target.matches("textarea[data-fabric]") && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
    const key = event.key.toLowerCase();
    if (key === "z" && !event.shiftKey) { event.preventDefault(); this.undo(); }
    else if ((key === "z" && event.shiftKey) || key === "y") { event.preventDefault(); this.redo(); }
    else if (key === "s") { event.preventDefault(); void this.save(); }
  };

  constructor(
    private readonly route: ActivatedRoute,
    readonly workspace: WorkspaceService,
    private readonly generation: GenerationService,
    private readonly assets: RemoteAssetService,
    private readonly localVisuals: LocalVisualsService,
    private readonly openai: OpenAiImagesService,
    private readonly savedCompositions: SavedCompositionsService,
  ) {
    this.accountEpochAtStart = workspace.accountEpoch;
  }

  async ngOnInit() {
    try {
      const o = await this.workspace.output(this.route.snapshot.paramMap.get("outputId") ?? "");
      if (!o || o.brand_id !== this.brandId) throw new Error("No se encontró esta pieza.");
      if (o.kind !== "social") throw new Error("Esta pieza no es un carrusel ni una imagen. Ábrela en Polyedro Editorial.");
      const first = o.content.slides?.[0];
      if (first && (o.content.diagram || o.content.diagramSvg || o.content.diagramScene)) {
        first.diagram ??= o.content.diagram;
        first.diagramSvg ??= o.content.diagramSvg;
        first.diagramScene ??= o.content.diagramScene;
        delete o.content.diagram; delete o.content.diagramSvg; delete o.content.diagramScene;
      }
      await loadSocialFonts(o.content).catch(() => undefined);
      await ensureFonts(sceneFamilies((o.content.slides ?? []).map(slide => slide.scene))).catch(() => undefined);
      this.output.set(o);
      await this.ensureScenes(o);
      const topic = await this.workspace.topic(o.topic_id).catch(() => null);
      if (topic) this.explanation.set(topicDossier(topic));
      this.history.reset(structuredClone(o.content));
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo abrir la pieza.");
    } finally {
      this.loading.set(false);
      window.addEventListener("keydown", this.onKeydown);
    }
  }

  design() { return socialDesign(this.output()?.content ?? {}); }
  palette() { return socialPalette(this.output()?.content ?? {}); }
  isFullAi() { return (this.output()?.content as DirectedContent | undefined)?.directorDesign?.approach === "full-ai"; }
  visuals(): SocialSlide[] { return this.output()?.content.slides ?? []; }
  currentSlide(): SocialSlide | undefined { return this.visuals()[this.slideIndex()]; }
  canvasWorkbench() { return this.visuals().length > 0 && this.visuals().every(s => !!s.scene); }
  pieceSources() {
    const merged = [...(this.output()?.content.sources ?? []), ...(this.explanation()?.sources ?? [])];
    const seen = new Set<string>();
    return merged.filter(src => {
      const key = (src.url || src.title || "").trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  setDesign(value: Partial<SocialDesign>) {
    const o = this.output();
    if (!o) return;
    const before = this.palette();
    const beforeFont = this.design().typography;
    o.content.design = { ...this.design(), ...value };
    const after = this.palette();
    if (before.background !== after.background || before.ink !== after.ink || before.muted !== after.muted || before.accent !== after.accent || before.panel !== after.panel) {
      for (const slide of o.content.slides ?? []) if (slide.scene) slide.scene = recolorScene(slide.scene, before, after);
    }
    if (value.typography && value.typography !== beforeFont) {
      const face = value.typography === "serif" ? "Merriweather" : "Space Grotesk Variable";
      for (const slide of o.content.slides ?? []) if (slide.scene) slide.scene = remapSceneFonts(slide.scene, face);
    }
    this.changed();
  }

  setPieceTitle(title: string) {
    const o = this.output();
    if (!o) return;
    o.title = title;
    this.changed(false);
  }

  /** Todas las láminas se componen en escenas editables del motor v2. */
  private async ensureScenes(o: EditorialOutput) {
    let slides = o.content.slides ?? [];
    slides.forEach((slide, index) => { slide.id ??= o.id + ":slide:" + index; });
    const doc = o.content.carousel;
    if (doc && !slides.some(slide => slide.carousel)) {
      slides = slidesFromDoc(doc, o.id);
      o.content.slides = slides;
      o.content.design = { ...this.design(), direction: doc.style };
    }
    for (const [index, slide] of slides.entries()) {
      if (slide.scene) continue;
      if (slide.image || slide.logo || slide.diagramSvg || slide.diagram?.nodes?.length) await this.enableCanvas(slide, index);
      else slide.scene = composeSocialSlide(slide, index, slides.length, this.design().direction, this.design().brand);
    }
    void this.ensureCoverArt(o);
    void this.ensureDirectorArt(o);
  }

  /**
   * Imágenes que pidió la IA directora:
   * - En modo «Arte IA completo» (`full-slide`): genera primero la portada (lámina 0)
   *   y la pasa como referencia visual al resto para mantener 100% de coherencia.
   * - En modo «Editorial por capas»: genera los recortes/fondos en paralelo y añade
   *   sombra de estudio a los recortes para integrarlos sobre el papel.
   */
  private syncFailedArt(o: EditorialOutput) {
    const failed = ((o.content as DirectedContent).directorArt ?? []).filter(p => p.failed);
    this.failedArt.set(failed.length ? { count: failed.length, reason: failed[0]!.failed!, cap: isQuotaError(failed[0]!.failed) } : null);
  }

  /** Limpia los fallos y vuelve a pedir las imágenes pendientes. */
  retryFailedArt() {
    const o = this.output(); if (!o || this.coverArtBusy()) return;
    for (const item of (o.content as DirectedContent).directorArt ?? []) delete item.failed;
    this.failedArt.set(null);
    void this.ensureDirectorArt(o);
  }

  private async ensureDirectorArt(o: EditorialOutput) {
    this.syncFailedArt(o);
    const content = o.content as DirectedContent;
    const queue = (content.directorArt ?? []).filter(item => !item.failed);
    const design = content.directorDesign;
    if (!queue.length || !design || this.coverArtBusy()) return;
    this.coverArtBusy.set(true);
    const perSlide = new Map<string, number>();
    for (const item of queue) perSlide.set(item.slideId, (perSlide.get(item.slideId) ?? 0) + 1);
    this.pendingSlides.set([...perSlide.keys()]);
    let done = 0;
    const total = queue.length;
    const isFullAi = queue.some(item => item.kind === "full-slide");
    this.notice.set(
      isFullAi
        ? `Renderizando ${total} ${total === 1 ? "lámina completa" : "láminas completas"} con IA (coherencia visual activada)…`
        : `La IA está generando ${total} ${total === 1 ? "imagen" : "imágenes"} para tus láminas (≈1 min)…`,
    );

    let coverReference: string | undefined;
    let styleReferenceDataUrl: string | undefined;
    if (isFullAi && design.styleReferenceUrl) {
      if (design.styleReferenceUrl.startsWith("data:")) {
        styleReferenceDataUrl = design.styleReferenceUrl;
      } else {
        try {
          const res = await fetch(design.styleReferenceUrl);
          if (res.ok) {
            const blob = await res.blob();
            styleReferenceDataUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = () => reject(reader.error);
              reader.readAsDataURL(blob);
            });
          }
        } catch {
          // Si no se puede leer la referencia local, genera solo con la styleBible.
        }
      }
    }
    const colors = design.colors;

    const run = async (item: PendingArt) => {
      try {
        const isFullSlide = item.kind === "full-slide";
        const cutout = item.kind === "cutout";
        let imageDataUrl: string;
        if (isFullSlide) {
          const useCoverRef = !!coverReference;
          const refImg = useCoverRef ? coverReference : styleReferenceDataUrl;
          const result = await this.openai.generate({
            operation: "full-slide",
            prompt: item.prompt,
            // Con una inspiración, su estética manda: el estilo del director solo aporta el concepto.
            style: (design.styleLock ? `${design.styleLock.style} Keep this exact look; adapt only the subject and text. Concept: ${design.concept}` : `${design.imageStyle} Concept: ${design.concept}`).slice(0, 2800),
            palette: design.styleLock?.palette?.length ? design.styleLock.palette : [colors.background, colors.surface, colors.accent, colors.accent2, colors.ink],
            slideIndex: item.slideIndex ?? 0,
            slideCount: content.slides?.length ?? total,
            ...(refImg ? { referenceImage: refImg, referenceKind: useCoverRef ? "cover" : "style" } : {}),
            // Las fotos propias van en la portada y en las láminas cuyo prompt las pide.
            ...(design.styleLock ? { styleLocked: true } : {}),
            ...(design.photos?.length && ((item.slideIndex ?? 0) === 0 || /attached photo|foto propia/i.test(item.prompt)) ? { contentImages: design.photos } : {}),
            quality: "high",
          });
          imageDataUrl = result.image;
          if (!coverReference && (item.slideIndex ?? 0) === 0) coverReference = imageDataUrl;
        } else {
          const lead = item.kind === "background"
            ? `Full-bleed background image for a social media slide. ${item.prompt}. Leave the ${item.negativeSpace ?? "top"} area of the frame calm, simple and empty so typography can sit there.`
            : item.kind === "illustration" ? `Editorial illustration. ${item.prompt}.`
            : cutout ? `Single isolated object, studio product shot. ${item.prompt}.` : `Photograph. ${item.prompt}.`;
          const result = await this.openai.generate({
            operation: "creative", prompt: lead, style: `${design.imageStyle} Visual concept: ${design.concept}`,
            palette: [colors.accent, colors.accent2, colors.background, colors.surface],
            aspectRatio: item.width / item.height, transparent: cutout, quality: "high",
          });
          imageDataUrl = result.image;
        }
        const raw = cutout ? await chromaKey(imageDataUrl) : await (await fetch(imageDataUrl)).blob();
        const blob = isFullSlide ? await fitSlide(raw) : raw;
        const path = this.workspace.local
          ? "local:" + await this.localVisuals.store(blob, `ia-${item.elementId}.png`)
          : (await this.assets.upload({ brandId: this.brandId, file: blob, name: `ia-${item.elementId}.png`, kind: "social-slide-art", tags: ["polyedro-img", "director", item.kind] })).storage_path as string;
        if (this.output() !== o) return;
        const slide = content.slides?.find(s => s.id === item.slideId);
        const scene = slide?.scene;
        const slot = scene?.elements.find(e => e.id === item.elementId);
        if (scene && slot) {
          const name = slot.name?.replace(/ · generando…$/, "") ?? (isFullSlide ? "Lámina IA" : "Imagen IA");
          const image: SocialCanvasElement = {
            id: slot.id, type: "image", role: "illustration", name, x: slot.x, y: slot.y, width: slot.width, height: slot.height,
            ...(slot.rotation ? { rotation: slot.rotation } : {}),
            ...(slot.opacity !== undefined && slot.opacity < 1 && !cutout ? { opacity: slot.opacity } : {}),
            ...(slot.blendMode ? { blendMode: slot.blendMode } : {}),
            ...(slot.clipSvg ? { clipSvg: slot.clipSvg } : {}),
            ...(slot.imageFilter ? { imageFilter: slot.imageFilter } : {}),
            ...(slot.duotoneColors ? { duotoneColors: slot.duotoneColors } : {}),
            ...(slot.dieCutBorder ? { dieCutBorder: slot.dieCutBorder } : {}),
            imageFit: cutout ? "contain" : "cover",
            ...(slot.shadow ? { shadow: slot.shadow } : slot.shadowPreset ? { shadowPreset: slot.shadowPreset } : cutout ? { shadowPreset: "studio-cutout" } : {}),
            ...(path.startsWith("local:") ? { localAssetId: path.slice(6) } : { assetPath: path }),
            generation: {
              mode: isFullSlide || !cutout ? "illustration" : "object",
              description: item.prompt,
              model: "openai",
              provider: "openai",
              width: slot.width,
              height: slot.height,
              createdAt: new Date().toISOString(),
              prompt: {
                technique: cutout ? "clay-sculpture" : "editorial-photography",
                palette: [colors.accent, colors.accent2, colors.background],
                scene: design.concept,
                objects: [],
                relation: "",
                composition: isFullSlide ? "4:5 full-bleed slide" : "centered",
                light: "studio",
                mood: design.imageStyle.slice(0, 120),
              },
            },
          };
          slide!.scene = { ...scene, elements: scene.elements.map(e => e.id === slot.id ? image : e) };
          // Lista nueva: así el editor redibuja la miniatura de esa lámina en la tira.
          o.content.slides = [...(o.content.slides ?? [])];
        }
        content.directorArt = (content.directorArt ?? []).filter(p => p.elementId !== item.elementId);
      } catch (error) {
        item.failed = error instanceof Error ? error.message : "No se pudo generar.";
      } finally {
        const left = (perSlide.get(item.slideId) ?? 1) - 1;
        perSlide.set(item.slideId, left);
        if (left <= 0) this.pendingSlides.update(ids => ids.filter(id => id !== item.slideId));
        done++;
        this.notice.set(done < total ? `${isFullAi ? "Láminas IA" : "Imágenes de la IA"}: ${done} de ${total} listas…` : "");
        this.changed(false);
      }
    };

    if (isFullAi) {
      // Genera la portada (lámina 0) primero para usarla como referencia visual en las siguientes.
      queue.sort((a, b) => (a.slideIndex ?? 99) - (b.slideIndex ?? 99));
      const coverItem = queue.shift();
      if (coverItem) await run(coverItem);
      const workers = Array.from({ length: Math.min(2, queue.length) }, async () => {
        for (let item = queue.shift(); item; item = queue.shift()) await run(item);
      });
      await Promise.all(workers);
    } else {
      // Tres a la vez: rápido sin chocar con los límites de OpenAI.
      const workers = Array.from({ length: Math.min(3, queue.length) }, async () => {
        for (let item = queue.shift(); item; item = queue.shift()) await run(item);
      });
      await Promise.all(workers);
    }

    this.coverArtBusy.set(false);
    this.pendingSlides.set([]);
    this.syncFailedArt(o);
    const failed = (content.directorArt ?? []).filter(p => p.failed);
    this.notice.set(
      failed.length
        ? ""
        : isFullAi
          ? "Listo: tus láminas IA están terminadas. Puedes añadir capas encima o regenerar cualquier lámina."
          : "Listo: cada imagen es una capa que puedes mover, cambiar o regenerar.",
    );
    if (this.output() === o) await this.save();
  }

  /** Imagen de portada: la ficha de arte que escribió la IA se dibuja con el proveedor configurado (OpenAI por defecto). */
  private async ensureCoverArt(o: EditorialOutput) {
    const art = o.content.carousel?.art;
    const cover = o.content.slides?.[0];
    if (!art || art.kind === "none" || art.plate || art.failed || !cover?.carousel || this.coverArtBusy()) return;
    this.coverArtBusy.set(true);
    this.notice.set("Generando la imagen de portada…");
    try {
      const local = this.workspace.local;
      const files = await generateCarouselArt(art, async input => {
        if (runtimeConfig.imageProvider === "openai") return (await this.openai.generate({ operation: "carousel-art", ...input, quality: "high" })).image;
        return local ? (await this.localVisuals.carouselArt(input)).image : (await this.generation.workbenchRequest<{ image: string }>("carousel-art", input)).image;
      });
      const store = async (blob: Blob, name: string) => local ? "local:" + await this.localVisuals.store(blob, name) : (await this.assets.upload({ brandId: this.brandId, file: blob, name, kind: "social-slide-art", tags: ["carousel-cover"] })).storage_path as string;
      if (files.plate) art.plate = await store(files.plate, "portada-fondo.png");
      if (files.cutout) art.cutout = await store(files.cutout, "portada-objeto.png");
      if (this.output() !== o) return;
      cover.carousel = { ...cover.carousel, art };
      cover.scene = mergeEdits(cover.scene, composeSocialSlide(cover, 0, o.content.slides!.length, this.design().direction, this.design().brand));
      this.changed(false);
      await this.save();
      this.notice.set("Portada lista: la imagen es una capa y el texto sigue siendo editable.");
    } catch (error) {
      art.failed = error instanceof Error ? error.message : "No se pudo generar la imagen.";
      this.notice.set(`No se pudo generar la imagen de portada (${art.failed}); la portada queda sin imagen.`);
    } finally {
      this.coverArtBusy.set(false);
    }
  }

  private refreshFolios() {
    const slides = this.visuals();
    slides.forEach((slide, index) => { if (slide.scene) slide.scene = refreshSceneFolio(slide.scene, index, slides.length); });
  }

  addSlide(scene?: SocialCanvasScene) {
    const o = this.output();
    if (!o) return;
    const slides = this.visuals();
    if (slides.length >= SLIDE_LIMIT) return;
    const heading = scene?.elements.find(e => e.type === "text" && e.role === "heading")?.text ?? "";
    const body = scene?.elements.find(e => e.type === "text" && e.role === "body")?.text ?? "";
    const slide: SocialSlide = { id: crypto.randomUUID(), heading, body, kicker: "", example: "", type: "explain" };
    o.content.slides = slides;
    slides.push(slide);
    o.content.format = "carousel";
    slide.scene = scene
      ? structuredClone(scene)
      : createSocialScene(slide, slides.length - 1, slides.length, this.palette(), this.design().direction, slides, this.design().brand);
    this.slideIndex.set(slides.length - 1);
    this.refreshFolios();
    this.changed();
  }

  removeSlide() {
    const slides = this.visuals();
    if (slides.length < 2) return;
    const index = this.slideIndex();
    slides.splice(index, 1);
    this.slideIndex.set(Math.min(index, slides.length - 1));
    this.output()!.content.format = slides.length === 1 ? "single" : "carousel";
    this.refreshFolios();
    this.changed();
  }

  moveSlide(delta: number) {
    const slides = this.visuals();
    const index = this.slideIndex();
    const next = index + delta;
    if (next < 0 || next >= slides.length) return;
    [slides[index], slides[next]] = [slides[next]!, slides[index]!];
    this.slideIndex.set(next);
    this.refreshFolios();
    this.changed();
  }

  reorderSlide(from: number, to: number) {
    const slides = this.visuals();
    if (from === to || from < 0 || to < 0 || from >= slides.length || to >= slides.length) return;
    const current = slides[this.slideIndex()];
    const [moved] = slides.splice(from, 1);
    if (!moved) return;
    slides.splice(to, 0, moved);
    const nextIndex = current ? slides.indexOf(current) : to;
    this.slideIndex.set(nextIndex >= 0 ? nextIndex : to);
    this.refreshFolios();
    this.changed();
  }

  duplicateSlide() {
    const slide = this.currentSlide();
    const slides = this.visuals();
    if (!slide || !slide.scene || slides.length >= SLIDE_LIMIT) return;
    const copy = structuredClone(slide);
    copy.id = crypto.randomUUID();
    copy.scene = cloneSceneWithNewIds(copy.scene!);
    slides.splice(this.slideIndex() + 1, 0, copy);
    this.slideIndex.update(i => i + 1);
    this.output()!.content.format = "carousel";
    this.refreshFolios();
    this.changed(false);
  }

  /** Borradores anteriores con imagen o diagrama incrustado: se pasan a capas del lienzo. */
  private async enableCanvas(slide: SocialSlide, index: number) {
    if (slide.scene) return;
    let scene = createSocialScene(slide, index, this.visuals().length, this.palette(), this.design().direction, this.visuals(), this.design().brand);
    let image = slide.image;
    let visualBounds = { x: 115, y: 720, width: 845, height: 420 };
    let name = `imagen-anterior-${index + 1}.png`;
    if (slide.diagramSvg) {
      image = await this.dataUrl(new Blob([slide.diagramSvg], { type: "image/svg+xml" }));
      visualBounds = { x: 80, y: 720, width: 920, height: 420 };
      name = `diagrama-anterior-${index + 1}.svg`;
    } else if (slide.diagram?.nodes.length) {
      await document.fonts.ready;
      const surface = document.createElement("canvas");
      surface.width = 1080; surface.height = 1350;
      const context = surface.getContext("2d");
      if (!context) throw new Error("No se pudo convertir el diagrama anterior.");
      drawDiagram(context, slide.diagram, 720, this.palette());
      image = surface.toDataURL("image/png");
      visualBounds = { x: 0, y: 0, width: 1080, height: 1350 };
      name = `diagrama-anterior-${index + 1}.png`;
    }
    if (image) {
      const assetPath = this.workspace.local ? undefined : await this.storeImage(image, name);
      const layer: SocialCanvasElement = { id: crypto.randomUUID(), type: "image", role: "illustration", ...visualBounds, ...(assetPath ? { assetPath } : { dataUrl: image }) };
      scene = { ...scene, elements: [...scene.elements.filter(l => l.type === "rect"), layer, ...scene.elements.filter(l => l.type !== "rect")] };
    }
    if (slide.logo) {
      const assetPath = this.workspace.local ? undefined : await this.storeImage(slide.logo, `logo-anterior-${index + 1}.png`);
      scene.elements.push({ id: crypto.randomUUID(), type: "image", role: "logo", x: 870, y: 75, width: 135, height: 135, imageFit: "contain", ...(assetPath ? { assetPath } : { dataUrl: slide.logo }) });
    }
    delete slide.image; delete slide.logo; delete slide.diagram; delete slide.diagramSvg; delete slide.diagramScene;
    slide.scene = scene;
  }

  private dataUrl(blob: Blob) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("No se pudo convertir la imagen anterior."));
      reader.readAsDataURL(blob);
    });
  }

  private async storeImage(source: string, name: string) {
    if (!source.startsWith("data:image/")) throw new Error("El generador no devolvió una imagen válida.");
    const blob = await (await fetch(source)).blob();
    if (blob.size > 8 * 1024 * 1024) throw new Error("La imagen supera 8 MB.");
    const asset = await this.assets.upload({ brandId: this.brandId, file: blob, name, kind: "social-slide-art", tags: [this.output()?.id ?? ""] });
    return asset.storage_path;
  }

  readonly resolveAsset = async (path: string) => {
    if (path.startsWith("local:")) return this.localVisuals.resolve(path.slice(6));
    if (!this.assetCache.has(path)) this.assetCache.set(path, (async () => {
      const { data, error } = await this.assets.signedUrl(path);
      if (error || !data?.signedUrl) throw error ?? new Error("No se pudo abrir la imagen privada.");
      const response = await fetch(data.signedUrl);
      if (!response.ok) throw new Error("No se pudo descargar la imagen privada.");
      return this.dataUrl(await response.blob());
    })().catch(error => { this.assetCache.delete(path); throw error; }));
    return this.assetCache.get(path)!;
  };

  onWorkbenchSlide(event: { slideId: string; action: "duplicate" | "remove" | "previous" | "next" }) {
    const index = this.visuals().findIndex(s => s.id === event.slideId);
    if (index < 0) return;
    this.slideIndex.set(index);
    if (event.action === "duplicate") this.duplicateSlide();
    else if (event.action === "remove") this.removeSlide();
    else this.moveSlide(event.action === "previous" ? -1 : 1);
  }

  onWorkbenchScene(event: { slideId: string; scene: SocialCanvasScene }) {
    const slide = this.visuals().find(s => s.id === event.slideId);
    if (!slide) return;
    slide.scene = event.scene;
    syncSlideFromScene(slide, event.scene);
    this.changed(false);
  }

  changed(syncScene = true) {
    if (!this.output()) return;
    this.commitSoon();
    this.dirty.set(true);
    this.notice.set("");
    if (this.previewTimer) clearTimeout(this.previewTimer);
    if (!syncScene) return;
    this.previewTimer = setTimeout(() => {
      const slide = this.currentSlide();
      if (slide?.carousel && slide.scene) {
        Object.assign(slide, withSlideText(slide, { heading: slide.heading, body: slide.body, kicker: slide.kicker }));
        slide.scene = mergeEdits(slide.scene, composeSocialSlide(slide, this.slideIndex(), this.visuals().length, this.design().direction, this.design().brand));
      } else if (slide?.scene) {
        slide.scene = syncSceneText(slide.scene, { heading: slide.heading, body: slide.body, kicker: slide.kicker, example: slide.example });
      }
    }, 250);
  }

  private commitSoon() {
    if (this.applyingHistory) return;
    if (this.historyTimer) clearTimeout(this.historyTimer);
    this.historyTimer = setTimeout(() => {
      this.historyTimer = undefined;
      const o = this.output();
      if (o) this.history.commit(structuredClone(o.content));
    }, 500);
  }
  canUndo() { return this.historyTimer !== undefined || this.history.canUndo(); }
  canRedo() { return this.historyTimer === undefined && this.history.canRedo(); }
  undo() { this.step(() => this.history.undo()); }
  redo() { this.step(() => this.history.redo()); }
  private step(move: () => EditorialOutputContent | null | undefined) {
    if (this.applyingHistory) return;
    const o = this.output();
    if (!o) return;
    if (this.historyTimer) { clearTimeout(this.historyTimer); this.historyTimer = undefined; this.history.commit(structuredClone(o.content)); }
    const state = move();
    if (!state) return;
    this.applyingHistory = true;
    o.content = structuredClone(state);
    this.slideIndex.update(i => Math.min(i, Math.max(0, this.visuals().length - 1)));
    this.dirty.set(true);
    this.notice.set("");
    this.applyingHistory = false;
  }

  async saveAsComposition() {
    const o = this.output();
    if (!o) return;
    const content = o.content as DirectedContent;
    const design = content.directorDesign;
    const coverScene = content.slides?.[0]?.scene;
    let thumbnailDataUrl: string | undefined;
    if (coverScene) {
      try {
        await ensureFonts(sceneFamilies([coverScene])).catch(() => undefined);
        const blob = await renderSocialScene(coverScene, this.resolveAsset, 0.45);
        thumbnailDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
      } catch {
        thumbnailDataUrl = design?.styleReferenceUrl;
      }
    }
    const name = (o.title || "Composición guardada").trim().slice(0, 60);
    const colors = design?.colors;
    await this.savedCompositions.save({
      brandId: this.brandId,
      name,
      format: (content.slides?.length ?? 1) > 1 ? "carousel" : "single",
      approach: design?.approach ?? "editorial",
      ...(design?.style ? { style: design.style as StudioStyleId } : {}),
      ...(colors ? { palette: { primary: colors.ink, secondary: colors.accent, tertiary: colors.accent2, background: colors.background } } : {}),
      ...(thumbnailDataUrl ? { thumbnailDataUrl } : {}),
      ...(design?.imageStyle ? { imageStyle: design.imageStyle } : {}),
      ...(design?.fonts ? { fonts: design.fonts } : {}),
    });
    this.notice.set(`Composición «${name}» guardada. Ya puedes reutilizarla desde el Estudio.`);
    setTimeout(() => {
      if (this.notice().includes(name)) this.notice.set("");
    }, 4500);
  }

  async save() {
    if (this.busy()) return;
    const o = this.output();
    if (!o) return;
    this.busy.set(true);
    this.error.set("");
    try {
      if (!o.title.trim()) throw new Error("Añade un título.");
      await this.workspace.saveOutput(o);
      this.dirty.set(false);
      this.notice.set("Cambios guardados.");
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      this.busy.set(false);
    }
  }

  private socialBlob(index: number, multiplier = 1) {
    const o = this.output()!;
    const scene = o.content.slides?.[index]?.scene;
    return scene ? renderSocialScene(scene, this.resolveAsset, multiplier) : exportSlide(o.content, index);
  }

  /** Exporta a 2× (2160×2700 en 4:5) para que la red social reciba la imagen nítida. */
  async exportImages() {
    const o = this.output();
    if (!o || this.exporting()) return;
    this.exporting.set(true);
    this.error.set("");
    const slug = (o.title || "polyedro").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "polyedro";
    try {
      const slides = o.content.slides ?? [];
      if (slides.length === 1) {
        downloadBlob(await this.socialBlob(0, 2), `${slug}.png`);
      } else {
        const { zipSync } = await import("fflate");
        const images: Record<string, Uint8Array> = {};
        for (let i = 0; i < slides.length; i++) images[`${slug}-${String(i + 1).padStart(2, "0")}.png`] = new Uint8Array(await (await this.socialBlob(i, 2)).arrayBuffer());
        downloadBlob(new Blob([zipSync(images) as Uint8Array<ArrayBuffer>], { type: "application/zip" }), `${slug}.zip`);
      }
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudieron exportar las imágenes.");
    } finally {
      this.exporting.set(false);
    }
  }

  caption() { const o = this.output(); return o ? [o.content.hook, o.content.caption, o.content.cta].filter(Boolean).join("\n\n") : ""; }
  setCaption(field: "hook" | "caption" | "cta", value: string) { const o = this.output(); if (!o) return; o.content[field] = value; this.changed(false); }
  openPublishDrawer() { const dialog = this.publishDialog?.nativeElement; if (dialog && !dialog.open) dialog.showModal(); }
  closePublishDrawer() { this.publishDialog?.nativeElement.close(); }
  async copyCaption() {
    try { await navigator.clipboard.writeText(this.caption()); this.notice.set("Texto copiado."); }
    catch { this.error.set("No se pudo copiar. Selecciona el texto y cópialo manualmente."); }
  }

  canDeactivate() { return this.workspace.accountEpoch !== this.accountEpochAtStart || !this.dirty() || window.confirm("Hay cambios sin guardar. ¿Quieres salir de esta pieza?"); }

  ngOnDestroy() {
    window.removeEventListener("keydown", this.onKeydown);
    if (this.previewTimer) clearTimeout(this.previewTimer);
    if (this.historyTimer) clearTimeout(this.historyTimer);
  }
}

/**
 * Encaja una lámina de IA en 4:5. Si ya viene en 4:5 se deja tal cual; si viene más alta (2:3),
 * en vez de cortar siempre por el centro se busca la franja con menos detalle (texto, bordes)
 * y se recorta por ahí, para no cortar un titular o una nota al pie.
 */
async function fitSlide(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  const { width: w, height: h } = bitmap;
  const target = Math.round(w * 1.25);
  if (h <= target + 4) { bitmap.close(); return blob; }
  const probe = document.createElement("canvas");
  const pw = 160, ph = Math.round(160 * h / w);
  probe.width = pw; probe.height = ph;
  const pctx = probe.getContext("2d", { willReadFrequently: true })!;
  pctx.drawImage(bitmap, 0, 0, pw, ph);
  const px = pctx.getImageData(0, 0, pw, ph).data;
  // Detalle de cada fila: diferencias de luminosidad entre píxeles vecinos.
  const rows = new Float64Array(ph);
  for (let y = 0; y < ph; y++) {
    let sum = 0;
    for (let x = 1; x < pw; x++) {
      const i = (y * pw + x) * 4, j = i - 4;
      sum += Math.abs((px[i]! * 3 + px[i + 1]! * 6 + px[i + 2]!) - (px[j]! * 3 + px[j + 1]! * 6 + px[j + 2]!));
    }
    rows[y] = sum;
  }
  const keep = Math.round(ph * target / h), cut = ph - keep;
  const prefix = new Float64Array(ph + 1);
  for (let y = 0; y < ph; y++) prefix[y + 1] = prefix[y]! + rows[y]!;
  // Se pierde lo que queda fuera de la ventana; a igualdad, se prefiere el centro.
  let best = Math.round(cut / 2), bestCost = Infinity;
  for (let top = 0; top <= cut; top++) {
    const lost = prefix[top]! + (prefix[ph]! - prefix[top + keep]!);
    const cost = lost + prefix[ph]! * 0.004 * Math.abs(top - cut / 2) / Math.max(1, cut);
    if (cost < bestCost) { bestCost = cost; best = top; }
  }
  const out = document.createElement("canvas");
  out.width = w; out.height = target;
  out.getContext("2d")!.drawImage(bitmap, 0, Math.round(best * h / ph), w, target, 0, 0, w, target);
  bitmap.close();
  return await new Promise<Blob>((resolve, reject) => out.toBlob(b => b ? resolve(b) : reject(new Error("No se pudo encajar la lámina.")), "image/webp", 0.9));
}
