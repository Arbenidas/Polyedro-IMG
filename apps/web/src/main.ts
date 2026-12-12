import "zone.js";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideRouter, RouteReuseStrategy, withComponentInputBinding, withViewTransitions } from "@angular/router";
import { AppComponent } from "./app/app.component";
import { APP_ROUTES } from "./app/app.routes";
import { BrandRouteReuseStrategy } from "./app/core/brand-route-reuse.strategy";
import { runtimeConfig } from "./app/core/runtime-config";
import { loadCoordinatedBackend } from "./app/core/coordinated-backend";

async function start() {
  await loadCoordinatedBackend(runtimeConfig);
  await bootstrapApplication(AppComponent, { providers: [provideRouter(APP_ROUTES, withComponentInputBinding(), withViewTransitions({ skipInitialTransition: true })), { provide: RouteReuseStrategy, useClass: BrandRouteReuseStrategy }] });
}

void start().catch((error: unknown) => {
  console.error(error);
  const root = document.querySelector("poly-root");
  if (root) {
    root.setAttribute("role", "alert");
    root.textContent = "No se pudo iniciar Polyedro IMG. Intenta recargar la página en unos momentos.";
  }
});
