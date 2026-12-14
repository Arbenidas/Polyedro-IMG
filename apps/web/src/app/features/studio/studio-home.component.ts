import { MAINTENANCE_MESSAGE } from "../../core/maintenance";
import { Component, computed, effect, OnDestroy, OnInit, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { IconComponent } from "../../shared/icon.component";
import { CollageBackdropComponent } from "../../shared/collage-backdrop.component";
import { FloatDirective, HeadlineDirective, MagnetDirective, PasteDirective } from "../../shared/motion";
import { OpenAiImagesService } from "./openai-images.service";
import { SavedCompositionsService, type SavedComposition } from "./saved-compositions.service";
import type { InspirationPick } from "./inspiration";
import { InspirationService } from "./inspiration.service";
import { AdminService, type CustomStyle } from "../admin/admin.service";
import { CAROUSEL_STYLES, StudioService, type IdeaFormat, type IdeaPlan, type StudioStyleId } from "./studio.service";
import type { DirectedPiece, DirectedSlide } from "./director-compose";
import { SPOT_LABEL, spotsFor, spotText, STYLE_TRAITS, type Spot, type SpotKind } from "./style-details";
import { average, brandContext, CONTENT_TYPES, contentTypeInfo, describe, kitIsEmpty, loadKit, measure, styleCover, productIdea, recommendStyles, shrink, type BrandKit, type ContentType, type ProductFields, type StyleSuggestion, type VisualTraits } from "./studio-profile";

type Usage = { images: number; ideas: number; limits: { images: number; ideas: number }; left?: { images: number; ideas: number } };
export type CreationApproach = "editorial" | "full-ai";
type RefImage = { id: string; url: string; traits: VisualTraits };

/** Mensajes mientras GPT investiga y escribe: el proceso real tarda 30–90 s. */
const STAGES = {
  research: ["Investigando en la web…", "Reuniendo datos y referencias visuales…", "Eligiendo el ángulo…"],
  direct: ["Definiendo el concepto visual…", "Eligiendo paleta y tipografías…", "Componiendo cada lámina…", "Dirigiendo las imágenes…"],
  compose: ["Armando las capas…"],
};
const MAX_REFS = 3;
const MAX_PHOTOS = 3;
/** Textos citados en un prompt de Arte IA: "…", “…” o «…». */
const QUOTED = /"([^"\n]{2,200})"|“([^”\n]{2,200})”|«([^»\n]{2,200})»/g;

@Component({
  selector: "poly-studio-home",
  standalone: true,
  imports: [FormsModule, RouterLink, AppHeaderComponent, IconComponent, PasteDirective, FloatDirective, MagnetDirective, CollageBackdropComponent, HeadlineDirective],
  templateUrl: "./studio-home.component.html",
  styleUrls: ["../workspace/workspace.css", "./studio-home.component.css"],
  host: { "(document:keydown.escape)": "onEscape()", "(document:keydown.arrowleft)": "onArrow(-1)", "(document:keydown.arrowright)": "onArrow(1)" },
})
export class StudioHomeComponent implements OnInit, OnDestroy {
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "local-brand";
  readonly error = signal("");
  readonly busy = signal(false);
  /** Propuesta lista para revisar (contenido y ángulo) antes de generar las imágenes. */
  readonly plan = signal<IdeaPlan | null>(null);
  readonly planBusy = signal("");
  readonly change = signal("");
  readonly stage = signal(STAGES.research[0]!);
  readonly usage = signal<Usage | null>(null);
  readonly types = CONTENT_TYPES;
  readonly compositions = signal<SavedComposition[]>([]);
  readonly activeComposition = signal<SavedComposition | null>(null);

  /* Inspiración Arte IA: muestras de la casa y las piezas Arte IA propias. */
  readonly inspiration = signal<InspirationPick | null>(null);
  /** Fotos propias que la IA debe poner en la lámina (retrato, producto…). */
  readonly photos = signal<{ id: string; url: string }[]>([]);

  /* Marca: se define en «Mi marca»; aquí solo se usa. */
  readonly kit = signal<BrandKit>(loadKit(this.brandId));
  readonly kitEmpty = computed(() => kitIsEmpty(this.kit()));
  private readonly brandTraits = signal<VisualTraits | null>(null);

