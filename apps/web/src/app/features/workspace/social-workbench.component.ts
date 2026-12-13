import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, Output, QueryList, SimpleChanges, ViewChild, ViewChildren, signal, computed, effect, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import type { Dossier, LocalTechnique, LocalVisualPrompt, ResearchSource, SocialArtDirection, SocialBlendMode, SocialCanvasElement, SocialCanvasScene, SocialDesign, SocialImageFilter, SocialSlide } from '@polyedro/contracts';
import { SocialCanvasComponent } from './social-canvas.component';
import { FILTER_INKS, isLocked, renderSocialScene, type AssetResolver } from './social-canvas';
import { LIBRARY, TEXT_COMBOS, type LibraryItem } from './element-library';
import { CutoutEditorComponent, type CutoutEditorSource, type CutoutSaveEvent } from '../editor/cutout-editor.component';
import { WorkbenchVisualsService, assetReference } from './workbench-visuals.service';
import { ART_DIRECTIONS } from './social-layout';
import { recomposeSlide } from './social-recompose';
import { withSlideText } from '../carousel/carousel-bridge';
import { socialPalette } from './output-export';
import { bringLayerToFront, insertLayerBeforeText, moveLayerBefore, recolorScene, remapSceneFonts, reorderLayer, sendLayerBehindText } from './social-scene.mutations';
import { auditCarousel, type CarouselIssue } from './carousel-audit';
import { IconComponent, type IconName } from '../../shared/icon.component';
import { BLEND_CHOICES, ChoiceMenuComponent, IMAGE_FILTER_CHOICES } from './choice-menu.component';
import { ensureFonts, sceneFamilies } from '../studio/director-compose';
import { TemplateThumbCache, searchCollageTemplates, type CollageTemplate, type CollageTemplateCategory } from './collage-templates';
import { SLIDE_RECIPES, buildRecipeScene, type SlideRecipeCategory, type SlideRecipeId } from './slide-recipes';
import { PublicAssetsService, type PublicAssetItem, type PublicAssetKind } from '../studio/public-assets.service';

export type WorkbenchPanel = 'templates' | 'design' | 'text' | 'shapes' | 'image' | 'background' | 'layers' | 'slide' | 'element';

export const WORKBENCH_FONTS = [
  { id: 'Inter', label: 'Inter' },
  { id: 'Inter Tight', label: 'Inter Tight' },
  { id: 'Instrument Serif', label: 'Instrument Serif' },
  { id: 'DM Serif Display', label: 'DM Serif Display' },
  { id: 'Space Grotesk Variable', label: 'Space Grotesk' },
  { id: 'Anton', label: 'Anton' },
  { id: 'Merriweather', label: 'Merriweather' },
  { id: 'Share Tech Mono', label: 'Share Tech Mono' },
  { id: 'Caveat', label: 'Caveat' },
  { id: 'Special Elite', label: 'Special Elite (máquina)' },
  { id: 'Fredoka', label: 'Fredoka (redonda)' },
  { id: 'Great Vibes', label: 'Great Vibes (cursiva)' },
  { id: 'Playfair Display', label: 'Playfair Display' },
  { id: 'Bodoni Moda', label: 'Bodoni Moda' },
  { id: 'Archivo Black', label: 'Archivo Black' },
  { id: 'Bebas Neue', label: 'Bebas Neue' },
  { id: 'Permanent Marker', label: 'Permanent Marker (rotulador)' },
  { id: 'Gochi Hand', label: 'Gochi Hand (a mano)' },
  { id: 'Unbounded', label: 'Unbounded' },
  { id: 'Syne', label: 'Syne' },
];

export const IMAGE_STYLE_CARDS: Array<{ id: LocalTechnique; label: string; tag: string; swatch: string; icon: IconName; mode: 'object' | 'illustration' }> = [
  { id: 'editorial-photography', label: 'Foto estudio', tag: 'Luz natural', swatch: 'linear-gradient(135deg,#e7e1d5,#8c7a6b)', icon: 'camera', mode: 'illustration' },
  { id: 'paper-collage', label: 'Recorte collage', tag: 'Sticker PNG', swatch: 'linear-gradient(135deg,#2a2724,#e85527)', icon: 'scissors', mode: 'object' },
  { id: 'clay-sculpture', label: '3D Arcilla', tag: 'Mate táctil', swatch: 'linear-gradient(135deg,#f3a683,#e05a2b)', icon: 'shapes', mode: 'object' },
  { id: 'risograph', label: 'Risografía', tag: '2 tintas grano', swatch: 'linear-gradient(135deg,#2563eb,#e84a27)', icon: 'sparkles', mode: 'object' },
  { id: 'photographic-duotone', label: 'B&N / Duotono', tag: 'Trama impresa', swatch: 'linear-gradient(135deg,#18181b,#f59e0b)', icon: 'image', mode: 'illustration' },
  { id: 'ink-drawing', label: 'Trazo a mano', tag: 'Tinta y crayón', swatch: 'linear-gradient(135deg,#f5f2eb,#1d4ed8)', icon: 'pen', mode: 'object' },
];

export type AmbientPreset = {
  id: string;
  label: string;
  detail: string;
  background: string;
  ink: string;
  muted: string;
  accent: string;
  panel: string;
};

export const AMBIENT_PRESETS: AmbientPreset[] = [
  { id: 'paper-cream', label: 'Papel Crema', detail: 'Editorial cálido', background: '#F5F2EB', ink: '#161514', muted: '#6B665E', accent: '#E85527', panel: '#FFFFFF' },
  { id: 'ink-dark', label: 'Tinta Oscura', detail: 'Alto contraste', background: '#141413', ink: '#F5F2EB', muted: '#A8A29E', accent: '#FF5C28', panel: '#22211E' },
  { id: 'swiss-red', label: 'Suizo Rojo', detail: 'Blanco y bermellón', background: '#F7F5F0', ink: '#141413', muted: '#57534E', accent: '#E63B1F', panel: '#FFFFFF' },
  { id: 'cutting-mat', label: 'Tapete Verde', detail: 'Collage de estudio', background: '#3F6A3C', ink: '#F5F2EB', muted: '#D1E4CF', accent: '#F2DF3A', panel: '#6B442A' },
  { id: 'cobalt-zine', label: 'Cobalto Zine', detail: 'Azul y crema', background: '#111827', ink: '#F5F0E4', muted: '#94A3B8', accent: '#2563EB', panel: '#1E293B' },
  { id: 'sand-teal', label: 'Arena & Teal', detail: 'Minimalista suave', background: '#EFECE4', ink: '#1C1917', muted: '#78716C', accent: '#0F766E', panel: '#FFFFFF' },
];

export const FONT_PAIRS = [
  { id: 'Space Grotesk Variable', label: 'Editorial Grotesca', sample: 'Space Grotesk' },
  { id: 'Instrument Serif', label: 'Revista Serif', sample: 'Instrument Serif' },
  { id: 'Anton', label: 'Póster Condensado', sample: 'Anton Display' },
  { id: 'Share Tech Mono', label: 'Técnica Mono', sample: 'Share Tech Mono' },
] as const;

const GRAIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0"/></filter><rect width="1080" height="1350" filter="url(#n)"/></svg>`;

type SurfaceKind = 'none' | 'paper-cream-grain' | 'cutting-mat-green';
type FinishKind = 'none' | 'film-grain' | 'folded-poster';

@Component({
  selector: 'poly-social-workbench',
  standalone: true,
  providers: [WorkbenchVisualsService],
  imports: [FormsModule, RouterLink, SocialCanvasComponent, CutoutEditorComponent, IconComponent, ChoiceMenuComponent],
  templateUrl: './social-workbench.component.html',
  styleUrl: './social-workbench.component.css',
})
export class SocialWorkbenchComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) slides!: SocialSlide[];
  @Input({ required: true }) design!: SocialDesign;
  @Input({ required: true }) resolveAsset!: AssetResolver;
  @Input() localMode = false;
  @Input() brandId = '';
  @Input() pieceTitle = '';
  @Input() topicLink: string | unknown[] | null = null;
  @Input() sources: ResearchSource[] = [];
  @Input() dossier: Dossier | null = null;
  @Input() dirty = false;
  @Input() saving = false;
  @Input() exporting = false;
  @Input() canUndo = false;
  @Input() canRedo = false;
  @Input() externalNotice = '';
  /** Láminas que la IA está creando: se muestran con una carga encima. */
  @Input() generatingSlides: string[] = [];
  /**
   * Pieza hecha con Arte IA: cada lámina es una imagen completa, así que no hay estilo,
   * paleta ni receta que cambiar. Solo se dejan los retoques: texto, imágenes y elementos encima.
   */
  @Input() fullAi = false;
  railTools() { return this.fullAi ? this.tools.filter(t => t.id !== 'background' && t.id !== 'templates') : this.tools; }
  isGenerating(id: string | undefined) { return !!id && this.generatingSlides.includes(id); }
  generatingIndex(id: string | undefined) { return this.generatingSlides.indexOf(id ?? ''); }
  @Input() externalError = '';
  @Output() titleChanged = new EventEmitter<string>();
  @Output() slideAction = new EventEmitter<{ slideId: string; action: 'duplicate' | 'remove' | 'previous' | 'next' }>();
  @Output() slideReorder = new EventEmitter<{ from: number; to: number }>();
  @Output() sceneChanged = new EventEmitter<{ slideId: string; scene: SocialCanvasScene }>();
  @Output() designChanged = new EventEmitter<Partial<SocialDesign>>();
  @Output() save = new EventEmitter<void>();
  @Output() saveComposition = new EventEmitter<void>();
  @Output() export = new EventEmitter<void>();
  @Output() publish = new EventEmitter<void>();
  @Output() undo = new EventEmitter<void>();
  @Output() redo = new EventEmitter<void>();
  @Output() addSlide = new EventEmitter<SocialCanvasScene | undefined>();
  @ViewChild('desk', { static: true }) desk!: ElementRef<HTMLElement>;
  @ViewChildren(SocialCanvasComponent) canvases!: QueryList<SocialCanvasComponent>;

  readonly checking = signal(false);
  readonly availability = signal<{ ready: boolean; busy: boolean; runtime?: boolean; qwen?: boolean; weights?: boolean; metal?: boolean; reason?: string } | null>(null);
  readonly zoom = signal(0.45);
  readonly filterChoices = IMAGE_FILTER_CHOICES;
  readonly blendChoices = BLEND_CHOICES;
  readonly activeSlide = signal('');
  readonly viewAll = signal(false);
  readonly elementId = signal<string | null>(null);
  readonly panel = signal<WorkbenchPanel | null>('image');
  readonly hint = signal(localStorage.getItem('polyedro-workbench-edited') !== '1');
  readonly busy = signal(false);
  readonly stage = signal('');
  readonly progress = signal({ done: 0, total: 0 });
  readonly error = signal('');
  readonly notice = signal('');
  readonly review = signal<CutoutEditorSource | null>(null);
  readonly menuOpen = signal(false);
  readonly menuView = signal<'main' | 'audit' | 'sources'>('main');
  readonly showAllLayers = signal(false);
  readonly layerDragId = signal<string | null>(null);
  readonly layerOverId = signal<string | null>(null);

  readonly directions = ART_DIRECTIONS;
  readonly imageStyleCards = IMAGE_STYLE_CARDS;
  readonly ambientPresets = AMBIENT_PRESETS;
  readonly fontPairs = FONT_PAIRS;
  readonly recipes = SLIDE_RECIPES;
  readonly activeAmbientId = signal<string>('');
  readonly activeFontId = signal<string>('');
  readonly showroomOpen = signal(false);
  readonly showroomStyleId = signal<string>('paper-cream');
  readonly showroomCategory = signal<SlideRecipeCategory | 'all'>('all');
  readonly showroomThumbs = signal<Record<string, string>>({});

  /* ---------- Plantillas: todas las composiciones × ambientes, con buscador y vista previa real ---------- */
  readonly templateQuery = signal('');
  readonly templateCategory = signal<SlideRecipeCategory | CollageTemplateCategory | 'all'>('all');
  readonly templateLimit = signal(16);
  readonly collageLimit = signal(8);
  readonly templateCategories: Array<{ id: SlideRecipeCategory | CollageTemplateCategory | 'all'; label: string }> = [
    { id: 'all', label: 'Todas' },
    { id: 'redes', label: 'Redes' }, { id: 'personal', label: 'Marca personal' }, { id: 'explica', label: 'Explicar' }, { id: 'diagrama', label: 'Diagramas' },
    { id: 'producto', label: 'Productos' }, { id: 'tecnologia', label: 'Tecnología' }, { id: 'imprenta', label: 'Imprenta' },
    { id: 'portada', label: 'Portada' }, { id: 'contenido', label: 'Contenido' },
    { id: 'datos', label: 'Datos' }, { id: 'visual', label: 'Visual' }, { id: 'cierre', label: 'Cierre' },
  ];
  private templateRun = 0;
  templateEntries() {
    const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const words = norm(this.templateQuery()).split(/\s+/).filter(Boolean);
    const cat = this.templateCategory();
    const R = this.recipes.length, A = this.ambientPresets.length;
    const list: Array<{ key: string; recipe: (typeof SLIDE_RECIPES)[number]; ambient: AmbientPreset; order: number }> = [];
    this.recipes.forEach((recipe, r) => {
      if (cat !== 'all' && recipe.category !== cat as string) return;
      this.ambientPresets.forEach((ambient, a) => {
        const hay = norm([recipe.label, recipe.detail, recipe.tag, recipe.category, ambient.label, ambient.detail].join(' '));
        if (words.some(w => !hay.includes(w))) return;
        // Orden en diagonal: cada fila mezcla composiciones y ambientes distintos.
        list.push({ key: `${ambient.id}:${recipe.id}`, recipe, ambient, order: ((r + a) % A) * R + r });
      });
    });
    return list.sort((x, y) => x.order - y.order);
  }
  shownTemplates() { return this.templateEntries().slice(0, this.templateLimit()); }
  /** Plantillas por capas (collage): diseños completos con su propia paleta y tipografía. */
  collageEntries(): CollageTemplate[] {
    const cat = this.templateCategory();
    const collageCats: string[] = ['redes', 'personal', 'explica', 'diagrama', 'producto', 'tecnologia', 'imprenta'];
    if (cat !== 'all' && !collageCats.includes(cat)) return [];
    return searchCollageTemplates(this.templateQuery(), cat as CollageTemplateCategory | 'all');
  }
  shownCollage() { return this.collageEntries().slice(0, this.collageLimit()); }
  moreCollage() { this.collageLimit.update(n => n + 8); this.scheduleTemplateThumbs(); }
  collageThumb(t: CollageTemplate) { return this.showroomThumbs()['collage:' + t.id]; }
  private async collageScene(t: CollageTemplate) {
    const scene = t.build();
    await ensureFonts(sceneFamilies([scene])).catch(() => undefined);
    return scene;
  }
  async useCollage(t: CollageTemplate) {
    const slide = this.slide() ?? this.slides[0];
    if (!slide) return;
    this.emit(slide, await this.collageScene(t));
    this.notice.set(`Plantilla «${t.name}» aplicada a esta lámina.`);
  }
  async addCollageSlide(t: CollageTemplate) {
    this.addSlide.emit(await this.collageScene(t));
    this.scheduleThumbs();
    this.notice.set(`Nueva lámina con la plantilla «${t.name}».`);
  }
  setTemplateQuery(value: string) { this.templateQuery.set(value); this.templateLimit.set(16); this.collageLimit.set(8); this.scheduleTemplateThumbs(); }
  setTemplateCategory(value: SlideRecipeCategory | CollageTemplateCategory | 'all') { this.templateCategory.set(value); this.templateLimit.set(16); this.collageLimit.set(value === 'all' ? 8 : 24); this.scheduleTemplateThumbs(); }
  moreTemplates() { this.templateLimit.update(n => n + 16); this.scheduleTemplateThumbs(); }
  private templateTimer?: ReturnType<typeof setTimeout>;
  scheduleTemplateThumbs() { clearTimeout(this.templateTimer); this.templateTimer = setTimeout(() => void this.renderTemplateThumbs(), 120); }
  private async renderTemplateThumbs() {
    const run = ++this.templateRun;
    const existing = { ...this.showroomThumbs() };
    for (const t of this.shownCollage()) {
      const key = 'collage:' + t.id;
      if (existing[key]) continue;
      const cached = this.thumbCache.small.get(t.id);
      if (cached) { existing[key] = cached; this.showroomThumbs.set({ ...existing }); continue; }
      if (run !== this.templateRun || this.panel() !== 'templates') return;
      try {
        const url = URL.createObjectURL(await renderSocialScene(await this.collageScene(t), this.resolveAsset, 0.34));
        this.thumbCache.small.set(t.id, url);
        existing[key] = url;
        this.showroomThumbs.set({ ...existing });
      } catch { /* queda el nombre */ }
    }
    for (const entry of this.shownTemplates()) {
      if (existing[entry.key]) continue;
      if (run !== this.templateRun || this.panel() !== 'templates') return;
      const scene = buildRecipeScene(
        entry.recipe.id,
        { background: entry.ambient.background, ink: entry.ambient.ink, muted: entry.ambient.muted, accent: entry.ambient.accent, panel: entry.ambient.panel },
        { displayFont: this.activeFontId() || 'Space Grotesk Variable', texture: this.textureForAmbient(entry.ambient.id), index: 0, total: 5, brand: this.design?.brand },
      );
      try {
        const blob = await renderSocialScene(scene, this.resolveAsset, 0.24);
        existing[entry.key] = URL.createObjectURL(blob);
        this.showroomThumbs.set({ ...existing });
      } catch { /* queda el nombre */ }
    }
  }
  useTemplate(entry: { recipe: (typeof SLIDE_RECIPES)[number]; ambient: AmbientPreset }) { this.applyRecipeToCurrent(entry.recipe.id, entry.ambient.id); }
  addTemplateSlide(entry: { recipe: (typeof SLIDE_RECIPES)[number]; ambient: AmbientPreset }) { this.addSlideWithRecipe(entry.recipe.id, entry.ambient.id); }
  readonly recipePickerOpen = signal(false);
  readonly imageTab = signal<'create' | 'remix' | 'gallery'>('create');
  readonly galleryItems = signal<PublicAssetItem[]>([]);
  readonly galleryLoading = signal(false);
  galleryQuery = '';
  galleryKind: PublicAssetKind | 'all' = 'all';
  remixFile: File | null = null;
  readonly remixPreview = signal<string>('');
  remixTitle = '';
  remixInstruction = 'Estiliza este elemento como un recorte 3D limpio de estudio con iluminación natural y fondo transparente.';
  remixTransparent = true;
  readonly directionPreview = signal<{ state: 'idle' | 'loading' | 'ready' | 'error'; url?: string }>({ state: 'idle' });
  renewMode: 'text' | 'composition' | 'images' = 'text';
  applyScope: 'current' | 'all' = 'all';
  directionId: SocialArtDirection = 'grid-stickers';
  readonly slideDraft = signal<{ slideId: string; revision: number; slide: SocialSlide } | null>(null);
  slideDirection: SocialArtDirection = 'grid-stickers';
  slideInstruction = 'Explica una idea concreta con un ejemplo útil; conserva los hechos y evita generalizaciones.';
  readonly selectionStyle = signal<Record<string, unknown>>({});

  imageTechnique: LocalTechnique = 'clay-sculpture';
  imageMode: 'object' | 'illustration' = 'object';
  description = '';
  fillTechnique: LocalTechnique = 'clay-sculpture';
  readonly fillPlan = signal<string[]>([]);

  private readonly imagePending = new Map<string, string[]>();
  private readonly sceneRevisions = new Map<string, number>();
  private reviewAbort?: AbortController;
  private controller?: AbortController;
  private layout?: ResizeObserver;
  private reviewLockRelease?: () => void;
  private reviewTarget?: { slideId: string; elementId: string; assetId?: string };
  private directionPreviewRevision = 0;
  private directionPreviewUrl?: string;
  private thumbKeys = new Map<string, string>();
  private thumbTimer?: ReturnType<typeof setTimeout>;
  private clipboard?: SocialCanvasElement;
  private previewKey = '';
  private directionThumbsKey = '';
  private directionThumbsTimer?: ReturnType<typeof setTimeout>;
  private directionThumbsRun = 0;

  constructor(readonly visuals: WorkbenchVisualsService, readonly publicAssets: PublicAssetsService, private readonly thumbCache: TemplateThumbCache) {
    // Al abrir «Estilo» o cambiar de lámina, las vistas previas se rehacen con la lámina que se ve.
    effect(() => { this.activeSlide(); if (this.panel() === 'design') untracked(() => this.scheduleStylePreviews()); });
  }

  readonly fonts = WORKBENCH_FONTS;
  readonly tools: Array<{ id: WorkbenchPanel; label: string; icon: IconName }> = [
    // Solo lo que se usa a diario; «Estilo» y «Renovar lámina» viven en Opciones.
    { id: 'templates', label: 'Plantillas', icon: 'layout' },
    { id: 'text', label: 'Texto', icon: 'type' },
    { id: 'image', label: 'Imágenes', icon: 'sparkles' },
    { id: 'shapes', label: 'Elementos', icon: 'shapes' },
    { id: 'background', label: 'Fondo', icon: 'paint' },
    { id: 'layers', label: 'Capas', icon: 'layers' },
  ];

  readonly toolbar = signal<{ left: number; top: number; below: boolean } | null>(null);
  /** Mini menú de acciones pegado al objeto (como en Canva): duplicar, bloquear, eliminar y orden. */
  readonly objectPill = signal<{ left: number; top: number } | null>(null);
  readonly pillMore = signal(false);
  readonly dragging = signal(false);
  readonly dragFrom = signal<number | null>(null);
  readonly dragOver = signal<number | null>(null);
  readonly thumbs = signal<Record<string, string>>({});
  readonly directionThumbs = signal<Record<string, string>>({});

  audit(): CarouselIssue[] {
    const scenes = (this.slides ?? []).map(slide => slide.scene).filter((scene): scene is SocialCanvasScene => !!scene);
    return scenes.length === this.slides?.length ? auditCarousel(scenes) : [];
  }

  toggleMenu(view: 'main' | 'audit' | 'sources' = 'main') {
    if (this.menuOpen() && this.menuView() === view) {
      this.menuOpen.set(false);
      return;
    }
    this.menuView.set(view);
    this.menuOpen.set(true);
  }

  openMenuView(view: 'main' | 'audit' | 'sources') {
    this.menuView.set(view);
    this.menuOpen.set(true);
  }

  closeMenu() {
    this.menuOpen.set(false);
  }

  goToIssue(issue: CarouselIssue) {
    const slide = this.slides[issue.slide - 1];
    this.closeMenu();
    if (this.viewAll()) {
      this.viewAll.set(false);
      requestAnimationFrame(() => this.fit(false));
    }
    if (slide) this.activeSlide.set(slide.id ?? '');
    if (issue.elementId) {
      const targetId = issue.elementId;
      this.elementId.set(targetId);
      setTimeout(() => {
        this.canvas()?.select(targetId);
        this.openPanel('element');
      }, 60);
    }
  }

  selectImageTechnique(id: LocalTechnique) {
    this.imageTechnique = id;
    this.fillTechnique = id;
    const card = this.imageStyleCards.find(c => c.id === id);
    if (card) this.imageMode = card.mode;
  }

  setStudioMode(mode: 'design' | 'preview' | 'export') {
    if (mode === 'export') {
      this.publish.emit();
      return;
    }
    const wantOverview = mode === 'preview';
    if (this.viewAll() !== wantOverview) this.toggleView();
  }

  layerSwatch(layer: SocialCanvasElement): string {
    if (layer.type === 'rect' || layer.type === 'circle' || layer.type === 'ellipse') return layer.fill || '#e8e4dc';
    if (layer.type === 'line') return layer.stroke || '#8f8a80';
    return '#2b2926';
  }

  onFilmDragStart(index: number, event: DragEvent) {
    this.dragFrom.set(index);
    if (event.dataTransfer) { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', String(index)); }
  }
  onFilmDragOver(index: number, event: DragEvent) {
    if (this.dragFrom() === null) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    if (this.dragOver() !== index) this.dragOver.set(index);
  }
  onFilmDrop(index: number, event: DragEvent) {
    event.preventDefault();
    const from = this.dragFrom();
    this.dragFrom.set(null); this.dragOver.set(null);
    if (from === null || from === index) return;
    this.slideReorder.emit({ from, to: index });
  }
  onFilmDragEnd() { this.dragFrom.set(null); this.dragOver.set(null); }

  onLayerDragStart(id: string, event: DragEvent) {
    this.layerDragId.set(id);
    if (event.dataTransfer) { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', id); }
  }
  onLayerDragOver(id: string, event: DragEvent) {
    if (!this.layerDragId() || this.layerDragId() === id) return;
    event.preventDefault();
    this.layerOverId.set(id);
  }
  onLayerDrop(targetId: string, event: DragEvent) {
    event.preventDefault();
    const draggedId = this.layerDragId();
    this.layerDragId.set(null); this.layerOverId.set(null);
    const slide = this.slide();
    if (!draggedId || draggedId === targetId || !slide?.scene) return;
    this.emit(slide, moveLayerBefore(slide.scene, draggedId, targetId));
  }
  onLayerDragEnd() { this.layerDragId.set(null); this.layerOverId.set(null); }

  scheduleThumbs() { clearTimeout(this.thumbTimer); this.thumbTimer = setTimeout(() => void this.renderThumbs(), 400); }
  private async renderThumbs() {
    for (const slide of [...(this.slides ?? [])]) {
      if (!slide.id || !slide.scene) continue;
      const key = JSON.stringify(slide.scene);
      if (this.thumbKeys.get(slide.id) === key) continue;
      try {
        const blob = await renderSocialScene(slide.scene, this.resolveAsset, 0.22);
        const url = URL.createObjectURL(blob);
        const previous = this.thumbs()[slide.id];
        if (previous) URL.revokeObjectURL(previous);
        this.thumbKeys.set(slide.id, key);
        this.thumbs.update(all => ({ ...all, [slide.id!]: url }));
      } catch { /* la miniatura es opcional */ }
    }
  }

  /**
   * La barra de herramientas vive fija arriba del lienzo, en una franja reservada: así nunca tapa
   * el objeto, su asa de rotación ni el espacio por donde se arrastra.
   */
  placeToolbar() {
    const desk = this.desk?.nativeElement;
    if (!this.elementId() || !desk) { this.toolbar.set(null); this.objectPill.set(null); this.pillMore.set(false); return; }
    this.toolbar.set({ left: desk.scrollLeft + desk.clientWidth / 2, top: desk.scrollTop + 12, below: false });
    const bounds = this.dragging() ? null : this.canvas()?.bounds();
    if (!bounds) { this.objectPill.set(null); return; }
    const area = desk.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2 - area.left + desk.scrollLeft;
    // Encima del objeto, salvo que choque con la franja de la barra: entonces debajo, pasado el asa de giro.
    const aboveTop = bounds.top - area.top - 46;
    const top = aboveTop >= 66 ? aboveTop : bounds.top + bounds.height - area.top + 52;
    this.objectPill.set({ left: Math.max(90, Math.min(desk.scrollWidth - 90, centerX)), top: top + desk.scrollTop });
  }

  setDragging(value: boolean) {
    // La barra de arriba se queda; el mini menú se esconde mientras se mueve y vuelve al soltar.
    this.dragging.set(value);
    if (value) { this.objectPill.set(null); this.pillMore.set(false); }
    else requestAnimationFrame(() => this.placeToolbar());
  }

  private isDecorativeLayer(layer: SocialCanvasElement): boolean {
    if (layer.type === 'image' || layer.type === 'text') return false;
    if (layer.role?.startsWith('custom')) return false;
    return this.locked(layer) || /^(background|deco:|rule|versus:rule|versus:divider|step:rule|myth:rule|node:link|hub:link)/.test(layer.role ?? '');
  }

  layers() {
    const all = [...(this.slide()?.scene?.elements ?? [])].reverse();
    return this.showAllLayers() ? all : all.filter(layer => !this.isDecorativeLayer(layer));
  }

  hiddenDecorativeCount() {
    return (this.slide()?.scene?.elements ?? []).filter(layer => this.isDecorativeLayer(layer)).length;
  }

  locked(layer: SocialCanvasElement) { return isLocked(layer); }

  isInFrontOfText(layer: SocialCanvasElement): boolean {
    const elements = this.slide()?.scene?.elements ?? [];
    const idx = elements.findIndex(e => e.id === layer.id);
    const lastMainText = elements.reduce((acc, el, i) => (el.type === 'text' && !/^(folio|brand|swipe|meta:)/.test(el.role ?? '') ? i : acc), -1);
    return idx >= 0 && lastMainText >= 0 && idx > lastMainText;
  }

  toggleImageDepth(layer = this.element()) {
    const slide = this.slide();
    if (!slide?.scene || !layer) return;
    const next = this.isInFrontOfText(layer)
      ? sendLayerBehindText(slide.scene, layer.id)
      : bringLayerToFront(slide.scene, layer.id);
    this.emit(slide, next);
    requestAnimationFrame(() => this.placeToolbar());
  }

  toggleImageShadow(layer = this.element()) {
    if (!layer || layer.type !== 'image') return;
    const has = !!layer.shadow || (!!layer.shadowPreset && layer.shadowPreset !== 'none');
    this.patchLayer(layer.id, has
      ? { shadow: undefined, shadowPreset: 'none' }
      : { shadow: undefined, shadowPreset: 'studio-cutout' });
  }

  setBlendMode(mode: SocialBlendMode) {
    const el = this.element();
    if (!el) return;
    this.patchElement({ blendMode: mode === 'normal' ? undefined : mode });
  }

  setImageFilter(filter: SocialImageFilter) {
    const el = this.element();
    if (!el || el.type !== 'image') return;
    this.patchElement({ imageFilter: filter === 'none' ? undefined : filter });
  }

  /** Filtros que se imprimen con tintas: se pueden cambiar de color. */
  readonly inkFilters: SocialImageFilter[] = ['duotone', 'risograph', 'lino', 'bitmap', 'halftone-ink', 'posterize'];
  /** Parejas de tintas de risografía reales (Riso Blue, Fluo Pink, Yellow, Teal, Red…). */
  readonly inkPresets: Array<{ label: string; inks: [string, string] }> = [
    { label: 'Azul + rosa fluor', inks: ['#2257D4', '#FF48B0'] },
    { label: 'Teal + amarillo', inks: ['#00838A', '#FFD400'] },
    { label: 'Morado + naranja', inks: ['#5B2DBF', '#FF6C2F'] },
    { label: 'Rojo + azul', inks: ['#E3392A', '#2257D4'] },
    { label: 'Verde + rosa', inks: ['#00A95C', '#FF48B0'] },
    { label: 'Negro + amarillo', inks: ['#15130F', '#F6C21C'] },
    { label: 'Azul sobre papel', inks: ['#1F3FD1', '#F3EEE2'] },
    { label: 'Rojo sobre papel', inks: ['#E3392A', '#F3EEE2'] },
  ];
  hasInks(el: SocialCanvasElement | null | undefined) { return !!el?.imageFilter && this.inkFilters.includes(el.imageFilter); }
  /** Los filtros de una sola tinta solo usan la primera; la segunda es el papel. */
  singleInk(el: SocialCanvasElement) { return el.imageFilter === 'lino' || el.imageFilter === 'bitmap' || el.imageFilter === 'halftone-ink'; }
  filterInks(el: SocialCanvasElement): [string, string] {
    return el.duotoneColors ?? FILTER_INKS[el.imageFilter ?? 'duotone'] ?? ['#161514', '#E85527'];
  }
  setFilterInk(index: 0 | 1, color: string) {
    const el = this.element();
    if (!el || el.type !== 'image') return;
    const inks = [...this.filterInks(el)] as [string, string];
    inks[index] = color;
    this.patchElement({ duotoneColors: inks });
  }
  setInkPreset(inks: [string, string]) { this.patchElement({ duotoneColors: [...inks] as [string, string] }); }
  resetInks() { this.patchElement({ duotoneColors: undefined }); }

  readonly library = LIBRARY;
  readonly textCombos = TEXT_COMBOS;
  readonly libColors = ['#ffffff', '#15130f', '#ffb3d6', '#ff48b0', '#f6c21c', '#e3392a', '#2257d4', '#c8ff3d'];
  libGroup = signal(LIBRARY[0].id);
  libColor = signal('#ffffff');
  currentLibGroup() { return this.library.find(g => g.id === this.libGroup()) ?? this.library[0]; }
  /** Vista previa de los garabatos en el color elegido. */
  readonly tintedPreviews = computed(() => {
    const color = this.libColor(), out: Record<string, string> = {};
    for (const g of this.library) if (g.tinted) for (const item of g.items) {
      const svg = item.build(0, 0, color)[0]?.svg;
      if (svg) out[item.id] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }
    return out;
  });

  /** Pega piezas de la biblioteca en el centro de la lámina y deja la primera seleccionada. */
  private pasteCount = 0;
  private pasteElements(elements: SocialCanvasElement[]) {
    const slide = this.slide() ?? this.slides[0];
    if (!slide?.scene || !elements.length) return;
    // Cada pieza nueva cae un poco desplazada para que no tape a la anterior (como al pegar en Canva).
    const full = elements.length === 1 && elements[0].width >= slide.scene.width && elements[0].height >= slide.scene.height;
    const step = full ? 0 : ((this.pasteCount++ % 6) - 2.5) * 44;
    if (step) elements = elements.map(e => ({ ...e, x: Math.round(e.x + step), y: Math.round(e.y + step) }));
    this.emit(slide, { ...slide.scene, elements: [...slide.scene.elements, ...elements] });
    const pick = elements.find(e => e.type !== 'text' && !e.locked) ?? elements[0];
    setTimeout(() => { this.activeSlide.set(slide.id!); this.canvas()?.select(pick.id); }, 60);
  }
  addLibraryItem(item: LibraryItem) {
    const slide = this.slide() ?? this.slides[0];
    if (!slide?.scene) return;
    this.pasteElements(item.build(slide.scene.width / 2, slide.scene.height / 2, this.libColor()));
  }
  async addTextCombo(combo: (typeof TEXT_COMBOS)[number]) {
    const slide = this.slide() ?? this.slides[0];
    if (!slide?.scene) return;
    const els = combo.build(slide.scene.width / 2, slide.scene.height / 2);
    await ensureFonts([...new Set(els.map(e => e.fontFamily).filter((f): f is string => !!f))]).catch(() => undefined);
    this.pasteElements(els);
  }

  toggleDieCutBorder(layer = this.element()) {
    if (!layer || layer.type !== 'image') return;
    this.patchLayer(layer.id, {
      dieCutBorder: layer.dieCutBorder ? undefined : { color: '#FFFFFF', width: 14 },
    });
  }

  toggleTextStroke(layer = this.element()) {
    if (!layer || layer.type !== 'text') return;
    const fill = (layer.fill ?? '#171613').toLowerCase();
    const isLight = fill === '#ffffff' || fill === '#fff' || fill.startsWith('#f');
    this.patchLayer(layer.id, {
      textStroke: layer.textStroke ? undefined : { color: isLight ? '#171613' : '#FFFFFF', width: 16 },
    });
  }

  setLayerOpacity(percent: number) {
    const el = this.element();
    if (!el) return;
    this.patchElement({ opacity: Math.max(0.15, Math.min(1, Math.round(percent) / 100)) });
  }

  opacityPercent(el = this.element()): number {
    return Math.round(((el?.opacity ?? 1) * 100));
  }

  layerDepthTag(layer: SocialCanvasElement): string {
    if (layer.type !== 'image') return '';
    if (layer.role === 'plate') return 'Fondo';
    return this.isInFrontOfText(layer) ? 'Frente' : 'Detrás';
  }

  layerLabel(layer: SocialCanvasElement) {
    if (layer.name) return layer.name;
    if (layer.type === 'text') return (layer.text || 'Texto vacío').replace(/\s+/g, ' ').slice(0, 38);
    if (layer.role === 'template') return 'Fondo de plantilla';
    if (layer.type === 'image') return layer.generation?.description?.slice(0, 36) || (layer.role === 'custom-image' ? 'Imagen subida' : layer.role === 'cutout' ? 'Objeto recortado' : layer.role === 'plate' ? 'Imagen de fondo' : 'Imagen');
    if (layer.type === 'rect' && layer.width >= (this.slide()?.scene?.width ?? 1080)) return 'Fondo papel';
    return ({ rect: 'Bloque', circle: 'Círculo', ellipse: 'Elipse', line: 'Conector', svg: 'Gráfico SVG' } as Record<string, string>)[layer.type] ?? 'Elemento';
  }

  layerIcon(layer: SocialCanvasElement): IconName {
    return layer.type === 'text' ? 'type' : layer.type === 'image' ? 'image' : layer.type === 'line' ? 'minus' : layer.type === 'circle' || layer.type === 'ellipse' ? 'circle' : layer.type === 'svg' ? 'pen' : 'square';
  }

  alignIcon(): IconName {
    const v = this.value('textAlign', 'left');
    return v === 'center' ? 'align-center' : v === 'right' ? 'align-right' : 'align-left';
  }

  patchLayer(id: string, patch: Partial<SocialCanvasElement>) {
    const slide = this.slide();
    if (!slide?.scene) return;
    this.emit(slide, { ...slide.scene, elements: slide.scene.elements.map(e => e.id === id ? { ...e, ...patch } : e) });
  }
  toggleHidden(layer: SocialCanvasElement) {
    if (!layer.hidden && this.elementId() === layer.id) this.closeSelection();
    this.patchLayer(layer.id, { hidden: !layer.hidden });
  }
  toggleLock(layer: SocialCanvasElement) {
    const lock = !this.locked(layer);
    if (lock && this.elementId() === layer.id) this.closeSelection();
    this.patchLayer(layer.id, { locked: lock });
  }
  selectLayer(layer: SocialCanvasElement) {
    if (layer.hidden) return;
    if (this.locked(layer)) this.patchLayer(layer.id, { locked: false });
    setTimeout(() => this.canvas()?.select(layer.id), 20);
  }
  moveLayer(id: string, delta: number) {
    const slide = this.slide();
    if (!slide?.scene) return;
    this.emit(slide, reorderLayer(slide.scene, id, delta));
    requestAnimationFrame(() => this.placeToolbar());
  }
  lockSelected() { const layer = this.element(); if (layer) this.toggleLock(layer); }
  cycleAlign() {
    const current = String(this.value('textAlign', 'left'));
    this.format({ textAlign: current === 'left' ? 'center' : current === 'center' ? 'right' : 'left' });
  }
  async setFont(fontFamily: string) {
    await ensureFonts([fontFamily]).catch(() => undefined);
    this.format({ fontFamily });
  }

  addTextPreset(kind: 'title' | 'subtitle' | 'body' | 'kicker') {
    const slide = this.slide() ?? this.slides[0];
    if (!slide?.scene) return;
    const id = crypto.randomUUID();
    const preset = {
      title: { text: 'Añade un titular', fontSize: 96, fontWeight: 800, height: 116, fontFamily: 'Inter' },
      subtitle: { text: 'Añade un subtítulo', fontSize: 52, fontWeight: 600, height: 74, fontFamily: 'Inter' },
      body: { text: 'Añade un párrafo breve', fontSize: 34, fontWeight: 400, height: 56, fontFamily: 'Inter' },
      kicker: { text: 'ETIQUETA · NOTA', fontSize: 24, fontWeight: 700, height: 38, fontFamily: 'Share Tech Mono', charSpacing: 60 },
    }[kind];
    const ink = this.palette()[0] ?? '#171613';
    this.emit(slide, {
      ...slide.scene,
      elements: [...slide.scene.elements, { id, type: 'text', role: 'custom', x: 96, y: Math.round(slide.scene.height / 2 - preset.height / 2), width: slide.scene.width - 192, fill: ink, lineHeight: 1.08, ...preset }],
    });
    setTimeout(() => { this.activeSlide.set(slide.id!); this.canvas()?.select(id); }, 60);
  }

  applyAmbientPreset(preset: AmbientPreset) {
    const targets = this.applyScope === 'all' ? this.slides : [this.slide()].filter((s): s is SocialSlide => !!s);
    for (const slide of targets) if (slide.scene) this.emit(slide, this.ambientScene(slide.scene, preset));
    this.activeAmbientId.set(preset.id);
    this.notice.set(`Ambiente «${preset.label}» aplicado.`);
  }

  /** La lámina con otro ambiente (colores y fondo), sin tocar nada más: sirve para aplicar y para la vista previa. */
  ambientScene(scene: SocialCanvasScene, preset: AmbientPreset): SocialCanvasScene {
    const textureForPreset: Record<string, string | undefined> = {
      'paper-cream': '/textures/paper-cream-grain.jpg',
      'cutting-mat': '/textures/cutting-mat-green.jpg',
    };
    const nextTex = textureForPreset[preset.id];
    const bg = scene.background || '#F5F2EB';
    const darkBg = parseInt(bg.slice(1, 3), 16) * 0.299 + parseInt(bg.slice(3, 5), 16) * 0.587 + parseInt(bg.slice(5, 7), 16) * 0.114 < 120;
    const from = {
      background: bg,
      ink: darkBg ? '#F5F2EB' : '#161514',
      muted: darkBg ? '#A8A29E' : '#6B665E',
      accent: this.palette()[1] ?? '#E85527',
      panel: darkBg ? '#22211E' : '#FFFFFF',
    };
    // Quitar texturas opacas de fondo anteriores que taparían el nuevo color del ambiente.
    const withoutBgTex = scene.elements.filter(
      e => !(e.type === 'image' && e.assetPath?.startsWith('/textures/') && (e.role === 'template' || (e.x <= 8 && e.y <= 8 && e.width >= scene.width - 16 && e.height >= scene.height - 16 && e.role !== 'finish'))),
    );
    let next = recolorScene({ ...scene, elements: withoutBgTex }, from, {
      background: preset.background, ink: preset.ink, muted: preset.muted, accent: preset.accent, panel: preset.panel,
    });
    // Un rectángulo que cubre toda la lámina es fondo, no tarjeta: toma el color de fondo del ambiente.
    const fullBleed = new Set(withoutBgTex.filter(e => e.type === 'rect' && e.x <= 8 && e.y <= 8 && e.width >= scene.width - 16 && e.height >= scene.height - 16).map(e => e.id));
    if (fullBleed.size) next = { ...next, elements: next.elements.map(e => fullBleed.has(e.id) ? { ...e, fill: preset.background } : e) };
    if (nextTex) {
      next = { ...next, elements: [{
        id: crypto.randomUUID(), type: 'image', role: 'template',
        name: preset.id === 'cutting-mat' ? 'Fondo tapete verde' : 'Fondo papel crema',
        x: 0, y: 0, width: next.width, height: next.height,
        assetPath: nextTex, imageFit: 'cover', locked: true,
      }, ...next.elements] };
    }
    return next;
  }

  applySurfaceTexture(kind: SurfaceKind) {
    const targets = this.applyScope === 'all' ? this.slides : [this.slide()].filter((s): s is SocialSlide => !!s);
    for (const slide of targets) if (slide.scene) this.emit(slide, this.textureScene(slide.scene, kind));
    this.notice.set(kind === 'none' ? 'Textura de fondo retirada.' : 'Textura de fondo aplicada.');
  }

  textureScene(scene: SocialCanvasScene, kind: SurfaceKind): SocialCanvasScene {
    const withoutBgTex = scene.elements.filter(e => !(e.role === 'template' && e.type === 'image' && e.assetPath?.startsWith('/textures/')));
    if (kind === 'none') return { ...scene, elements: withoutBgTex };
    return {
      ...scene,
      background: kind === 'cutting-mat-green' ? '#3F6A3C' : '#F5F2EB',
      elements: [{
        id: crypto.randomUUID(), type: 'image', role: 'template',
        name: kind === 'cutting-mat-green' ? 'Fondo tapete verde' : 'Fondo papel crema',
        x: 0, y: 0, width: scene.width, height: scene.height,
        assetPath: `/textures/${kind}.jpg`, imageFit: 'cover', locked: true,
      }, ...withoutBgTex],
    };
  }

  applyFinish(kind: FinishKind) {
    const targets = this.applyScope === 'all' ? this.slides : [this.slide()].filter((s): s is SocialSlide => !!s);
    for (const slide of targets) if (slide.scene) this.emit(slide, this.finishScene(slide.scene, kind));
    this.notice.set(kind === 'none' ? 'Acabado retirado.' : `Acabado ${kind === 'folded-poster' ? 'póster doblado' : 'grano analógico'} aplicado.`);
  }

  finishScene(scene: SocialCanvasScene, kind: FinishKind): SocialCanvasScene {
    const cleaned = scene.elements.filter(e => e.role !== 'finish');
    if (kind === 'none') return { ...scene, elements: cleaned };
    const finishLayer: SocialCanvasElement = kind === 'folded-poster'
      ? { id: crypto.randomUUID(), type: 'image', role: 'finish', name: 'Acabado póster doblado', x: 0, y: 0, width: scene.width, height: scene.height, assetPath: '/textures/folded-poster.jpg', imageFit: 'cover', blendMode: 'multiply', opacity: 0.42, locked: true }
      : { id: crypto.randomUUID(), type: 'svg', role: 'finish', name: 'Acabado grano analógico', x: 0, y: 0, width: scene.width, height: scene.height, svg: GRAIN_SVG, blendMode: 'overlay', opacity: 0.24, locked: true };
    return { ...scene, elements: [...cleaned, finishLayer] };
  }

  /** Qué textura y acabado tiene ahora la lámina (para marcar la opción elegida). */
  currentTexture(): SurfaceKind {
    const tex = this.slide()?.scene?.elements.find(e => e.role === 'template' && e.type === 'image' && e.assetPath?.startsWith('/textures/'));
    return tex?.assetPath?.includes('cutting-mat') ? 'cutting-mat-green' : tex ? 'paper-cream-grain' : 'none';
  }
  currentFinish(): FinishKind {
    const fin = this.slide()?.scene?.elements.find(e => e.role === 'finish');
    return !fin ? 'none' : fin.type === 'svg' ? 'film-grain' : 'folded-poster';
  }

  /* ---------- Vistas previas del estilo: la lámina actual con cada opción, dibujada en local (sin IA) ---------- */
  readonly surfaceOptions: Array<{ id: SurfaceKind; label: string }> = [
    { id: 'none', label: 'Liso' }, { id: 'paper-cream-grain', label: 'Papel' }, { id: 'cutting-mat-green', label: 'Tapete' },
  ];
  readonly finishOptions: Array<{ id: FinishKind; label: string }> = [
    { id: 'none', label: 'Limpio' }, { id: 'film-grain', label: 'Grano' }, { id: 'folded-poster', label: 'Póster' },
  ];
  readonly stylePreviews = signal<Record<string, string>>({});
  private stylePreviewKey = '';
  private stylePreviewRun = 0;
  private stylePreviewTimer?: ReturnType<typeof setTimeout>;
  scheduleStylePreviews() { clearTimeout(this.stylePreviewTimer); this.stylePreviewTimer = setTimeout(() => void this.renderStylePreviews(), 180); }
  private async renderStylePreviews() {
    const slide = this.slide();
    if (!slide?.scene || this.fullAi || this.panel() !== 'design') return;
    const key = slide.id + JSON.stringify(slide.scene);
    if (key === this.stylePreviewKey) return;
    this.stylePreviewKey = key;
    const run = ++this.stylePreviewRun;
    const scene = slide.scene;
    const idx = Math.max(0, this.slides.indexOf(slide));
    const jobs: Array<[string, () => SocialCanvasScene]> = [
      ...this.ambientPresets.map(p => [`amb:${p.id}`, () => this.ambientScene(scene, p)] as [string, () => SocialCanvasScene]),
      ...this.surfaceOptions.map(o => [`tex:${o.id}`, () => this.textureScene(scene, o.id)] as [string, () => SocialCanvasScene]),
      ...this.finishOptions.map(o => [`fin:${o.id}`, () => this.finishScene(scene, o.id)] as [string, () => SocialCanvasScene]),
      ...this.fontPairs.map(f => [`font:${f.id}`, () => remapSceneFonts(scene, f.id)] as [string, () => SocialCanvasScene]),
      ...this.recipes.slice(0, 6).map(r => [`rec:${r.id}`, () => this.sceneFromRecipe(r.id, undefined, idx, this.slides.length)] as [string, () => SocialCanvasScene]),
    ];
    const old = this.stylePreviews();
    const next: Record<string, string> = {};
    for (const [id, build] of jobs) {
      try {
        const blob = await renderSocialScene(build(), this.resolveAsset, 0.2);
        if (run !== this.stylePreviewRun) { for (const url of Object.values(next)) URL.revokeObjectURL(url); return; }
        next[id] = URL.createObjectURL(blob);
        // Se muestran según van saliendo, sin esperar a las 22.
        this.stylePreviews.set({ ...old, ...next });
      } catch { /* sin vista previa: queda el nombre */ }
    }
    for (const [id, url] of Object.entries(old)) if (next[id] !== url) URL.revokeObjectURL(url);
    this.stylePreviews.set(next);
  }

  applyFontPair(family: string) {
    const targets = this.applyScope === 'all' ? this.slides : [this.slide()].filter((s): s is SocialSlide => !!s);
    for (const slide of targets) {
      if (!slide.scene) continue;
      this.emit(slide, remapSceneFonts(slide.scene, family));
    }
    this.activeFontId.set(family);
    this.notice.set(`Tipografía «${family}» aplicada.`);
  }

  private ambientById(id?: string): AmbientPreset {
    if (id) {
      const found = this.ambientPresets.find(p => p.id === id);
      if (found) return found;
    }
    const active = this.ambientPresets.find(p => p.id === this.activeAmbientId());
    if (active) return active;
    const bg = this.slide()?.scene?.background;
    if (bg) {
      const darkBg = parseInt(bg.slice(1, 3), 16) * 0.299 + parseInt(bg.slice(3, 5), 16) * 0.587 + parseInt(bg.slice(5, 7), 16) * 0.114 < 120;
      const [ink, accent] = this.palette();
      return {
        id: 'current',
        label: 'Actual',
        detail: '',
        background: bg,
        ink: ink || (darkBg ? '#F5F2EB' : '#161514'),
        muted: darkBg ? '#A8A29E' : '#6B665E',
        accent: accent || '#E85527',
        panel: darkBg ? '#22211E' : '#FFFFFF',
      };
    }
    return this.ambientPresets[0]!;
  }

  private textureForAmbient(ambientId: string): 'paper-cream-grain' | 'cutting-mat-green' | 'none' {
    if (ambientId === 'paper-cream') return 'paper-cream-grain';
    if (ambientId === 'cutting-mat') return 'cutting-mat-green';
    return 'none';
  }

  private sceneFromRecipe(recipeId: SlideRecipeId, ambientId?: string, index = this.slides.length, total = this.slides.length + 1): SocialCanvasScene {
    const ambient = this.ambientById(ambientId);
    return buildRecipeScene(
      recipeId,
      { background: ambient.background, ink: ambient.ink, muted: ambient.muted, accent: ambient.accent, panel: ambient.panel },
      {
        displayFont: this.activeFontId() || 'Space Grotesk Variable',
        texture: this.textureForAmbient(ambient.id),
        index,
        total,
        brand: this.design?.brand,
      },
    );
  }

  addSlideWithRecipe(recipeId: SlideRecipeId, ambientId?: string) {
    const scene = this.sceneFromRecipe(recipeId, ambientId, this.slides.length, this.slides.length + 1);
    this.recipePickerOpen.set(false);
    this.showroomOpen.set(false);
    this.addSlide.emit(scene);
    this.scheduleThumbs();
    const label = this.recipes.find(r => r.id === recipeId)?.label ?? 'Receta';
    this.notice.set(`Nueva lámina creada con «${label}».`);
  }

  applyRecipeToCurrent(recipeId: SlideRecipeId, ambientId?: string) {
    const slide = this.slide() ?? this.slides[0];
    if (!slide) return;
    const idx = Math.max(0, this.slides.indexOf(slide));
    const scene = this.sceneFromRecipe(recipeId, ambientId, idx, this.slides.length);
    this.emit(slide, scene);
    if (ambientId) this.activeAmbientId.set(ambientId);
    this.showroomOpen.set(false);
    this.recipePickerOpen.set(false);
    const label = this.recipes.find(r => r.id === recipeId)?.label ?? 'Receta';
    this.notice.set(`Receta «${label}» aplicada a esta lámina.`);
  }

  addBlankSlide() {
    this.recipePickerOpen.set(false);
    this.addSlide.emit(undefined);
    this.scheduleThumbs();
  }

  openShowroom(initialStyleId?: string) {
    this.recipePickerOpen.set(false);
    this.showroomStyleId.set(initialStyleId || this.activeAmbientId() || 'paper-cream');
    this.showroomOpen.set(true);
    void this.renderShowroomThumbs();
  }

  closeShowroom() {
    this.showroomOpen.set(false);
  }

  setShowroomStyle(styleId: string) {
    this.showroomStyleId.set(styleId);
    void this.renderShowroomThumbs();
  }

  setShowroomCategory(category: SlideRecipeCategory | 'all') {
    this.showroomCategory.set(category);
    void this.renderShowroomThumbs();
  }

  showroomEntries(): Array<{ key: string; recipe: (typeof SLIDE_RECIPES)[number]; ambient: AmbientPreset }> {
    const cat = this.showroomCategory();
    const styleId = this.showroomStyleId();
    const recipes = cat === 'all' ? this.recipes : this.recipes.filter(r => r.category === cat);
    const ambients = styleId === 'all' ? this.ambientPresets : this.ambientPresets.filter(a => a.id === styleId);
    const list: Array<{ key: string; recipe: (typeof SLIDE_RECIPES)[number]; ambient: AmbientPreset }> = [];
    for (const ambient of ambients) {
      for (const recipe of recipes) {
        list.push({ key: `${ambient.id}:${recipe.id}`, recipe, ambient });
      }
    }
    return list;
  }

  private async renderShowroomThumbs() {
    const entries = this.showroomEntries();
    const existing = { ...this.showroomThumbs() };
    const missing = entries.filter(e => !existing[e.key]);
    if (!missing.length) return;
    for (const entry of missing) {
      if (!this.showroomOpen()) return;
      const scene = buildRecipeScene(
        entry.recipe.id,
        { background: entry.ambient.background, ink: entry.ambient.ink, muted: entry.ambient.muted, accent: entry.ambient.accent, panel: entry.ambient.panel },
        { displayFont: this.activeFontId() || 'Space Grotesk Variable', texture: this.textureForAmbient(entry.ambient.id), index: 0, total: 5 },
      );
      try {
        const blob = await renderSocialScene(scene, this.resolveAsset, 0.24);
        existing[entry.key] = URL.createObjectURL(blob);
        this.showroomThumbs.set({ ...existing });
      } catch {
        // Ignorar errores puntuales de render de miniatura.
      }
    }
  }

  setImageTab(tab: 'create' | 'remix' | 'gallery') {
    this.imageTab.set(tab);
    if (tab === 'gallery') void this.loadGallery();
  }

  async loadGallery() {
    this.galleryLoading.set(true);
    try {
      this.galleryItems.set(await this.publicAssets.list(this.galleryQuery, this.galleryKind));
    } catch (e) {
      this.fail(e);
    } finally {
      this.galleryLoading.set(false);
    }
  }

  async insertPublicAsset(item: PublicAssetItem) {
    const slide = this.slide() ?? this.slides[0];
    if (!slide?.scene || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const response = await fetch(item.url);
      if (!response.ok) throw new Error('No se pudo cargar este asset de la galería.');
      const blob = await response.blob();
      const stored = await this.visuals.store(blob, `${item.title}.png`);
      const scale = Math.min(1, 520 / Math.max(1, item.width), 520 / Math.max(1, item.height));
      const width = Math.round(Math.max(220, item.width * scale));
      const height = Math.round(Math.max(220, item.height * scale));
      const id = crypto.randomUUID();
      const layer: SocialCanvasElement = {
        id,
        type: 'image',
        role: 'generated',
        name: item.title.slice(0, 32),
        x: Math.round((slide.scene.width - width) / 2),
        y: Math.round((slide.scene.height - height) / 2),
        width,
        height,
        imageFit: 'contain',
        ...(item.kind !== 'illustration' ? { shadow: { color: 'rgba(20,16,12,0.24)', blur: 28, offsetX: 0, offsetY: 14 } } : {}),
        ...stored,
      };
      const next = item.kind !== 'illustration'
        ? bringLayerToFront(insertLayerBeforeText(slide.scene, layer), id)
        : insertLayerBeforeText(slide.scene, layer);
      this.emit(slide, next);
      this.elementId.set(id);
      this.notice.set(`Asset «${item.title}» insertado desde la galería pública.`);
      setTimeout(() => this.canvas()?.select(id), 70);
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
    }
  }

  onRemixFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
      this.error.set('Usa una imagen o logo PNG, JPG o WebP de menos de 8 MB.');
      input.value = '';
      return;
    }
    this.remixFile = file;
    if (!this.remixTitle.trim()) {
      this.remixTitle = file.name.replace(/\.(png|jpe?g|webp)$/i, '').slice(0, 48);
    }
    const reader = new FileReader();
    reader.onload = () => this.remixPreview.set(String(reader.result ?? ''));
    reader.readAsDataURL(file);
    input.value = '';
  }

  async runAiRemix() {
    const slide = this.slide() ?? this.slides[0];
    if (!slide?.scene || !this.remixFile || this.busy()) return;
    const styleCard = this.imageStyleCards.find(c => c.id === this.imageTechnique);
    this.busy.set(true);
    this.error.set('');
    this.stage.set('dibujar');
    this.progress.set({ done: 0, total: 1 });
    this.controller = new AbortController();
    try {
      const { blob, asset } = await this.publicAssets.remixWithAi({
        file: this.remixFile,
        title: this.remixTitle.trim() || 'Asset mejorado IA',
        instruction: this.remixInstruction,
        styleLabel: styleCard ? `${styleCard.label} (${styleCard.tag})` : '',
        transparent: this.remixTransparent,
      }, this.controller.signal);
      const stored = await this.visuals.store(blob, `${asset.title}.png`);
      const id = crypto.randomUUID();
      const layer: SocialCanvasElement = {
        id,
        type: 'image',
        role: 'generated',
        name: asset.title.slice(0, 32),
        x: Math.round(slide.scene.width / 2 - 240),
        y: Math.round(slide.scene.height / 2 - 240),
        width: 480,
        height: 480,
        imageFit: 'contain',
        ...(this.remixTransparent ? { shadow: { color: 'rgba(20,16,12,0.26)', blur: 28, offsetX: 0, offsetY: 16 } } : {}),
        ...stored,
      };
      this.emit(slide, bringLayerToFront(insertLayerBeforeText(slide.scene, layer), id));
      this.elementId.set(id);
      this.progress.set({ done: 1, total: 1 });
      this.notice.set(`Asset «${asset.title}» generado con IA y guardado en la galería pública.`);
      void this.loadGallery();
      setTimeout(() => this.canvas()?.select(id), 80);
    } catch (e) {
      this.fail(e);
    } finally {
      this.busy.set(false);
      this.stage.set('');
    }
  }

  removeLayerById(id: string, event: Event) {
    event.stopPropagation();
    const slide = this.slide();
    if (!slide?.scene) return;
    if (this.elementId() === id) this.closeSelection();
    this.emit(slide, { ...slide.scene, elements: slide.scene.elements.filter(e => e.id !== id && e.anchor !== id) });
  }

  addEditorialElement(kind: 'sticky-note' | 'paper-strip' | 'ui-frame' | 'starburst' | 'hand-oval' | 'hand-arrow' | 'masking-tape' | 'highlighter') {
    const slide = this.slide() ?? this.slides[0];
    if (!slide?.scene) return;
    const [, accent] = this.palette();
    const color = accent ?? '#E85527';
    const cx = Math.round(slide.scene.width / 2);
    const cy = Math.round(slide.scene.height / 2);
    const added: SocialCanvasElement[] = [];
    let selectId = crypto.randomUUID();

    if (kind === 'sticky-note') {
      const noteId = selectId;
      added.push(
        { id: noteId, type: 'rect', role: 'custom', name: 'Post-it', x: cx - 150, y: cy - 125, width: 300, height: 250, fill: '#F7DF64', radius: 3, rotation: -3, shadowPreset: 'sticky-note' },
        { id: crypto.randomUUID(), type: 'image', role: 'custom', anchor: noteId, name: 'Cinta adhesiva', x: cx - 64, y: cy - 144, width: 128, height: 36, rotation: -5, assetPath: '/textures/masking-tape.jpg', imageFit: 'cover', blendMode: 'multiply', opacity: 0.78 },
        { id: crypto.randomUUID(), type: 'text', role: 'custom', anchor: noteId, name: 'Texto post-it', text: 'Dato clave aquí', x: cx - 126, y: cy - 40, width: 252, height: 90, rotation: -3, fontSize: 38, fontWeight: 700, fontFamily: 'Caveat', fill: '#1B1917', lineHeight: 1.15, textAlign: 'center' },
      );
    } else if (kind === 'paper-strip') {
      const stripId = selectId;
      added.push(
        { id: stripId, type: 'rect', role: 'custom', name: 'Tira de papel', x: cx - 260, y: cy - 58, width: 520, height: 116, fill: color, radius: 2, rotation: -2, shadowPreset: 'sticky-note' },
        { id: crypto.randomUUID(), type: 'text', role: 'custom', anchor: stripId, name: 'Texto tira', text: 'TITULAR', x: cx - 236, y: cy - 38, width: 472, height: 76, rotation: -2, fontSize: 64, fontWeight: 800, fontFamily: 'Space Grotesk Variable', fill: '#FFFFFF', lineHeight: 1.02, textAlign: 'center', charSpacing: -35 },
      );
    } else if (kind === 'ui-frame') {
      const w = 420, h = 280;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect x="6" y="6" width="${w - 12}" height="${h - 12}" fill="none" stroke="${color}" stroke-width="2.5"/><rect x="1" y="1" width="10" height="10" fill="#fff" stroke="${color}" stroke-width="2"/><rect x="${w / 2 - 5}" y="1" width="10" height="10" fill="#fff" stroke="${color}" stroke-width="2"/><rect x="${w - 11}" y="1" width="10" height="10" fill="#fff" stroke="${color}" stroke-width="2"/><rect x="1" y="${h / 2 - 5}" width="10" height="10" fill="#fff" stroke="${color}" stroke-width="2"/><rect x="${w - 11}" y="${h / 2 - 5}" width="10" height="10" fill="#fff" stroke="${color}" stroke-width="2"/><rect x="1" y="${h - 11}" width="10" height="10" fill="#fff" stroke="${color}" stroke-width="2"/><rect x="${w / 2 - 5}" y="${h - 11}" width="10" height="10" fill="#fff" stroke="${color}" stroke-width="2"/><rect x="${w - 11}" y="${h - 11}" width="10" height="10" fill="#fff" stroke="${color}" stroke-width="2"/></svg>`;
      added.push({ id: selectId, type: 'svg', role: 'custom', name: 'Marco selección UI', x: cx - w / 2, y: cy - h / 2, width: w, height: h, svg });
    } else if (kind === 'starburst') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><polygon points="100,8 118,60 172,34 142,84 194,104 140,122 168,172 116,144 98,194 82,142 30,168 58,118 6,98 60,82 34,30 84,58" fill="#F2DF3A" stroke="#161514" stroke-width="3" stroke-linejoin="round"/></svg>`;
      added.push({ id: selectId, type: 'svg', role: 'custom', name: 'Starburst', x: cx - 110, y: cy - 110, width: 220, height: 220, svg, shadowPreset: 'soft-card' });
    } else if (kind === 'hand-oval') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 140"><path d="M36 74 C22 28, 128 10, 212 16 C308 22, 346 54, 332 92 C316 128, 198 134, 114 124 C44 116, 16 86, 48 54" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      added.push({ id: selectId, type: 'svg', role: 'custom', name: 'Óvalo a mano', x: cx - 190, y: cy - 75, width: 380, height: 150, svg });
    } else if (kind === 'hand-arrow') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 140"><path d="M20 112 C62 38, 134 26, 192 52" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"/><path d="M168 24 L198 54 L162 72" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      added.push({ id: selectId, type: 'svg', role: 'custom', name: 'Flecha a mano', x: cx - 120, y: cy - 75, width: 240, height: 150, svg });
    } else if (kind === 'masking-tape') {
      added.push({ id: selectId, type: 'image', role: 'custom', name: 'Cinta adhesiva', x: cx - 110, y: cy - 32, width: 220, height: 64, rotation: -6, assetPath: '/textures/masking-tape.jpg', imageFit: 'cover', blendMode: 'multiply', opacity: 0.82 });
    } else if (kind === 'highlighter') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 80"><path d="M12 52 Q95 28 180 44 T348 34" fill="none" stroke="#F7DF34" stroke-width="26" stroke-linecap="round" opacity="0.88"/></svg>`;
      added.push({ id: selectId, type: 'svg', role: 'custom', name: 'Trazo marcador', x: cx - 190, y: cy - 45, width: 380, height: 90, svg, blendMode: 'multiply' });
    }

    const elements = [...slide.scene.elements];
    const finishIdx = elements.findIndex(e => e.role === 'finish');
    if (finishIdx >= 0) elements.splice(finishIdx, 0, ...added);
    else elements.push(...added);
    this.emit(slide, { ...slide.scene, elements });
    setTimeout(() => { this.activeSlide.set(slide.id!); this.canvas()?.select(selectId); }, 60);
  }

  addShape(kind: 'rect' | 'rounded' | 'pill' | 'circle' | 'line') {
    const slide = this.slide() ?? this.slides[0];
    if (!slide?.scene) return;
    const id = crypto.randomUUID();
    const [ink, accent] = this.palette();
    const cx = slide.scene.width / 2, cy = slide.scene.height / 2;
    const layer: SocialCanvasElement = kind === 'line'
      ? { id, type: 'line', role: 'custom-shape', x: cx - 220, y: cy, width: 440, height: 0, stroke: ink ?? '#171613', strokeWidth: 6 }
      : kind === 'circle'
        ? { id, type: 'circle', role: 'custom-shape', x: cx - 150, y: cy - 150, width: 300, height: 300, fill: accent ?? '#e64b22' }
        : kind === 'pill'
          ? { id, type: 'rect', role: 'custom-shape', x: cx - 180, y: cy - 56, width: 360, height: 112, fill: accent ?? '#e64b22', radius: 56 }
          : { id, type: 'rect', role: 'custom-shape', x: cx - 200, y: cy - 150, width: 400, height: 300, fill: accent ?? '#e64b22', radius: kind === 'rounded' ? 36 : 0 };
    this.emit(slide, insertLayerBeforeText(slide.scene, layer));
    setTimeout(() => { this.activeSlide.set(slide.id!); this.canvas()?.select(id); }, 60);
  }

  fillValue() { const el = this.element(); return (el?.type === 'line' ? el.stroke : el?.fill) ?? '#171613'; }
  setFill(color: string) { const el = this.element(); if (!el) return; this.patchElement(el.type === 'line' ? { stroke: color } : { fill: color }); }

  stickerSlots(scene: SocialCanvasScene) {
    const frame = scene.artFrame;
    let main = { x: scene.width - 390, y: scene.height - 450, width: 310, height: 310, rotation: 4 };
    if (frame && frame.height >= 120) {
      const size = Math.min(frame.width, Math.max(frame.height, Math.min(320, frame.width)));
      main = { x: frame.x + frame.width - size, y: Math.min(frame.y, scene.height - size - 90), width: size, height: size, rotation: frame.width > frame.height * 1.6 ? 4 : 0 };
    }
    return [main, { x: 70, y: 128, width: 210, height: 210, rotation: -8 }];
  }

  async fillSlide() {
    const slide = this.slide();
    if (!slide?.scene || this.busy()) return;
    const slideId = slide.id!;
    this.busy.set(true); this.error.set(''); this.fillPlan.set([]);
    this.controller = new AbortController();
    this.stage.set('preparar'); this.progress.set({ done: 0, total: 2 });
    try {
      const proposal = await this.visuals.proposal(this.context(slide).slice(0, 1000), 'vector-editorial', this.palette(), this.controller.signal, 'stickers');
      const objects = proposal.objects.slice(0, 2);
      this.fillPlan.set(objects.map(object => object.description));
      this.progress.set({ done: 0, total: objects.length });
      const slots = this.stickerSlots(slide.scene);
      for (const [index, object] of objects.entries()) {
        const slot = slots[index];
        if (!slot) break;
        const id = crypto.randomUUID();
        const subject = proposal.prompt.objects?.[index]?.trim() || object.description;
        const generated = await this.visuals.image({
          slideId, elementId: id,
          prompt: { ...proposal.prompt, scene: subject, objects: [subject], relation: 'A single isolated object, complete and centered.', technique: this.fillTechnique },
          description: object.description, mode: 'object', aspectRatio: slot.width / slot.height,
        }, stage => this.stage.set(stage), this.controller.signal);
        const current = this.slides.find(item => item.id === slideId);
        if (!current?.scene) throw new Error('La lámina ya no existe; los recortes quedaron en la biblioteca.');
        const layer: SocialCanvasElement = { id, type: 'image', role: 'generated', name: index === 0 ? 'Sticker principal' : 'Sticker secundario', x: slot.x, y: slot.y, width: slot.width, height: slot.height, rotation: slot.rotation, imageFit: 'contain', ...generated };
        this.emit(current, insertLayerBeforeText(current.scene, layer));
        this.progress.update(value => ({ ...value, done: value.done + 1 }));
      }
      this.notice.set('Stickers añadidos como capas independientes. Arrástralos o pásalos al frente.');
    } catch (e) { this.fail(e); }
    finally { this.busy.set(false); this.stage.set(''); }
  }

  copySelected() { const el = this.element(); if (el) this.clipboard = structuredClone(el); }
  paste() {
    const slide = this.slide(), source = this.clipboard;
    if (!slide?.scene || !source) return;
    const copy = { ...structuredClone(source), id: crypto.randomUUID(), x: source.x + 32, y: source.y + 32, locked: undefined };
    this.clipboard = copy;
    this.emit(slide, { ...slide.scene, elements: [...slide.scene.elements, copy] });
    setTimeout(() => this.canvas()?.select(copy.id), 60);
  }

  ngOnChanges(changes: SimpleChanges) {
    this.visuals.localMode = this.localMode;
    this.visuals.brandId = this.brandId;
    if (changes['design']) {
      this.imageTechnique = this.design?.localTechnique ?? 'screenprint';
      const change = changes['design'];
      if (change.firstChange || change.previousValue?.direction !== change.currentValue?.direction) {
        this.directionId = this.slide()?.scene?.direction ?? this.design?.direction ?? 'grid-stickers';
      }
    }
    if (changes['slides']) {
      this.scheduleThumbs();
      requestAnimationFrame(() => this.placeToolbar());
    }
    if (changes['slides'] && this.slides?.length && !this.slides.some(s => s.id === this.activeSlide())) {
      this.activeSlide.set(this.slides[0]?.id ?? '');
    }
    if ((changes['design'] || changes['slides']) && this.previewInputsChanged()) {
      if (this.panel() === 'slide' && this.renewMode === 'composition') void this.refreshDirectionPreview();
      if (this.panel() === 'design') { this.scheduleDirectionThumbs(); this.scheduleStylePreviews(); }
    }
  }

  private previewInputsChanged() {
    const slide = this.slide();
    const key = JSON.stringify([slide?.id, slide?.scene, socialPalette({ design: this.design })]);
    if (key === this.previewKey) return false;
    this.previewKey = key;
    return true;
  }

  currentDirection() { return this.slide()?.scene?.direction ?? this.design?.direction ?? 'grid-stickers'; }
  scheduleDirectionThumbs() { clearTimeout(this.directionThumbsTimer); this.directionThumbsTimer = setTimeout(() => void this.renderDirectionThumbs(), 150); }
  private async renderDirectionThumbs() {
    const slide = this.slide();
    if (!slide?.scene) return;
    const palette = socialPalette({ design: this.design });
    const key = JSON.stringify([slide.id, slide.heading, slide.body, slide.kicker, slide.example, palette]);
    if (key === this.directionThumbsKey && Object.keys(this.directionThumbs()).length === this.directions.length) return;
    const run = ++this.directionThumbsRun;
    this.directionThumbsKey = key;
    const index = this.slides.findIndex(item => item.id === slide.id);
    const next: Record<string, string> = {};
    for (const direction of this.directions) {
      try {
        const blob = await renderSocialScene(recomposeSlide(slide, index, this.slides.length, palette, direction.id, this.slides, this.design.brand), this.resolveAsset, 0.28);
        if (run !== this.directionThumbsRun) return;
        next[direction.id] = URL.createObjectURL(blob);
      } catch { /* sin miniatura */ }
    }
    for (const url of Object.values(this.directionThumbs())) URL.revokeObjectURL(url);
    this.directionThumbs.set(next);
  }

  pickDirection(direction: SocialArtDirection) {
    this.directionId = direction;
    this.applyDirection(this.applyScope);
    this.panel.set('design');
    this.directionThumbsKey = '';
    this.scheduleDirectionThumbs();
  }

  ngAfterViewInit() {
    this.scheduleThumbs();
    this.activeSlide.set(this.slides[0]?.id ?? '');
    this.imageTechnique = this.design.localTechnique ?? 'screenprint';
    this.directionId = this.slide()?.scene?.direction ?? this.design.direction ?? 'grid-stickers';
    requestAnimationFrame(() => this.fit());
    this.layout = new ResizeObserver(() => this.fit());
    this.layout.observe(this.desk.nativeElement);
  }

  slide() { return this.slides.find(s => s.id === this.activeSlide()); }
  element() { return this.slide()?.scene?.elements.find(e => e.id === this.elementId()); }
  canvas() {
    const index = this.slides.findIndex(s => s.id === this.activeSlide());
    return this.canvases?.get(this.viewAll() ? index : 0);
  }
  visibleSlides() { return this.viewAll() ? this.slides : this.slides.filter(s => s.id === this.activeSlide()); }
  slideNumber(slide?: SocialSlide) { return slide ? this.slides.indexOf(slide) + 1 : 1; }
  slideLabel(slide?: SocialSlide) { return slide?.heading?.trim() || slide?.kicker?.trim() || 'Sin título'; }

  selected(slideId: string, id: string | null) {
    if (id) {
      if (this.activeSlide() !== slideId) this.canvas()?.clear();
      this.activeSlide.set(slideId);
      this.elementId.set(id);
      const selected = this.element();
      this.description = selected?.generation?.description ?? '';
      this.imageTechnique = selected?.generation?.prompt.technique ?? this.design.localTechnique ?? 'screenprint';
      if (this.panel() === 'element' && selected?.type !== 'image') this.panel.set('layers');
    } else if (this.activeSlide() === slideId) {
      this.elementId.set(null);
      // Al redibujar una capa editada, el lienzo suelta y vuelve a elegir la
      // misma capa en el mismo instante. Solo se cambia de panel si de verdad
      // quedó sin selección; si no, el panel de la capa saltaba a «Imágenes».
      if (this.panel() === 'element') {
        requestAnimationFrame(() => { if (!this.elementId() && this.panel() === 'element') this.panel.set('image'); });
      }
    }
    requestAnimationFrame(() => this.placeToolbar());
  }

  interaction() {
    const selection = this.canvas()?.selection();
    this.selectionStyle.set(selection?.style as Record<string, unknown> ?? {});
    this.placeToolbar();
  }

  update(slideId: string, scene: SocialCanvasScene) {
    this.sceneRevisions.set(slideId, (this.sceneRevisions.get(slideId) ?? 0) + 1);
    this.sceneChanged.emit({ slideId, scene });
    this.hint.set(false);
    localStorage.setItem('polyedro-workbench-edited', '1');
  }
  emit(slide: SocialSlide, scene: SocialCanvasScene) { this.update(slide.id!, scene); }

  closeSelection() {
    this.elementId.set(null);
    this.canvas()?.clear();
    this.toolbar.set(null);
  }

  close() {
    this.closeSelection();
    this.panel.set(null);
    this.closeMenu();
    this.releaseDirectionPreview();
    requestAnimationFrame(() => this.fit());
  }

  @HostListener('document:keydown', ['$event']) key(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      if (this.showroomOpen()) { this.closeShowroom(); return; }
      if (this.recipePickerOpen()) { this.recipePickerOpen.set(false); return; }
      if (this.menuOpen()) { this.closeMenu(); return; }
      if (this.elementId()) { this.closeSelection(); return; }
      this.close();
      return;
    }
    if ((event.target as HTMLElement)?.closest('input,textarea,select') || this.canvas()?.selection()?.editing) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key) && this.elementId()) {
      const layer = this.element();
      if (layer) {
        event.preventDefault();
        const amount = event.shiftKey ? 10 : 1;
        this.patchElement({
          x: layer.x + (event.key === 'ArrowLeft' ? -amount : event.key === 'ArrowRight' ? amount : 0),
          y: layer.y + (event.key === 'ArrowUp' ? -amount : event.key === 'ArrowDown' ? amount : 0),
        });
      }
      return;
    }
    if (event.key === 'Delete' || event.key === 'Backspace') { if (this.elementId()) { event.preventDefault(); this.remove(); } return; }
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    if (key === 'd' && this.elementId()) { event.preventDefault(); this.duplicate(); }
    else if (key === 'c' && this.elementId()) { this.copySelected(); }
    else if (key === 'v' && this.clipboard) { event.preventDefault(); this.paste(); }
    else if ((event.key === ']' || event.key === '[') && this.elementId()) { event.preventDefault(); this.moveLayer(this.elementId()!, event.key === ']' ? 1 : -1); }
  }

  @HostListener('document:pointerdown', ['$event']) outside(event: PointerEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.topbar-menu-wrap,.audit-pill')) this.closeMenu();
    if (!target.closest('.film-add-wrap')) this.recipePickerOpen.set(false);
    // El panel lateral y los menús de la barra trabajan sobre la capa elegida:
    // pulsar en ellos no debe soltarla (antes el panel saltaba a «Imágenes»).
    if (this.elementId() && !target.closest('.flyout,.float-bar,.tool-rail,.upper-canvas,.cutout-shell,.drawer,.cm-pop')) {
      this.closeSelection();
    }
  }

  @HostListener('window:resize') resized() { this.fit(); }

  fit(all = this.viewAll()) {
    const desk = this.desk?.nativeElement;
    if (!desk) return;
    const boards = (all ? this.slides : [this.slide() ?? this.slides[0]]).filter((s): s is SocialSlide => !!s?.scene);
    if (!boards.length) return;
    const maxWidth = Math.max(...boards.map(s => s.scene!.width));
    const maxHeight = Math.max(...boards.map(s => s.scene!.height));
    if (all) {
      const cols = Math.min(boards.length, desk.clientWidth >= 1200 ? 4 : desk.clientWidth >= 820 ? 3 : 2);
      const rows = Math.ceil(boards.length / cols);
      const wScale = (desk.clientWidth - 72 - (cols - 1) * 24) / (maxWidth * cols);
      const hScale = (desk.clientHeight - 96 - (rows - 1) * 32) / (maxHeight * rows);
      this.zoom.set(Math.max(0.14, Math.min(0.45, Math.max(wScale, 0.2), hScale > 0.16 ? Math.min(wScale, Math.max(hScale, 0.22)) : wScale)));
    } else {
      const width = (desk.clientWidth - 96) / maxWidth;
      const height = (desk.clientHeight - 136) / maxHeight;
      this.zoom.set(Math.max(0.12, Math.min(0.88, width, height)));
      // Ajuste fino: si aún sobra alto (marcos, cabecera, avisos), se baja el zoom lo justo para que no haya scroll.
      // Se mide solo cuando la lámina ya se dibujó con el zoom nuevo: si se mide
      // antes, aún tiene el tamaño anterior, parece que sobra muchísimo y el zoom
      // caía hasta el mínimo (12 %).
      const target = this.zoom();
      const tune = (tries: number) => {
        if (this.zoom() !== target) return;
        const board = desk.querySelector<HTMLElement>('.artboard poly-social-canvas');
        const drawn = board?.getBoundingClientRect().height ?? 0;
        if (Math.abs(drawn - target * maxHeight) > 2) {
          if (tries < 20) requestAnimationFrame(() => tune(tries + 1));
          return;
        }
        const over = desk.scrollHeight - desk.clientHeight;
        if (over > 0) this.zoom.set(Math.max(0.12, target - (over + 4) / maxHeight));
      };
      requestAnimationFrame(() => tune(0));
    }
    requestAnimationFrame(() => desk.scrollTo({ left: 0, top: 0 }));
  }

  zoomTo(value: number) {
    this.zoom.set(Math.max(0.1, Math.min(1.5, value)));
    requestAnimationFrame(() => requestAnimationFrame(() => this.placeToolbar()));
  }
  toggleView() {
    this.closeSelection();
    this.viewAll.update(value => !value);
    requestAnimationFrame(() => this.fit());
  }

  openPanel(value: WorkbenchPanel) {
    // En Arte IA no hay estilo ni composición que cambiar.
    if (this.fullAi && (value === 'design' || value === 'slide' || value === 'background' || value === 'templates')) { if (this.panel() === 'image') return; value = 'image'; }
    if (value === 'image' && this.panel() !== 'image') {
      this.openImagePrompt();
      requestAnimationFrame(() => this.fit());
      return;
    }
    if (value === 'slide' && this.panel() !== 'slide') {
      this.openSlide();
      requestAnimationFrame(() => this.fit());
      return;
    }
    if (value === 'layers') {
      this.panel.set(this.panel() === 'layers' ? null : 'layers');
      this.releaseDirectionPreview();
      requestAnimationFrame(() => this.fit());
      return;
    }
    if (value === 'element') {
      const current = this.element();
      if (current?.generation?.description) this.description = current.generation.description;
      this.panel.set('element');
      requestAnimationFrame(() => this.fit());
      return;
    }
    const opening = this.panel() !== value;
    this.panel.set(opening ? value : null);
    if (value === 'templates' && opening) this.scheduleTemplateThumbs();
    if ((value === 'text' || value === 'shapes') && opening) void ensureFonts([...new Set(TEXT_COMBOS.map(c => c.font))]).catch(() => undefined);
    if (value === 'design' && opening) {
      this.directionId = this.currentDirection();
      this.releaseDirectionPreview();
      this.scheduleDirectionThumbs();
    } else {
      this.releaseDirectionPreview();
    }
    requestAnimationFrame(() => this.fit());
  }

  collapsePanel() {
    this.panel.set(null);
    this.releaseDirectionPreview();
    requestAnimationFrame(() => this.fit());
  }

  setRenewMode(mode: 'text' | 'composition' | 'images') {
    this.renewMode = mode;
    if (mode === 'composition') {
      this.directionId = this.slideDirection;
      void this.refreshDirectionPreview();
    } else {
      this.releaseDirectionPreview();
    }
  }
  setSlideDirection(direction: SocialArtDirection) {
    this.slideDirection = direction;
    this.directionId = direction;
    void this.refreshDirectionPreview();
  }

  openImagePrompt() {
    this.closeSelection();
    this.description = '';
    this.imageTechnique = this.design.localTechnique ?? 'screenprint';
    this.panel.set('image');
    if (this.localMode && !this.availability()) void this.refreshStatus();
  }

  supportImages() { return this.slide()?.scene?.elements.filter(e => e.type === 'image' && e.role !== 'template' && e.role !== 'logo') ?? []; }
  imageLabel(element: SocialCanvasElement) {
    const prompt = element.generation?.description?.trim();
    if (prompt) return prompt.length > 48 ? prompt.slice(0, 45) + '…' : prompt;
    return element.role === 'plate' ? 'Imagen de fondo' : element.role === 'cutout' ? 'Objeto recortado' : element.role === 'custom-image' ? 'Imagen subida' : 'Capa de imagen';
  }
  selectImageLayer(id: string) {
    const layer = this.slide()?.scene?.elements.find(e => e.id === id);
    if (layer && this.locked(layer)) this.patchLayer(id, { locked: false });
    setTimeout(() => { this.canvas()?.select(id); this.openPanel('element'); }, 25);
  }

  async refreshStatus() {
    if (this.checking()) return;
    this.checking.set(true); this.availability.set(null);
    try { this.availability.set(await this.visuals.status()); }
    catch (e) {
      const message = e instanceof Error ? e.message : 'No se pudo comprobar la generación.';
      this.availability.set({ ready: false, busy: false, reason: message });
      this.error.set(message);
    } finally { this.checking.set(false); }
  }

  format(patch: Record<string, unknown>) { this.canvas()?.format(patch); }
  value(key: string, fallback: unknown) { return this.selectionStyle()[key] ?? (this.element() as unknown as Record<string, unknown> | undefined)?.[key] ?? fallback; }
  numberValue(key: string, fallback: number) { return Number(this.value(key, fallback)); }
  fontSizeLabel() { return Math.round(this.numberValue('fontSize', 32)); }

  adjustFontSize(delta: number) { const fontSize = Math.max(8, Math.min(360, Math.round(this.numberValue('fontSize', 32)) + delta)); this.format({ fontSize }); }
  toggle(key: 'fontWeight' | 'fontStyle' | 'underline') {
    const v = this.value(key, key === 'fontWeight' ? 400 : key === 'fontStyle' ? 'normal' : false);
    this.format({ [key]: key === 'fontWeight' ? (Number(v) >= 600 ? 400 : 700) : key === 'fontStyle' ? (v === 'italic' ? 'normal' : 'italic') : !v });
  }

  async addGeneratedImage() {
    const slide = this.slide(), description = this.description.trim();
    if (!slide?.scene || !description || this.busy()) return;
    const slideId = slide.id!, id = crypto.randomUUID(), sourceScene = slide.scene;
    if (sourceScene.artFrame && sourceScene.artFrame.height <= 0) {
      this.error.set('Esta lámina reserva el espacio para texto. Elige otra lámina para añadir una imagen.');
      return;
    }
    const mode = this.imageMode;
    const slot = mode === 'object'
      ? { x: Math.round(sourceScene.width / 2 - 220), y: Math.round(sourceScene.height / 2 - 220), width: 440, height: 440 }
      : (sourceScene.artFrame?.height ? sourceScene.artFrame : { x: 76, y: 760, width: 928, height: 420 });
    this.busy.set(true); this.error.set(''); this.progress.set({ done: 0, total: 1 });
    this.controller = new AbortController();
    try {
      const generated = await this.visuals.image({
        slideId, elementId: id,
        prompt: this.imagePrompt(slide, description),
        description, mode,
        aspectRatio: this.imageAspectRatio(slot.width, slot.height),
      }, stage => this.stage.set(stage), this.controller.signal);
      const current = this.slides.find(item => item.id === slideId);
      if (!current?.scene) throw new Error('La lámina ya no existe. La imagen se conservó en la biblioteca.');
      const area = mode === 'object' ? slot : (current.scene.artFrame?.height ? current.scene.artFrame : { x: 76, y: 760, width: 928, height: 420 });
      const layer: SocialCanvasElement = {
        id, type: 'image', role: 'generated',
        name: mode === 'object' ? 'Recorte IA' : 'Imagen IA',
        x: area.x, y: area.y, width: area.width, height: area.height,
        imageFit: 'contain',
        ...(mode === 'object' ? { shadow: { color: 'rgba(20,16,12,0.28)', blur: 32, offsetX: 0, offsetY: 18 } } : {}),
        ...generated,
      };
      this.activeSlide.set(slideId);
      const nextScene = mode === 'object' ? bringLayerToFront(insertLayerBeforeText(current.scene, layer), id) : insertLayerBeforeText(current.scene, layer);
      this.emit(current, nextScene);
      this.elementId.set(id);
      this.notice.set(mode === 'object' ? 'Recorte añadido y guardado en la galería pública.' : 'Imagen añadida y guardada en la galería pública.');
      this.progress.set({ done: 1, total: 1 });
      // Publicar automáticamente en la galería pública para que cualquiera pueda buscarlo y reutilizarlo.
      const assetRef = generated.assetPath ?? generated.localAssetId;
      if (assetRef) {
        void this.resolveAsset(assetRef)
          .then(url => fetch(url))
          .then(r => r.blob())
          .then(blob => this.publicAssets.publish({
            blob,
            title: description.slice(0, 64),
            prompt: description,
            kind: mode === 'object' ? 'cutout' : 'illustration',
            style: this.imageStyleCards.find(c => c.id === this.imageTechnique)?.label ?? this.imageTechnique,
          }))
          .catch(() => undefined);
      }
      setTimeout(() => this.canvas()?.select(id), 80);
    } catch (e) { this.fail(e); }
    finally { this.busy.set(false); this.stage.set(''); }
  }

  updateSlideDraft(patch: Partial<SocialSlide>) {
    const draft = this.slideDraft();
    if (!draft) return;
    this.slideDraft.set({ ...draft, slide: { ...draft.slide, ...patch } });
  }

  async upload(event: Event) {
    const input = event.target as HTMLInputElement, file = input.files?.[0], slide = this.slide() ?? this.slides[0];
    if (!file || !slide?.scene) return;
    try {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
        throw new Error('Usa PNG, JPG o WebP de menos de 8 MB.');
      }
      const asset = await this.visuals.store(file, file.name);
      if (!this.slides.includes(slide)) return;
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 560 / bitmap.width, 520 / bitmap.height);
      const width = Math.round(bitmap.width * scale), height = Math.round(bitmap.height * scale);
      bitmap.close();
      const id = crypto.randomUUID();
      this.emit(slide, insertLayerBeforeText(slide.scene, {
        id, type: 'image', role: 'custom-image', name: file.name.replace(/\.(png|jpe?g|webp)$/i, '').slice(0, 32) || 'Imagen subida',
        x: Math.round((slide.scene.width - width) / 2), y: Math.round((slide.scene.height - height) / 2),
        width, height, imageFit: 'contain', ...asset,
      }));
      setTimeout(() => this.canvas()?.select(id), 60);
    } catch (e) { this.fail(e); }
    finally { input.value = ''; }
  }

  patchElement(patch: Partial<SocialCanvasElement>) {
    const slide = this.slide(), element = this.element();
    if (!slide?.scene || !element) return;
    this.emit(slide, { ...slide.scene, elements: slide.scene.elements.map(e => e.id === element.id ? { ...e, ...patch } : e) });
  }
  duplicate() {
    const slide = this.slide(), element = this.element();
    if (!slide?.scene || !element) return;
    const copy = { ...structuredClone(element), id: crypto.randomUUID(), x: element.x + 32, y: element.y + 32 };
    this.emit(slide, { ...slide.scene, elements: [...slide.scene.elements, copy] });
    setTimeout(() => this.canvas()?.select(copy.id), 40);
  }
  remove() {
    const slide = this.slide(), element = this.element();
    if (!slide?.scene || !element) return;
    if (this.busy()) this.cancel();
    this.emit(slide, { ...slide.scene, elements: slide.scene.elements.filter(e => e.id !== element.id) });
    this.closeSelection();
  }
  background(color: string) {
    const slide = this.slide();
    if (!slide?.scene) return;
    this.emit(slide, {
      ...slide.scene, background: color,
      elements: slide.scene.elements.map(e => e.type === 'rect' && e.width === slide.scene!.width && e.height === slide.scene!.height ? { ...e, fill: color } : e),
    });
  }
  palette() {
    const p = socialPalette({ design: this.design });
    return this.design.localPalette ?? [p.ink, p.accent, p.background];
  }
  private imageAspectRatio(width: number, height: number) { return Math.max(0.5, Math.min(2.5, width / Math.max(1, height))); }
  private imagePrompt(slide: SocialSlide, description: string): LocalVisualPrompt {
    return {
      scene: this.context(slide).slice(0, 1000),
      objects: [description.slice(0, 500)],
      relation: 'Una imagen de apoyo para esta lámina; no diseñes una publicación completa.',
      composition: 'Un sujeto principal claro, completo y fácil de reconocer, centrado y sin elementos que toquen los bordes.',
      light: 'Iluminación clara y uniforme, con contraste suficiente para distinguir el sujeto.',
      technique: this.imageTechnique,
      palette: this.palette(),
      mood: 'Editorial, didáctico y preciso.',
    };
  }
  setPalette(value: string, index: number) {
    const palette = [...this.palette()];
    palette[index] = value;
    this.designChanged.emit({ localPalette: palette });
  }
  directionLabel() { return this.directions.find(direction => direction.id === this.directionId)?.label ?? 'Estilo visual'; }

  async refreshDirectionPreview() {
    const revision = ++this.directionPreviewRevision;
    const slide = this.slide();
    if (!slide?.scene) { this.directionPreview.set({ state: 'idle' }); return; }
    this.directionPreview.set({ state: 'loading' });
    try {
      await new Promise<void>(resolve => setTimeout(resolve, 110));
      if (revision !== this.directionPreviewRevision) return;
      const index = this.slides.findIndex(item => item.id === slide.id);
      const previewSlide = recomposeSlide(slide, index, this.slides.length, socialPalette({ design: this.design }), this.directionId, this.slides, this.design.brand);
      const blob = await renderSocialScene(previewSlide, this.resolveAsset);
      if (revision !== this.directionPreviewRevision) return;
      const url = URL.createObjectURL(blob);
      if (this.directionPreviewUrl) URL.revokeObjectURL(this.directionPreviewUrl);
      this.directionPreviewUrl = url;
      this.directionPreview.set({ state: 'ready', url });
    } catch {
      if (revision === this.directionPreviewRevision) this.directionPreview.set({ state: 'error' });
    }
  }
  private releaseDirectionPreview() {
    this.directionPreviewRevision++;
    if (this.directionPreviewUrl) URL.revokeObjectURL(this.directionPreviewUrl);
    this.directionPreviewUrl = undefined;
    this.directionPreview.set({ state: 'idle' });
  }

  applyDirection(scope: 'current' | 'all') {
    if (this.busy()) return;
    const selected = this.slide(), targets = scope === 'all' ? this.slides : selected ? [selected] : [];
    if (!targets.length) return;
    this.designChanged.emit({ direction: this.directionId });
    for (const slide of targets) {
      const index = this.slides.findIndex(item => item.id === slide.id);
      if (slide.scene) this.emit(slide, recomposeSlide(slide, index, this.slides.length, socialPalette({ design: this.design }), this.directionId, this.slides, this.design.brand));
    }
    this.closeSelection();
    this.releaseDirectionPreview();
    this.notice.set(scope === 'all' ? 'Estilo aplicado a todo el carrusel. ⌘Z para deshacer.' : 'Estilo aplicado a esta lámina. ⌘Z para deshacer.');
  }

  chooseSlide(id: string) {
    const keepPanel = this.panel();
    this.closeSelection();
    this.activeSlide.set(id);
    if (keepPanel && keepPanel !== 'element') {
      this.panel.set(keepPanel);
      if (keepPanel === 'design') { this.scheduleDirectionThumbs(); this.scheduleStylePreviews(); }
    } else if (keepPanel === 'element') {
      this.panel.set('image');
    }
    requestAnimationFrame(() => {
      if (this.viewAll()) document.getElementById('slide-' + id)?.scrollIntoView({ block: 'nearest', inline: 'center' });
      else this.fit(false);
    });
  }

  stepSlide(delta: number) {
    const index = this.slides.findIndex(s => s.id === this.activeSlide());
    const next = this.slides[Math.max(0, Math.min(this.slides.length - 1, index + delta))];
    if (next?.id) this.chooseSlide(next.id);
  }

  openSlide() {
    this.closeSelection();
    this.slideDirection = this.slide()?.scene?.direction ?? this.design.direction ?? 'grid-stickers';
    this.directionId = this.slideDirection;
    this.renewMode = 'text';
    this.slideDraft.set(null);
    this.panel.set('slide');
  }
  actOnSlide(action: 'duplicate' | 'remove' | 'previous' | 'next') {
    const slide = this.slide();
    if (!slide?.id) return;
    this.cancel();
    this.closeSelection();
    this.slideAction.emit({ slideId: slide.id, action });
  }
  recomposeCurrent() {
    const slide = this.slide(), index = this.slides.findIndex(s => s.id === slide?.id);
    if (!slide?.scene || this.busy()) return;
    this.closeSelection();
    this.emit(slide, recomposeSlide(slide, index, this.slides.length, socialPalette({ design: this.design }), this.slideDirection, this.slides, this.design.brand));
    this.notice.set('Composición renovada en esta lámina.');
  }

  generatedImages() { return this.slide()?.scene?.elements.filter(e => e.type === 'image' && e.generation) ?? []; }
  pendingImageCount() { return this.imagePending.get(this.activeSlide())?.length ?? 0; }

  async regenerateSlideImages() {
    const slide = this.slide();
    if (!slide?.scene || this.busy()) return;
    const all = this.generatedImages(), pending = this.imagePending.get(slide.id!);
    const targets = pending?.length ? all.filter(e => pending.includes(e.id)) : all;
    if (!targets.length) return;
    this.imagePending.set(slide.id!, targets.map(e => e.id));
    const slideId = slide.id!, context = this.context(slide);
    this.busy.set(true); this.error.set('');
    this.controller = new AbortController();
    this.progress.set({ done: 0, total: targets.length });
    try {
      for (const original of targets) {
        this.controller.signal.throwIfAborted();
        const id = original.id;
        try {
          const generated = await this.visuals.image({
            slideId, elementId: id,
            prompt: { ...original.generation!.prompt, palette: this.palette() },
            description: original.generation!.description,
            mode: original.generation!.mode ?? (original.generation!.width === original.generation!.height ? 'object' : 'illustration'),
            aspectRatio: this.imageAspectRatio(original.generation!.width, original.generation!.height),
          }, stage => this.stage.set(stage), this.controller.signal);
          const owner = this.slides.find(s => s.id === slideId), current = owner?.scene?.elements.find(e => e.id === id);
          if (!owner?.scene || !current || assetReference(current) !== assetReference(original) || JSON.stringify(current.generation?.prompt) !== JSON.stringify(original.generation!.prompt) || current.generation?.description !== original.generation!.description || this.context(owner) !== context) {
            throw new Error('La lámina cambió; el resultado quedó en la biblioteca y conservamos tus ediciones.');
          }
          this.emit(owner, { ...owner.scene, elements: owner.scene.elements.map(e => e.id === id ? { ...e, ...generated } : e) });
          this.imagePending.set(slideId, (this.imagePending.get(slideId) ?? []).filter(target => target !== id));
          this.progress.update(p => ({ ...p, done: p.done + 1 }));
        } catch (e) {
          if (this.controller.signal.aborted) throw e;
          this.error.set(e instanceof Error ? e.message : 'No se pudo renovar una imagen.');
        }
      }
      this.notice.set(`${this.progress().done} de ${targets.length} imágenes renovadas.`);
    } catch (e) { this.fail(e); }
    finally { this.busy.set(false); this.stage.set(''); }
  }

  async regenerateSlide() {
    const slide = this.slide();
    if (!slide?.scene || this.busy()) return;
    const slideId = slide.id!, revision = this.sceneRevisions.get(slideId) ?? 0;
    this.busy.set(true); this.error.set(''); this.stage.set('preparar'); this.progress.set({ done: 0, total: 0 });
    this.controller = new AbortController();
    this.slideDraft.set(null);
    try {
      const result = await this.visuals.draft<{ slides: SocialSlide[] }>('carousel', {
        format: 'single',
        currentSlide: { heading: slide.heading, body: slide.body, kicker: slide.kicker, type: slide.type },
        dossier: this.dossier,
        slides: this.slides.map(s => ({ heading: s.heading, body: s.body })),
        instruction: this.slideInstruction,
      }, this.controller.signal);
      const candidate = result.slides?.[0];
      if (!candidate?.heading?.trim() || !candidate.body?.trim()) throw new Error('La nueva versión está incompleta.');
      if (!this.slides.some(s => s.id === slideId) || (this.sceneRevisions.get(slideId) ?? 0) !== revision) {
        throw new Error('La lámina cambió durante la generación. Conservamos tu edición.');
      }
      this.slideDraft.set({ slideId, revision, slide: { ...slide, ...candidate, id: slideId, type: slide.type } });
    } catch (e) { this.fail(e); }
    finally { this.busy.set(false); this.stage.set(''); }
  }

  applySlideDraft() {
    const draft = this.slideDraft();
    if (!draft) return;
    const index = this.slides.findIndex(s => s.id === draft.slideId), slide = this.slides[index];
    if (!slide || (this.sceneRevisions.get(draft.slideId) ?? 0) !== draft.revision) {
      this.error.set('La lámina cambió. Genera otra propuesta para conservar tus ediciones.');
      return;
    }
    this.emit(slide, recomposeSlide(withSlideText(slide, { heading: draft.slide.heading, body: draft.slide.body, kicker: draft.slide.kicker }), index, this.slides.length, socialPalette({ design: this.design }), this.slideDirection, this.slides, this.design.brand));
    this.slideDraft.set(null); this.panel.set(null);
    this.notice.set('Nueva redacción aplicada. Puedes deshacer con ⌘Z.');
  }

  private context(slide = this.slide()) {
    return [slide?.heading, slide?.body, ...(slide?.scene?.elements.filter(e => e.type === 'text').map(e => e.text) ?? [])].filter(Boolean).join('\n');
  }

  stageLabel() {
    return this.stage() === 'dibujar' ? (this.localMode ? 'Dibujando con Klein' : 'Generando imagen con IA')
      : this.stage() === 'recortar' ? 'Recortando fondo'
      : this.stage() === 'guardar' ? (this.localMode ? 'Guardando en este navegador' : 'Guardando en tu biblioteca')
      : 'Preparando…';
  }

  async regenerate() {
    const slide = this.slide(), element = this.element();
    if (!slide?.scene || element?.type !== 'image' || this.busy()) return;
    const slideId = slide.id!, id = element.id;
    this.progress.set({ done: 0, total: 1 });
    this.busy.set(true); this.error.set('');
    this.controller = new AbortController();
    try {
      const description = this.description.trim() || element.generation?.description.trim() || '';
      if (!description) throw new Error('Describe la imagen que quieres generar.');
      const previousAsset = assetReference(element), previousDataUrl = element.dataUrl, previousPrompt = JSON.stringify(element.generation?.prompt), previousDescription = element.generation?.description;
      const prompt = { ...(element.generation?.prompt ?? this.imagePrompt(slide, description)), objects: [description.slice(0, 500)], technique: element.generation?.prompt.technique ?? this.imageTechnique, palette: this.palette() };
      const generated = await this.visuals.image({
        slideId, elementId: id, prompt, description,
        mode: element.generation?.mode ?? (element.height > element.width * 1.1 ? 'illustration' : 'object'),
        aspectRatio: this.imageAspectRatio(element.width, element.height),
      }, stage => this.stage.set(stage), this.controller.signal);
      const targetSlide = this.slides.find(s => s.id === slideId), target = targetSlide?.scene?.elements.find(e => e.id === id);
      if (!targetSlide?.scene || !target || target.type !== 'image' || assetReference(target) !== previousAsset || target.dataUrl !== previousDataUrl || JSON.stringify(target.generation?.prompt) !== previousPrompt || target.generation?.description !== previousDescription) {
        throw new Error('La imagen cambió o fue eliminada. El resultado quedó en la biblioteca.');
      }
      const replacement = { ...target, ...generated, imageFit: 'contain' as const, dataUrl: undefined };
      this.emit(targetSlide, { ...targetSlide.scene, elements: targetSlide.scene.elements.map(e => e.id === id ? replacement : e) });
      this.progress.set({ done: 1, total: 1 });
      this.notice.set('Imagen regenerada conservando su posición y escala.');
    } catch (e) { this.fail(e); }
    finally { this.busy.set(false); this.stage.set(''); }
  }

  async reviewCutout() {
    const element = this.element(), slide = this.slide();
    if (!element?.generation || !slide || this.busy()) return;
    this.busy.set(true); this.error.set('');
    try {
      const controller = this.reviewAbort = new AbortController();
      const reviewed = await this.visuals.review(element, slide.id!, controller.signal);
      const current = this.slides.find(s => s.id === slide.id)?.scene?.elements.find(e => e.id === element.id);
      if (!current || assetReference(current) !== assetReference(element)) { reviewed.release(); throw new Error('La capa cambió durante la apertura.'); }
      this.reviewTarget = { slideId: slide.id!, elementId: element.id, assetId: assetReference(element) };
      this.reviewLockRelease = reviewed.release;
      this.review.set(reviewed.source);
    } catch (e) { this.fail(e); this.busy.set(false); }
  }

  async saveCutout(event: CutoutSaveEvent) {
    try {
      const target = this.reviewTarget;
      if (!target) return;
      const result = await this.visuals.saveCutout(event);
      if (this.reviewTarget !== target || !this.review()) { this.notice.set('Recorte guardado en la biblioteca; la revisión ya se cerró.'); return; }
      if (!event.replace) { this.notice.set('Recorte guardado en la biblioteca.'); this.closeReview(); return; }
      const slide = this.slides.find(s => s.id === target.slideId), element = slide?.scene?.elements.find(e => e.id === target.elementId);
      if (!slide?.scene || !element?.generation || assetReference(element) !== target.assetId) throw new Error('La capa cambió; el recorte se conservó en la biblioteca.');
      this.emit(slide, {
        ...slide.scene,
        elements: slide.scene.elements.map(e => e.id === element.id ? {
          ...e, ...result.image,
          generation: { ...element.generation!, maskAssetId: result.mask.localAssetId, maskAssetPath: result.mask.assetPath, cutoutStyle: { outlineColor: event.outlineColor, outlineWidth: event.outlineWidth, shadowBlur: event.shadowBlur }, cutoutFailed: false, cutoutError: undefined },
        } : e),
      });
      this.closeReview();
    } catch (e) { this.fail(e); }
  }

  closeReview() {
    this.reviewTarget = undefined;
    this.review.set(null);
    this.reviewLockRelease?.();
    this.reviewLockRelease = undefined;
    this.reviewAbort?.abort();
    this.busy.set(false);
  }
  cancel() { this.controller?.abort(); this.reviewAbort?.abort(); this.closeReview(); }
  private fail(error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') { this.notice.set('Cancelado. Los cambios terminados se conservaron.'); return; }
    this.error.set(error instanceof Error ? error.message : 'No se pudo completar la acción.');
  }
  ngOnDestroy() {
    this.cancel();
    this.layout?.disconnect();
    this.releaseDirectionPreview();
    clearTimeout(this.thumbTimer);
    clearTimeout(this.directionThumbsTimer);
    this.directionThumbsRun++;
    for (const url of [...Object.values(this.thumbs()), ...Object.values(this.directionThumbs())]) URL.revokeObjectURL(url);
  }
}
