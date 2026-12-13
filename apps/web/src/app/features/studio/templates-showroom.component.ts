import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, computed, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { CollageBackdropComponent } from "../../shared/collage-backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { HeadlineDirective, MagnetDirective } from "../../shared/motion";
import { COLLAGE_CATEGORIES, COLLAGE_TEMPLATES, TemplateThumbCache, searchCollageTemplates, type CollageTemplate, type CollageTemplateCategory } from "../workspace/collage-templates";
import { renderSocialScene } from "../workspace/social-canvas";
import { StudioService } from "./studio.service";
import { ensureFonts, sceneFamilies } from "./director-compose";

/** Escena de la plantilla con sus fuentes ya cargadas (algunas vienen de Google Fonts). */
async function readyScene(t: CollageTemplate) {
  const scene = t.build();
  await ensureFonts(sceneFamilies([scene])).catch(() => undefined);
  return scene;
}

const noAsset = async (path: string) => path;

/** Showroom: todas las plantillas por capas, para verlas y empezar una pieza con una. */
@Component({
  selector: "poly-templates-showroom",
  standalone: true,
  imports: [AppHeaderComponent, CollageBackdropComponent, IconComponent, HeadlineDirective, MagnetDirective],
  templateUrl: "./templates-showroom.component.html",
  styleUrls: ["../workspace/workspace.css", "./templates-showroom.component.css"],
})
export class TemplatesShowroomComponent implements OnInit, OnDestroy {
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "local-brand";
  readonly categories = COLLAGE_CATEGORIES;
  readonly total = COLLAGE_TEMPLATES.length;
  readonly category = signal<CollageTemplateCategory | "all">("all");
  readonly query = signal("");
  readonly shown = computed(() => searchCollageTemplates(this.query(), this.category()));
  readonly thumbs = signal<Record<string, string>>(Object.fromEntries(this.cache.small));
  readonly open = signal<CollageTemplate | null>(null);
  readonly openImage = signal("");
  readonly creating = signal(false);
  readonly error = signal("");
  @ViewChild("viewer") viewer?: ElementRef<HTMLDialogElement>;

  private run = 0;
  private destroyed = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly studio: StudioService,
    private readonly cache: TemplateThumbCache,
  ) {}

  ngOnInit() { void this.renderThumbs(); }
  ngOnDestroy() { this.destroyed = true; }

  count(id: CollageTemplateCategory) { return COLLAGE_TEMPLATES.filter(t => t.category === id).length; }
  categoryLabel(id: CollageTemplateCategory) { return COLLAGE_CATEGORIES.find(c => c.id === id)?.label ?? ""; }
  layerCount(t: CollageTemplate) { return t.build().elements.length - 1; }

  setCategory(value: CollageTemplateCategory | "all") { this.category.set(value); void this.renderThumbs(); }
  setQuery(value: string) { this.query.set(value); void this.renderThumbs(); }

  /** Dibuja las miniaturas de lo que se ve, de dos en dos. */
  private async renderThumbs() {
    const run = ++this.run;
    const queue = this.shown().filter(t => !this.cache.small.has(t.id));
    const worker = async () => {
      while (queue.length) {
        if (run !== this.run || this.destroyed) return;
        const t = queue.shift()!;
        try {
          const blob = await renderSocialScene(await readyScene(t), noAsset, 0.34);
          const url = URL.createObjectURL(blob);
          this.cache.small.set(t.id, url);
          this.thumbs.update(m => ({ ...m, [t.id]: url }));
        } catch (e) { console.warn("Plantilla sin miniatura", t.id, e); }
      }
    };
    await Promise.all([worker(), worker()]);
  }

  async show(t: CollageTemplate) {
    this.open.set(t);
    this.error.set("");
    this.openImage.set(this.cache.large.get(t.id) ?? this.thumbs()[t.id] ?? "");
    if (!this.viewer?.nativeElement.open) this.viewer?.nativeElement.showModal();
    if (!this.cache.large.has(t.id)) {
      try {
        const url = URL.createObjectURL(await renderSocialScene(await readyScene(t), noAsset, 0.75));
        this.cache.large.set(t.id, url);
        if (this.open()?.id === t.id) this.openImage.set(url);
      } catch { /* se queda la miniatura */ }
    }
  }

  close() { this.viewer?.nativeElement.close(); this.open.set(null); }

  step(delta: number) {
    const list = this.shown();
    const current = this.open();
    if (!current || !list.length) return;
    const i = list.findIndex(t => t.id === current.id);
    void this.show(list[(i + delta + list.length) % list.length]!);
  }

  @HostListener("document:keydown", ["$event"]) keys(e: KeyboardEvent) {
    if (!this.open()) return;
    if (e.key === "ArrowRight") { e.preventDefault(); this.step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); this.step(-1); }
  }

  /** Crea una pieza nueva con la plantilla y la abre en el editor. */
  async use(t: CollageTemplate) {
    if (this.creating()) return;
    this.creating.set(true);
    this.error.set("");
    try {
      const output = await this.studio.createFromScene(this.brandId, t.name, t.build());
      this.viewer?.nativeElement.close();
      await this.router.navigate(["/brands", this.brandId, "outputs", output.id]);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo crear la pieza.");
    } finally {
      this.creating.set(false);
    }
  }
}
