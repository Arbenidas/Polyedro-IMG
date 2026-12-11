import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "poly-offline",
  standalone: true,
  imports: [RouterLink],
  template: `<main style="min-height:100vh;display:grid;place-items:center;padding:24px;text-align:center">
    <div><p class="eyebrow">POLIEDRO IMG</p><h1>No pudimos abrir el estudio.</h1>
    <p class="muted">Revisa tu conexión y vuelve a intentarlo en un momento.</p>
    <a class="primary" routerLink="/">Reintentar</a></div></main>`,
})
export class OfflineComponent {}
