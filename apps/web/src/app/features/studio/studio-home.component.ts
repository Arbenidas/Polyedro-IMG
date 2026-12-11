import { DatePipe } from "@angular/common";
import { Component, OnDestroy, OnInit, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import type { EditorialOutput } from "@polyedro/contracts";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { IconComponent } from "../../shared/icon.component";
import { RemoteAssetService } from "../editor/remote-asset.service";
import { LocalVisualsService } from "../workspace/local-visuals.service";
import { renderSocialScene } from "../workspace/social-canvas";
import { WorkspaceService } from "../workspace/workspace.service";
import { ensureFonts, sceneFamilies } from "./director-compose";
import { OpenAiImagesService } from "./openai-images.service";
import { COLOR_PALETTE_PRESETS, SavedCompositionsService, type ColorPalettePreset, type SavedComposition } from "./saved-compositions.service";
import { CAROUSEL_STYLES, StudioService, styleReferenceImageFor, type IdeaFormat, type StudioStyleId } from "./studio.service";

type Usage = { images: number; ideas: number; limits: { images: number; ideas: number } };
export type CreationApproach = "editorial" | "full-ai";

/** Mensajes mientras GPT investiga y escribe: el proceso real tarda 30–90 s. */
const STAGES = {
  research: ["Investigando en la web…", "Reuniendo datos y referencias visuales…", "Eligiendo el ángulo…"],
  direct: ["Definiendo el concepto visual…", "Eligiendo paleta y tipografías…", "Componiendo cada lámina…", "Dirigiendo las imágenes…"],
  compose: ["Armando las capas…"],
};
const EXAMPLES = [
  "API REST vs MCP: por qué cambia cómo conectamos servicios",
  "Supabase vs Firebase: cuál conviene para tu proyecto",
  "5 errores comunes al pedir un préstamo",
];

@Component({
  selector: "poly-studio-home",
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe, AppHeaderComponent, IconComponent],
  templateUrl: "./studio-home.component.html",
  styleUrls: ["../workspace/workspace.css", "./studio-home.component.css"],
})
export class StudioHomeComponent implements OnInit, OnDestroy {
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "local-brand";
  readonly pieces = signal<EditorialOutput[]>([]);
  readonly thumbs = signal<Record<string, string>>({});
  readonly loading = signal(true);
  readonly error = signal("");
  readonly busy = signal(false);
  readonly stage = signal(STAGES.research[0]!);
  readonly usage = signal<Usage | null>(null);
  readonly styles = CAROUSEL_STYLES;
  readonly colorPresets = COLOR_PALETTE_PRESETS;
  readonly examples = EXAMPLES;
  readonly compositions = signal<SavedComposition[]>([]);
  readonly visualTab = signal<"styles" | "saved">("styles");
  readonly activeComposition = signal<SavedComposition | null>(null);
  readonly savedToast = signal("");
  idea = "";
  format: IdeaFormat = "carousel";
  approach: CreationApproach = "full-ai";
  style: StudioStyleId | "" = "";
  colorPresetId: string = "auto";
  palette = { primary: "#171613", secondary: "#E85527", tertiary: "#F7DF64" };
  private controller?: AbortController;
  private ticker?: ReturnType<typeof setInterval>;
  private destroyed = false;
  private readonly assetCache = new Map<string, Promise<string>>();
  private readonly thumbUrls: string[] = [];

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly workspace: WorkspaceService,
    private readonly studio: StudioService,
    private readonly openai: OpenAiImagesService,
    private readonly assets: RemoteAssetService,
    private readonly localVisuals: LocalVisualsService,
    private readonly savedCompositions: SavedCompositionsService,
  ) {}

  async ngOnInit() {
    void this.openai.invoke<Usage>({ operation: "usage" }).then(usage => this.usage.set(usage)).catch(() => undefined);
    void this.savedCompositions.list(this.brandId).then(list => this.compositions.set(list)).catch(() => undefined);
    try {
      const list = await this.workspace.socialGalleryOutputs(this.brandId, 24);
      this.pieces.set(list);
      void this.renderGalleryThumbs(list);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo cargar la galería.");
    } finally {
      this.loading.set(false);
    }
  }

  ngOnDestroy() {
    this.destroyed = true;
    this.controller?.abort();
    clearInterval(this.ticker);
    for (const url of this.thumbUrls) URL.revokeObjectURL(url);
  }

  ideasLeft() { const u = this.usage(); return u ? Math.max(0, u.limits.ideas - u.ideas) : null; }

  selectedStyleLabel(): string {
    const comp = this.activeComposition();
    if (comp) return comp.name;
    return this.styles.find(s => s.id === this.style)?.label ?? "Automático";
  }

  chooseStyle(id: StudioStyleId | "") {
    this.style = id;
    this.activeComposition.set(null);
  }

  chooseColorPreset(preset: ColorPalettePreset | "auto") {
    if (preset === "auto") {
      this.colorPresetId = "auto";
      return;
    }
    this.colorPresetId = preset.id;
    this.palette = { ...preset.palette };
  }

  onCustomColorChange() {
    this.colorPresetId = "custom";
  }

  applyComposition(comp: SavedComposition) {
    this.activeComposition.set(comp);
    this.format = comp.format;
    this.approach = comp.approach;
    this.style = comp.style ?? "";
    if (comp.palette) {
      this.palette = { primary: comp.palette.primary, secondary: comp.palette.secondary, tertiary: comp.palette.tertiary };
      this.colorPresetId = "custom";
    } else {
      this.colorPresetId = "auto";
    }
  }

  clearComposition() {
    this.activeComposition.set(null);
  }

  async saveCurrentPreset() {
    const styleLabel = this.styles.find(s => s.id === this.style)?.label ?? "Automático";
    const colorLabel = this.colorPresetId === "auto"
      ? "colores del estilo"
      : this.colorPresets.find(p => p.id === this.colorPresetId)?.label ?? "paleta propia";
    const name = `${styleLabel} · ${colorLabel}`;
    const refUrl = styleReferenceImageFor(this.style || undefined);
    const saved = await this.savedCompositions.save({
      brandId: this.brandId,
      name,
      format: this.format,
      approach: this.approach,
      ...(this.style ? { style: this.style } : {}),
      ...(this.colorPresetId !== "auto" ? { palette: { ...this.palette } } : {}),
      ...(refUrl ? { thumbnailDataUrl: refUrl } : {}),
    });
    this.compositions.update(list => [saved, ...list]);
    this.savedToast.set(`Composición «${name}» guardada`);
    setTimeout(() => this.savedToast.set(""), 3000);
  }

  async deleteComposition(id: string, event: Event) {
    event.stopPropagation();
    await this.savedCompositions.remove(id);
    this.compositions.update(list => list.filter(c => c.id !== id));
    if (this.activeComposition()?.id === id) this.activeComposition.set(null);
  }

  slideCount(piece: EditorialOutput): number {
    return piece.content?.slides?.length ?? 1;
  }

  coverBg(piece: EditorialOutput): string {
    return piece.content?.slides?.[0]?.scene?.background || "#22211e";
  }

  coverHeading(piece: EditorialOutput): string {
    return piece.content?.slides?.[0]?.heading || piece.title || "Sin título";
  }

  private readonly resolveAsset = async (path: string) => {
    if (path.startsWith("local:")) return this.localVisuals.resolve(path.slice(6));
    if (!this.assetCache.has(path)) {
      this.assetCache.set(path, (async () => {
        const { data, error } = await this.assets.signedUrl(path);
        if (error || !data?.signedUrl) throw error ?? new Error("No se pudo abrir la imagen.");
        const response = await fetch(data.signedUrl);
        if (!response.ok) throw new Error("No se pudo descargar la imagen.");
        const blob = await response.blob();
        return await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
      })().catch(err => { this.assetCache.delete(path); throw err; }));
    }
    return this.assetCache.get(path)!;
  };

  private async renderGalleryThumbs(list: EditorialOutput[]) {
    for (const piece of list) {
      if (this.destroyed) return;
      const scene = piece.content?.slides?.[0]?.scene;
      if (!scene) continue;
      try {
        await ensureFonts(sceneFamilies([scene])).catch(() => undefined);
        const blob = await renderSocialScene(scene, this.resolveAsset, 0.32);
        if (this.destroyed) return;
        const url = URL.createObjectURL(blob);
        this.thumbUrls.push(url);
        this.thumbs.update(prev => ({ ...prev, [piece.id]: url }));
      } catch {
        // Conserva la vista previa tipográfica de respaldo si una escena no se puede rasterizar.
      }
    }
  }

  async generate() {
    const idea = this.idea.trim();
    if (this.busy() || idea.length < 4) return;
    this.busy.set(true);
    this.error.set("");
    let phase: keyof typeof STAGES = "research", step = 0;
    this.stage.set(STAGES.research[0]!);
    this.ticker = setInterval(() => { const list = STAGES[phase]; this.stage.set(list[Math.min(++step, list.length - 1)]!); }, 9_000);
    this.controller = new AbortController();
    try {
      const comp = this.activeComposition();
      const customPalette = this.colorPresetId !== "auto" ? this.palette : undefined;
      const output = await this.studio.createFromIdea(this.brandId, {
        idea,
        format: this.format,
        approach: this.approach,
        ...(this.style ? { style: this.style } : {}),
        ...(customPalette ? { palette: customPalette } : {}),
        ...(comp?.thumbnailDataUrl ? { referenceImageUrl: comp.thumbnailDataUrl } : {}),
        ...(comp?.imageStyle ? { instruction: `Mantén fielmente la composición visual, ritmo y estética de la pieza guardada «${comp.name}»: ${comp.imageStyle}` } : {}),
      }, this.controller.signal, next => { phase = next; step = 0; this.stage.set(STAGES[next][0]!); });
      await this.router.navigate(["/brands", this.brandId, "outputs", output.id]);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) this.error.set(e instanceof Error ? e.message : "No se pudo crear la pieza.");
    } finally {
      clearInterval(this.ticker);
      this.busy.set(false);
      this.controller = undefined;
    }
  }

  cancel() { this.controller?.abort(); }
}
