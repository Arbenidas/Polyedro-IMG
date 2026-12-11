import { DatePipe } from "@angular/common";
import { Component, OnInit, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { WorkspaceService, type OutputSummary } from "../workspace/workspace.service";
import { CANVAS_FORMATS, CREATIVE_STYLES, StudioService, type CanvasFormat } from "./studio.service";
import type { ImageQuality } from "./openai-images.service";

/** Precio aproximado por imagen de gpt-image-1 (USD), para que el gasto sea visible antes de pulsar. */
const COST: Record<ImageQuality, { square: number; tall: number }> = { low: { square: 0.011, tall: 0.016 }, medium: { square: 0.042, tall: 0.063 }, high: { square: 0.167, tall: 0.25 } };

@Component({
  selector: "poly-studio-home",
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe, AppHeaderComponent],
  templateUrl: "./studio-home.component.html",
  styleUrls: ["../workspace/workspace.css", "./studio-home.component.css"],
})
export class StudioHomeComponent implements OnInit {
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "local-brand";
  readonly pieces = signal<OutputSummary[]>([]);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly busy = signal(false);
  readonly formats = CANVAS_FORMATS;
  readonly styles = CREATIVE_STYLES;
  readonly qualities: Array<{ id: ImageQuality; label: string }> = [{ id: "low", label: "Boceto" }, { id: "medium", label: "Buena" }, { id: "high", label: "Máxima" }];
  title = "";
  prompt = "";
  style = CREATIVE_STYLES[0]!.id;
  format: CanvasFormat = CANVAS_FORMATS[0]!;
  quality: ImageQuality = "high";
  palette = ["#171613", "#e64b22", "#f5f2eb"];
  private controller?: AbortController;

  constructor(private readonly route: ActivatedRoute, private readonly router: Router, private readonly workspace: WorkspaceService, private readonly studio: StudioService) {}

  async ngOnInit() {
    try {
      const all = await this.workspace.outputs(this.brandId);
      this.pieces.set(all.filter(piece => piece.kind === "social"));
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudieron cargar tus piezas.");
    } finally {
      this.loading.set(false);
    }
  }

  cost() { const price = COST[this.quality]; return this.format.id === "square" ? price.square : price.tall; }
  setColor(index: number, value: string) { this.palette = this.palette.map((color, i) => i === index ? value : color); }

  async createCreative() {
    if (this.busy() || !this.prompt.trim()) return;
    this.busy.set(true);
    this.error.set("");
    this.controller = new AbortController();
    try {
      const output = await this.studio.createCreative(this.brandId, { title: this.title.trim(), prompt: this.prompt.trim(), style: this.style, format: this.format, palette: this.palette, quality: this.quality }, this.controller.signal);
      await this.router.navigate(["/brands", this.brandId, "outputs", output.id]);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) this.error.set(e instanceof Error ? e.message : "No se pudo crear la imagen.");
    } finally {
      this.busy.set(false);
      this.controller = undefined;
    }
  }

  cancel() { this.controller?.abort(); }

  async createBlank() {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      const output = await this.studio.createBlank(this.brandId, this.title.trim(), this.format, this.palette[2]);
      await this.router.navigate(["/brands", this.brandId, "outputs", output.id]);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo crear el lienzo.");
    } finally {
      this.busy.set(false);
    }
  }
}
