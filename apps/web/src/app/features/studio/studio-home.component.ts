import { DatePipe } from "@angular/common";
import { Component, OnDestroy, OnInit, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import type { CarouselStyleId } from "@polyedro/contracts";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { WorkspaceService, type OutputSummary } from "../workspace/workspace.service";
import { OpenAiImagesService } from "./openai-images.service";
import { CAROUSEL_STYLES, StudioService, type IdeaFormat } from "./studio.service";

type Usage = { images: number; ideas: number; limits: { images: number; ideas: number } };

/** Mensajes mientras GPT investiga y escribe: el proceso real tarda 30–90 s. */
const STAGES = {
  research: ["Investigando en la web…", "Reuniendo datos y referencias visuales…", "Eligiendo el ángulo…"],
  direct: ["Definiendo el concepto visual…", "Eligiendo paleta y tipografías…", "Componiendo cada lámina…", "Dirigiendo las imágenes…"],
  compose: ["Armando las capas…"],
};
const EXAMPLES = ["Qué es MCP y por qué importa para los agentes de IA", "5 errores comunes al pedir un préstamo", "Cómo funciona la fotosíntesis, explicado simple", "Pomodoro vs. time blocking: cuál te conviene"];

@Component({
  selector: "poly-studio-home",
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe, AppHeaderComponent],
  templateUrl: "./studio-home.component.html",
  styleUrls: ["../workspace/workspace.css", "./studio-home.component.css"],
})
export class StudioHomeComponent implements OnInit, OnDestroy {
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "local-brand";
  readonly pieces = signal<OutputSummary[]>([]);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly busy = signal(false);
  readonly stage = signal(STAGES.research[0]!);
  readonly usage = signal<Usage | null>(null);
  readonly styles = CAROUSEL_STYLES;
  readonly examples = EXAMPLES;
  idea = "";
  format: IdeaFormat = "carousel";
  style: CarouselStyleId | "" = "";
  ownColors = false;
  palette = { primary: "#171613", secondary: "#e64b22", tertiary: "#f2c94c" };
  private controller?: AbortController;
  private ticker?: ReturnType<typeof setInterval>;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly workspace: WorkspaceService,
    private readonly studio: StudioService,
    private readonly openai: OpenAiImagesService,
  ) {}

  async ngOnInit() {
    void this.openai.invoke<Usage>({ operation: "usage" }).then(usage => this.usage.set(usage)).catch(() => undefined);
    try {
      const all = await this.workspace.outputs(this.brandId);
      this.pieces.set(all.filter(piece => piece.kind === "social"));
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo cargar la galería.");
    } finally {
      this.loading.set(false);
    }
  }

  ngOnDestroy() { this.controller?.abort(); clearInterval(this.ticker); }

  ideasLeft() { const u = this.usage(); return u ? Math.max(0, u.limits.ideas - u.ideas) : null; }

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
        idea, format: this.format, ...(this.style ? { style: this.style } : {}), ...(this.ownColors ? { palette: this.palette } : {}),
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
