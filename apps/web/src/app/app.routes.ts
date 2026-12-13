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
  // Sin login: todos usan la cuenta compartida del estudio.
  { path: "login", redirectTo: "", pathMatch: "full" },
  { path: "register", redirectTo: "", pathMatch: "full" },
  { path: "sin-conexion", loadComponent: () => import("./features/auth/offline.component").then(m => m.OfflineComponent) },
  ...HOME_ROUTE,
  { path: "brands/:brandId", redirectTo: "brands/:brandId/estudio", pathMatch: "full" },
  { path: "brands/:brandId/estudio", loadComponent: () => import("./features/studio/studio-home.component").then(m => m.StudioHomeComponent), canActivate: guards },
  { path: "brands/:brandId/inspiracion", loadComponent: () => import("./features/studio/inspiration-page.component").then(m => m.InspirationPageComponent), canActivate: guards },
  { path: "brands/:brandId/galeria", loadComponent: () => import("./features/studio/gallery.component").then(m => m.GalleryComponent), canActivate: guards },
  { path: "brands/:brandId/lienzo", loadComponent: () => import("./features/studio/blank-design.component").then(m => m.BlankDesignComponent), canActivate: guards },
  { path: "brands/:brandId/plantillas", loadComponent: () => import("./features/studio/templates-showroom.component").then(m => m.TemplatesShowroomComponent), canActivate: guards },
  { path: "brands/:brandId/marca", loadComponent: () => import("./features/studio/brand-kit.component").then(m => m.BrandKitComponent), canActivate: guards },
  { path: "brands/:brandId/ideas/new", redirectTo: "brands/:brandId/estudio" },
  { path: "brands/:brandId/outputs/:outputId", loadComponent: () => import("./features/studio/carousel-editor.component").then(m => m.CarouselEditorComponent), canActivate: guards, canDeactivate: [(component: { canDeactivate: () => boolean }) => component.canDeactivate()] },
  // Las fichas y el radar viven en polyedro-editorial; aquí se vuelve al estudio.
  { path: "brands/:brandId/topics/:topicId", redirectTo: "brands/:brandId/estudio" },
  { path: "brands/:brandId/radar", redirectTo: "brands/:brandId/estudio" },
  { path: "brands/:brandId/biblioteca", redirectTo: "brands/:brandId/estudio" },
  { path: "**", redirectTo: "" },
];