  /* Paso 1 · qué publica: empieza en lo que más publica la marca. */
  readonly type = signal<ContentType>(this.kit().type);
  readonly typeInfo = computed(() => contentTypeInfo(this.type()));

  /* Paso 2 · idea y referencias de esta publicación (si no hay, se usan las de la marca). */
  idea = "";
  product: ProductFields = { name: "", price: "", details: "" };
  readonly refs = signal<RefImage[]>([]);
  readonly usingBrandRefs = computed(() => !this.refs().length && !!this.kit().refs?.length);
  readonly refsTraits = computed(() => { const list = this.refs(); return list.length ? average(list.map(r => r.traits)) : this.brandTraits(); });
  readonly refsSummary = computed(() => { const t = this.refsTraits(); return t ? describe(t) : ""; });
  readonly guideOpen = signal(false);
  /** Si está marcado, las referencias son el estilo y no se usa ningún estilo predeterminado. */
  readonly refsAsStyle = signal(false);
  readonly hasAnyRefs = computed(() => !!this.refs().length || !!this.kit().refs?.length);
  readonly customStyleOn = computed(() => this.refsAsStyle() && this.hasAnyRefs());
  readonly styleRefImage = computed(() => this.refs()[0]?.url ?? this.kit().refs?.[0] ?? null);
  readonly dragging = signal(false);

  /* Paso 3 · estilo: una carta a la vez, ordenadas de más a menos recomendada; galería en diálogo. */
  readonly suggestions = signal<StyleSuggestion[]>([]);
  readonly chosenStyle = signal<StudioStyleId | null>(null);
  readonly galleryOpen = signal(false);
  /** Hacia dónde se movió la última carta: decide de qué lado entra la siguiente. */
  readonly dir = signal<"next" | "prev">("next");
  readonly style = computed(() => this.chosenStyle() ?? this.suggestions()[0]?.id ?? null);
  readonly deckIndex = computed(() => Math.max(0, this.suggestions().findIndex(s => s.id === this.style())));
  readonly current = computed(() => this.suggestions()[this.deckIndex()] ?? null);
  readonly styleById = new Map<StudioStyleId, (typeof CAROUSEL_STYLES)[number]>(CAROUSEL_STYLES.map(s => [s.id, s]));
  private readonly customStyles = signal<CustomStyle[]>([]);

  /* Detalle de un estilo: imagen grande, puntos sobre cada elemento y descripción. */
  readonly detailId = signal<StudioStyleId | null>(null);
  readonly detailDir = signal<"next" | "prev">("next");
  readonly detailSpots = signal<Spot[]>([]);
  readonly activeSpot = signal<number | null>(null);
  readonly activeKind = computed(() => { const n = this.activeSpot(); return n === null ? null : this.detailSpots()[n]?.[0] ?? null; });
  readonly spotLabel = SPOT_LABEL;
  readonly spotText = spotText;
  readonly detail = computed(() => {
    const id = this.detailId(); if (!id) return null;
    const st = this.styleById.get(id), traits = STYLE_TRAITS[id]; if (!st || !traits) return null;
    const list = this.suggestions(), rank = Math.max(0, list.findIndex(s => s.id === id));
    const spots = this.detailSpots(), num = (k: SpotKind) => { const i = spots.findIndex(s => s[0] === k); return i < 0 ? 0 : i + 1; };
    const rows: { kind: SpotKind | "color" | "layout"; label: string; text: string; n: number }[] = [
      { kind: "type", label: "Tipografía", text: traits.type, n: num("type") },
      { kind: "visual", label: "Imagen", text: traits.visual, n: num("visual") },
      { kind: "accent", label: "Detalle del estilo", text: traits.accent, n: num("accent") },
      { kind: "close", label: this.type() === "product" ? "Precio y cierre" : "Cierre", text: traits.close, n: num("close") || num("price") },
      { kind: "color", label: "Color", text: traits.color, n: 0 },
      { kind: "layout", label: "Composición", text: traits.layout, n: 0 },
    ];
    return { id, label: st.label, detail: st.detail, traits, rank, reason: list[rank]?.reason ?? "", rows };
  });

  /* Ajustes con valores por defecto: casi nadie necesita tocarlos. */
  readonly format = signal<IdeaFormat>("carousel");
  readonly approach = signal<CreationApproach>("full-ai");

