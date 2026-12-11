import type { Routes } from "@angular/router";
import { authGuard } from "./core/auth.guard";
import { brandRouteGuard } from "./core/brand-route.guard";
import { runtimeConfig } from "./core/runtime-config";

/**
 * Polyedro IMG: solo el flujo de idea → carrusel/imagen → editor por capas.
 * Las rutas de borradores (`/brands/:id/outputs/:id`) son las mismas que en
 * polyedro-editorial, así una pieza abre igual en las dos apps.
 */
const guards = [authGuard, brandRouteGuard];
const HOME_ROUTE: Routes = runtimeConfig.devNoAuth
  ? [{ path: "", redirectTo: "brands/local-brand/estudio", pathMatch: "full" }]
  : [{ path: "", loadComponent: () => import("./features/auth/workspace-redirect.component").then(m => m.WorkspaceRedirectComponent), canActivate: [authGuard] }];

export const APP_ROUTES: Routes = [
  { path: "login", loadComponent: () => import("./features/auth/login.component").then(m => m.LoginComponent) },
  { path: "register", loadComponent: () => import("./features/auth/login.component").then(m => m.LoginComponent), data: { register: true } },
  ...HOME_ROUTE,
  { path: "brands/:brandId", redirectTo: "brands/:brandId/estudio", pathMatch: "full" },
  { path: "brands/:brandId/estudio", loadComponent: () => import("./features/studio/studio-home.component").then(m => m.StudioHomeComponent), canActivate: guards },
  { path: "brands/:brandId/ideas/new", loadComponent: () => import("./features/workspace/idea-page.component").then(m => m.IdeaPageComponent), canActivate: guards },
  { path: "brands/:brandId/outputs/:outputId", loadComponent: () => import("./features/studio/carousel-editor.component").then(m => m.CarouselEditorComponent), canActivate: guards, canDeactivate: [(component: { canDeactivate: () => boolean }) => component.canDeactivate()] },
  // Las fichas y el radar viven en polyedro-editorial; aquí se vuelve al estudio.
  { path: "brands/:brandId/topics/:topicId", redirectTo: "brands/:brandId/estudio" },
  { path: "brands/:brandId/radar", redirectTo: "brands/:brandId/estudio" },
  { path: "brands/:brandId/biblioteca", redirectTo: "brands/:brandId/estudio" },
  { path: "**", redirectTo: "" },
];
