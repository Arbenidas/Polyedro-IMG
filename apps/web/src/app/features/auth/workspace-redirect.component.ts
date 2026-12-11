import { Component, OnInit } from "@angular/core";
import { Router } from "@angular/router";
import { EditorialService } from "../../editorial.service";

@Component({
  selector: "poly-workspace-redirect",
  standalone: true,
  template: '<main style="min-height:100vh;display:grid;place-items:center">Preparando el estudio…</main>'
})
export class WorkspaceRedirectComponent implements OnInit {
  constructor(private readonly editorial: EditorialService, private readonly router: Router) {}

  async ngOnInit() {
    // Misma marca (espacio) que en polyedro-editorial: las piezas se comparten.
    const brand = await this.editorial.ensureDefaultBrand();
    await this.router.navigate(["/brands", brand.id, "estudio"], { replaceUrl: true });
  }
}