  private controller?: AbortController;
  private ticker?: ReturnType<typeof setInterval>;
  private destroyed = false;
  private recommendRun = 0;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly studio: StudioService,
    private readonly openai: OpenAiImagesService,
    private readonly savedCompositions: SavedCompositionsService,
    private readonly inspirations: InspirationService,
    private readonly admin: AdminService,
  ) {
    effect(() => { const type = this.type(), traits = this.refsTraits(), extra = this.customStyles(); void this.recommend(type, traits, extra); });
    const brandRefs = this.kit().refs ?? [];
    if (brandRefs.length) void Promise.all(brandRefs.map(measure)).then(t => this.brandTraits.set(average(t))).catch(() => undefined);
  }

  ngOnInit() {
    void this.openai.invoke<Usage>({ operation: "usage" }).then(usage => this.usage.set(usage)).catch(() => undefined);
    void this.savedCompositions.list(this.brandId).then(list => this.compositions.set(list)).catch(() => undefined);
    void this.admin.publishedCustomStyles().then(list => {
      for (const st of list) {
        this.styleById.set(st.id, { id: st.id, label: st.label, detail: st.detail, image: st.preview_url || "/styles/ref-editorial-paper.jpg", swatch: st.swatch });
      }
      this.customStyles.set(list);
    }).catch(() => undefined);
    // Llega desde la página Inspiración con ?inspiracion=<id>.
    const inspoId = this.route.snapshot.queryParamMap.get("inspiracion");
    if (inspoId) void this.inspirations.find(this.brandId, inspoId).then(pick => {
      if (pick) this.useInspiration(pick);
      void this.router.navigate([], { relativeTo: this.route, queryParams: { inspiracion: null }, queryParamsHandling: "merge", replaceUrl: true });
    }).catch(() => undefined);
  }

  ngOnDestroy() {
    this.destroyed = true;
    this.controller?.abort();
    clearInterval(this.ticker);
  }

  ideasLeft() { const u = this.usage(); return u ? u.left?.ideas ?? Math.max(0, u.limits.ideas - u.ideas) : null; }
  imagesLeft() { const u = this.usage(); return u ? u.left?.images ?? Math.max(0, u.limits.images - u.images) : null; }
  /** Imágenes que puede llegar a pedir esta publicación (carrusel: hasta 6). */
  /** Sin imágenes disponibles el estudio se muestra en mantenimiento. */
  maintenance() { return this.imagesLeft() === 0; }
  imagesNeeded() { return this.format() === "carousel" ? 6 : 1; }
  private refreshUsage() { void this.openai.invoke<Usage>({ operation: "usage" }).then(usage => this.usage.set(usage)).catch(() => undefined); }

  /* ── Paso 1 ── */
  chooseType(type: ContentType) {
    this.type.set(type);
    this.chosenStyle.set(null);
    this.activeComposition.set(null);
  }

  /* ── Paso 2 ── */
  ideaText(): string {
    return this.type() === "product" ? productIdea(this.product) : this.idea.trim();
  }

  canGenerate(): boolean {
    return this.type() === "product" ? this.product.name.trim().length >= 2 : this.idea.trim().length >= 4;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragging.set(false);
    void this.addRefs(Array.from(event.dataTransfer?.files ?? []));
  }

  onPickRefs(input: HTMLInputElement) {
    void this.addRefs(Array.from(input.files ?? []));
    input.value = "";
  }

  async addRefs(files: File[]) {
    const room = MAX_REFS - this.refs().length;
    const images = files.filter(f => f.type.startsWith("image/")).slice(0, Math.max(0, room));
    if (!images.length) {
      if (files.length && room <= 0) this.error.set(`Máximo ${MAX_REFS} referencias: quita una para añadir otra.`);
      return;
    }
    this.error.set("");
    for (const file of images) {
      try {
        const url = await shrink(file, 1024, "image/jpeg");
        const traits = await measure(url);
        this.refs.update(list => [...list, { id: crypto.randomUUID(), url, traits }]);
      } catch {
        this.error.set("No se pudo leer una de las imágenes. Prueba con JPG o PNG.");
      }
    }
    this.chosenStyle.set(null);
  }


  removeRef(id: string) {
    this.refs.update(list => list.filter(r => r.id !== id));
    this.chosenStyle.set(null);
  }

  /* ── Inspiración ── */
  /** Abre la página Inspiración (con esa lámina en grande si se pasa una). */
  openInspiration(pick?: InspirationPick) {
    void this.router.navigate(["/brands", this.brandId, "inspiracion"], pick ? { queryParams: { ver: pick.id } } : {});
  }
  /** Usa la inspiración: Arte IA, una imagen, y la persona escribe su propio texto. */
  useInspiration(pick: InspirationPick) {
    this.inspiration.set(pick);
    this.activeComposition.set(null);
    this.refsAsStyle.set(false);
    this.approach.set("full-ai");
    this.format.set((pick.slides?.length ?? 1) > 1 ? "carousel" : "single");
    this.error.set("");
    document.getElementById("idea")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => (document.getElementById("idea-text") as HTMLTextAreaElement | null)?.focus({ preventScroll: true }), 450);
  }
  clearInspiration() { this.inspiration.set(null); }

  onPickPhotos(input: HTMLInputElement) {
    void this.addPhotos(Array.from(input.files ?? []));
    input.value = "";
  }
  async addPhotos(files: File[]) {
    const room = MAX_PHOTOS - this.photos().length;
    const images = files.filter(f => f.type.startsWith("image/")).slice(0, Math.max(0, room));
    if (!images.length) {
      if (files.length && room <= 0) this.error.set(`Máximo ${MAX_PHOTOS} fotos: quita una para añadir otra.`);
      return;
    }
    this.error.set("");
    for (const file of images) {
      // Reducida a ≤1024 px: suficiente para la IA y no pesa en la pieza guardada.
      try { const url = await shrink(file, 1024, "image/jpeg"); this.photos.update(list => [...list, { id: crypto.randomUUID(), url }]); }
      catch { this.error.set("No se pudo leer una de las fotos. Prueba con JPG o PNG."); }
    }
  }
  removePhoto(id: string) { this.photos.update(list => list.filter(p => p.id !== id)); }

  /* ── Paso 3 ── */
  private async recommend(type: ContentType, traits: VisualTraits | null, extra: CustomStyle[] = this.customStyles()) {
    const run = ++this.recommendRun;
    const list = await recommendStyles(type, traits, extra.map(s => ({ id: s.id, detail: s.detail, image: s.preview_url || "/styles/ref-editorial-paper.jpg", profiles: s.profiles })));
    if (run === this.recommendRun && !this.destroyed) this.suggestions.set(list);
  }

  chooseStyle(id: StudioStyleId) {
    this.chosenStyle.set(id);
    this.activeComposition.set(null);
    this.inspiration.set(null);
  }

  /** Pasa a la carta anterior o siguiente (da la vuelta al llegar al final). */
  step(delta: number) {
    const list = this.suggestions(); if (!list.length) return;
    this.dir.set(delta > 0 ? "next" : "prev");
    this.chooseStyle(list[(this.deckIndex() + delta + list.length) % list.length]!.id);
  }

  openDetail(id: StudioStyleId) { this.detailDir.set("next"); this.activeSpot.set(null); this.detailId.set(id); }
  closeDetail() { this.detailId.set(null); }
  onDetailLoad(event: Event) { this.detailSpots.set(spotsFor((event.target as HTMLImageElement).currentSrc)); }
  detailStep(delta: number) {
    const list = this.suggestions(), id = this.detailId(); if (!list.length || !id) return;
    const i = list.findIndex(s => s.id === id);
    this.detailDir.set(delta > 0 ? "next" : "prev");
    this.activeSpot.set(null);
    this.detailId.set(list[(i + delta + list.length) % list.length]!.id);
  }
  /** Resalta en la imagen el punto que corresponde a la fila de la descripción. */
  hoverKind(kind: string) {
    const spots = this.detailSpots(), i = spots.findIndex(s => s[0] === kind || (kind === "close" && s[0] === "price"));
    this.activeSpot.set(i < 0 ? null : i);
  }
  useDetail() {
    const id = this.detailId(); if (!id) return;
    this.dir.set("next");
    this.chooseStyle(id);
    this.detailId.set(null);
    this.galleryOpen.set(false);
  }
  onEscape() { if (this.detailId()) this.closeDetail(); else this.galleryOpen.set(false); }
  onArrow(delta: number) { if (this.detailId()) this.detailStep(delta); }

  applyComposition(comp: SavedComposition) {
    this.inspiration.set(null);
    this.activeComposition.set(comp);
    this.format.set(comp.format);
    this.approach.set(comp.approach);
    if (comp.style) this.chosenStyle.set(comp.style);
    this.galleryOpen.set(false);
  }

  async deleteComposition(id: string, event: Event) {
    event.stopPropagation();
    await this.savedCompositions.remove(id);
    this.compositions.update(list => list.filter(c => c.id !== id));
    if (this.activeComposition()?.id === id) this.activeComposition.set(null);
  }

  cover(id: StudioStyleId): string {
    const custom = this.customStyles().find(s => s.id === id);
    return custom ? (custom.preview_url || "/styles/ref-editorial-paper.jpg") : styleCover(id, this.type());
  }

  /** Si aún no existe la portada de ese tipo, enseña la imagen original del estilo. */
  coverFallback(event: Event, id: StudioStyleId) { const img = event.target as HTMLImageElement, src = this.styleById.get(id)?.image; if (src && !img.src.endsWith(src)) img.src = src; }

  styleLabel(): string {
    if (this.customStyleOn()) return "Tu estilo propio";
    const inspo = this.inspiration();
    if (inspo) return `Inspiración · ${inspo.title}`;
    const comp = this.activeComposition();
    if (comp) return comp.name;
    const id = this.style();
    return id ? this.styleById.get(id)?.label ?? "" : "";
  }

  async generate() {
    const idea = this.ideaText();
    if (this.busy() || !this.canGenerate()) return;
    // Sin imágenes no hay pieza: avisar antes de gastar en investigar y dirigir.
    const left = this.imagesLeft();
    if (left !== null && left < this.imagesNeeded()) {
      this.error.set(left === 0 ? MAINTENANCE_MESSAGE : "El servicio de imágenes está en mantenimiento parcial: ahora solo puedes crear una imagen suelta. Cambia a «Imagen» o vuelve en unas horas.");
      return;
    }
    this.busy.set(true);
    this.error.set("");
    let phase: keyof typeof STAGES = "research", step = 0;
    this.stage.set(STAGES.research[0]!);
    this.ticker = setInterval(() => { const list = STAGES[phase]; this.stage.set(list[Math.min(++step, list.length - 1)]!); }, 9_000);
    this.controller = new AbortController();
    try {
      const custom = this.customStyleOn(), inspo = custom ? null : this.inspiration(), comp = custom || inspo ? null : this.activeComposition(), kit = this.kit(), style = custom || inspo ? null : this.style();
      // Con «usar como estilo» la imagen de referencia es la de la persona; si no, la de la inspiración, el estilo o la composición elegidos.
      const customStyle = style ? this.customStyles().find(s => s.id === style) : undefined;
      const reference = custom ? this.styleRefImage() : inspo ? await this.inspirations.fullImage(inspo) : comp?.thumbnailDataUrl ?? customStyle?.preview_url ?? undefined;
      const photos = this.approach() === "full-ai" ? this.photos().map(p => p.url) : [];
      const plan = await this.studio.planFromIdea({
        idea,
        format: this.format(),
        approach: this.approach(),
        guidance: `${this.typeInfo().guidance} ${brandContext(kit, this.type())}`,
        ...(style ? { style } : {}),
        ...(custom ? { customStyle: this.refsSummary() || "el de sus imágenes de referencia" } : {}),
        ...(kit.useColors ? { palette: kit.palette } : {}),
        ...(kit.logo ? { logo: kit.logo } : {}),
        ...(reference ? { referenceImageUrl: reference } : {}),
        ...(custom && this.refsSummary() ? { instruction: `Estilo propio de la persona (de sus referencias): ${this.refsSummary()}. Cópialo con contenido nuevo y mantén las reglas de calidad.` } : {}),
        ...(comp?.imageStyle ? { instruction: `Mantén fielmente la composición visual, ritmo y estética de la pieza guardada «${comp.name}»: ${comp.imageStyle}` } : {}),
        ...(inspo ? { instruction: `Usa como inspiración la lámina «${inspo.title}» (${inspo.style}): copia su técnica, color, tipografía y composición con el contenido nuevo de la persona, sin repetir su texto ni su tema. Estética: ${inspo.imageStyle}`.slice(0, 900) } : {}),
        ...(photos.length ? { photos } : {}),
        ...(inspo ? { styleLock: { style: inspo.imageStyle, ...(inspo.palette ? { palette: inspo.palette } : {}) } } : {}),
      }, this.controller.signal, next => { phase = next; step = 0; this.stage.set(STAGES[next][0]!); });
      // Antes de gastar en imágenes, la persona revisa el contenido y el ángulo.
      this.change.set("");
      this.plan.set(plan);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) this.error.set(e instanceof Error ? e.message : "No se pudo crear la pieza.");
    } finally {
      clearInterval(this.ticker);
      this.busy.set(false);
      this.controller = undefined;
    }
  }

  cancel() { this.controller?.abort(); }

  /* ---------- Revisión del plan ---------- */

  intentLabel(intent: string, index: number, total: number) {
    if (index === 0) return "Portada";
    if (index === total - 1 && total > 2) return "Cierre";
    return ({ comparison: "Comparativa", steps: "Pasos", stat: "Dato", summary: "Resumen", breakdown: "Desarrollo", explain: "Desarrollo", myth: "Mito" } as Record<string, string>)[intent] ?? "Desarrollo";
  }

  /** Textos de cada lámina: en Arte IA van entre comillas dentro del prompt; por capas, en sus capas. */
  planTexts(slide: DirectedSlide): string[] {
    if (slide.background.type === "full-ai") return [...slide.background.prompt.matchAll(QUOTED)].map(m => m[1] ?? m[2] ?? m[3] ?? "");
    return slide.layers.flatMap(l => "text" in l && l.text ? [l.text] : []);
  }

  /**
   * Lo que se enseña en cada lámina: sin el folio de serie («01 / GIT»), que la persona
   * no necesita revisar. El primer texto es el titular; el resto, líneas de apoyo.
   */
  planLines(slide: DirectedSlide): { text: string; index: number }[] {
    return this.planTexts(slide).map((text, index) => ({ text, index })).filter(l => !/^\s*\d{1,2}\s*\/\s*\S/.test(l.text));
  }

  /** Si hay que pedir un cambio: el campo aparece solo cuando se pulsa «Cambiar algo». */
  readonly changeOpen = signal(false);

  editText(slideIndex: number, textIndex: number, value: string) {
    this.updatePiece(piece => {
      const slide = structuredClone(piece.slides[slideIndex]!);
      if (slide.background.type === "full-ai") {
        let n = -1;
        slide.background.prompt = slide.background.prompt.replace(QUOTED, (all, a, b, c) => ++n !== textIndex ? all : all.replace(a ?? b ?? c, value.replace(/["“”«»]/g, "'")));
      } else {
        const layers = slide.layers.filter(l => "text" in l && l.text);
        const layer = layers[textIndex];
        if (layer && "text" in layer) layer.text = value;
      }
      piece.slides[slideIndex] = slide;
      if (slideIndex === 0 && textIndex === 0) piece.title = value.slice(0, 120) || piece.title;
    });
  }

  removeSlide(index: number) {
    this.updatePiece(piece => { if (piece.slides.length > 1) piece.slides.splice(index, 1); });
  }

  private updatePiece(fn: (piece: DirectedPiece) => void) {
    const plan = this.plan(); if (!plan) return;
    const piece = { ...plan.piece, slides: [...plan.piece.slides] };
    fn(piece);
    this.plan.set({ ...plan, piece });
  }

  async askChange() {
    const plan = this.plan(), change = this.change().trim();
    if (!plan || !change || this.planBusy()) return;
    this.planBusy.set("Rehaciendo la propuesta…");
    this.error.set("");
    this.controller = new AbortController();
    try { this.plan.set(await this.studio.replan(plan, change, this.controller.signal)); this.change.set(""); }
    catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) this.error.set(e instanceof Error ? e.message : "No se pudo rehacer."); }
    finally { this.planBusy.set(""); this.controller = undefined; }
  }

  async approvePlan() {
    const plan = this.plan();
    if (!plan || this.planBusy()) return;
    this.planBusy.set(plan.request.approach === "full-ai" ? "Preparando las láminas…" : "Armando las capas…");
    try {
      const output = await this.studio.buildFromPlan(this.brandId, plan);
      this.plan.set(null);
      this.refreshUsage();
      await this.router.navigate(["/brands", this.brandId, "outputs", output.id]);
    } catch (e) { this.error.set(e instanceof Error ? e.message : "No se pudo crear la pieza."); }
    finally { this.planBusy.set(""); }
  }

  closePlan() { if (!this.planBusy()) this.plan.set(null); else this.controller?.abort(); }
}
