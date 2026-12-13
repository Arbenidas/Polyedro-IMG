import { Component, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { CollageBackdropComponent } from "../../shared/collage-backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { HeadlineDirective } from "../../shared/motion";
import { CANVAS_FORMATS, StudioService, type CanvasFormat } from "./studio.service";

/** Diseño desde cero: eliges tamaño y color de fondo y se abre el editor vacío. */
@Component({
  selector: "poly-blank-design",
  standalone: true,
  imports: [AppHeaderComponent, CollageBackdropComponent, IconComponent, HeadlineDirective],
  templateUrl: "./blank-design.component.html",
  styleUrls: ["../workspace/workspace.css", "./templates-showroom.component.css", "./blank-design.component.css"],
})
export class BlankDesignComponent {
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "local-brand";
  readonly formats = CANVAS_FORMATS;
  readonly backgrounds = [
    { color: "#f5f2eb", label: "Papel crema" },
    { color: "#ffffff", label: "Blanco" },
    { color: "#15130f", label: "Negro tinta" },
    { color: "#2b2824", label: "Gris carbón" },
    { color: "#f6c21c", label: "Amarillo" },
    { color: "#ffb3d6", label: "Rosa" },
    { color: "#2257d4", label: "Azul riso" },
    { color: "#e3392a", label: "Rojo" },
    { color: "#c8ff3d", label: "Lima" },
    { color: "#e8e1f7", label: "Lila" },
  ];
  readonly format = signal<CanvasFormat>(CANVAS_FORMATS[0]);
  readonly background = signal("#f5f2eb");
  readonly title = signal("");
  readonly creating = signal(false);
  readonly error = signal("");

  constructor(private readonly route: ActivatedRoute, private readonly router: Router, private readonly studio: StudioService) {}

  /** Proporción de la tarjeta de formato, para dibujarla a escala. */
  ratio(f: CanvasFormat) { return `${f.width} / ${f.height}`; }

  async start() {
    if (this.creating()) return;
    this.creating.set(true);
    this.error.set("");
    try {
      const output = await this.studio.createBlank(this.brandId, this.title().trim() || "Diseño en blanco", this.format(), this.background(), true);
      await this.router.navigate(["/brands", this.brandId, "outputs", output.id]);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo abrir el lienzo. Inténtalo de nuevo.");
      this.creating.set(false);
    }
  }
}
