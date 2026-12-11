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
import { CAROUSEL_STYLES, StudioService, type IdeaFormat, type StudioStyleId } from "./studio.service";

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
  "Supabase, Firebase o una BD convencional: cuál elegir",
  "5 errores comunes al pedir un préstamo",
  "Pomodoro vs. time blocking: cuál te conviene",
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
  readonly examples = EXAMPLES;
  idea = "";
  format: IdeaFormat = "carousel";
  approach: CreationApproach = "full-ai";
  style: StudioStyleId | "" = "";
  ownColors = false;
  palette = { primary: "#171613", secondary: "#e85527", tertiary: "#f2c94c" };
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
  ) {}

  async ngOnInit() {
    void this.openai.invoke<Usage>({ operation: "usage" }).then(usage => this.usage.set(usage)).catch(() => undefined);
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
    return this.styles.find(s => s.id === this.style)?.label ?? "Automático";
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
      const output = await this.studio.createFromIdea(this.brandId, {
        idea, format: this.format, approach: this.approach, ...(this.style ? { style: this.style } : {}), ...(this.ownColors ? { palette: this.palette } : {}),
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
