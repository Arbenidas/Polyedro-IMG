import type { Routes } from "@angular/router";
import { adminGuard } from "./core/admin.guard";
import { authGuard } from "./core/auth.guard";
import { brandRouteGuard } from "./core/brand-route.guard";
import { runtimeConfig } from "./core/runtime-config";

/**
 * Polyedro IMG: solo el flujo de idea → carrusel/imagen → editor por capas.
 * Las rutas de borradores (`/brands/:id/outputs/:id`) son las mismas que en
 * polyedro-editorial, así una pieza abre igual en las dos apps.
 */
const guards = [authGuard, brandRouteGuard];
const STUDIO_ENTRY_ROUTE: Routes = runtimeConfig.devNoAuth
  ? [{ path: "entrar", redirectTo: "brands/local-brand/estudio", pathMatch: "full" }]
  : [{ path: "entrar", loadComponent: () => import("./features/auth/entry-page.component").then(m => m.EntryPageComponent) }];

export const APP_ROUTES: Routes = [
  { path: "", loadComponent: () => import("./features/landing/landing-page.component").then(m => m.LandingPageComponent), pathMatch: "full" },
  { path: "inicio", redirectTo: "", pathMatch: "full" },
  ...STUDIO_ENTRY_ROUTE,
  // Cada persona entra con su cuenta (Google o enlace al correo) en /entrar.
  { path: "login", redirectTo: "entrar", pathMatch: "full" },
  { path: "register", redirectTo: "entrar", pathMatch: "full" },
  { path: "sin-conexion", loadComponent: () => import("./features/auth/offline.component").then(m => m.OfflineComponent) },
  { path: "brands/:brandId", redirectTo: "brands/:brandId/estudio", pathMatch: "full" },
  { path: "brands/:brandId/estudio", loadComponent: () => import("./features/studio/studio-home.component").then(m => m.StudioHomeComponent), canActivate: guards },
  { path: "brands/:brandId/biblioteca", loadComponent: () => import("./features/studio/gallery.component").then(m => m.GalleryComponent), canActivate: guards, data: { library: true } },
  { path: "brands/:brandId/inspiracion", loadComponent: () => import("./features/studio/inspiration-page.component").then(m => m.InspirationPageComponent), canActivate: guards },
  { path: "brands/:brandId/galeria", loadComponent: () => import("./features/studio/gallery.component").then(m => m.GalleryComponent), canActivate: guards },
  { path: "brands/:brandId/lienzo", loadComponent: () => import("./features/studio/blank-design.component").then(m => m.BlankDesignComponent), canActivate: guards },
  { path: "brands/:brandId/plantillas", loadComponent: () => import("./features/studio/templates-showroom.component").then(m => m.TemplatesShowroomComponent), canActivate: guards },
  { path: "brands/:brandId/admin", redirectTo: "brands/:brandId/admin/resumen", pathMatch: "full" },
  { path: "brands/:brandId/admin/:tab", loadComponent: () => import("./features/admin/admin-page.component").then(m => m.AdminPageComponent), canActivate: [...guards, adminGuard] },
  { path: "brands/:brandId/marca", loadComponent: () => import("./features/studio/brand-kit.component").then(m => m.BrandKitComponent), canActivate: guards },
  { path: "brands/:brandId/ideas/new", redirectTo: "brands/:brandId/estudio" },
  { path: "brands/:brandId/outputs/:outputId", loadComponent: () => import("./features/studio/carousel-editor.component").then(m => m.CarouselEditorComponent), canActivate: guards, canDeactivate: [(component: { canDeactivate: () => boolean }) => component.canDeactivate()] },
  // Las fichas y el radar viven en polyedro-editorial; aquí se vuelve al estudio.
  { path: "brands/:brandId/topics/:topicId", redirectTo: "brands/:brandId/estudio" },
  { path: "brands/:brandId/radar", redirectTo: "brands/:brandId/estudio" },
  { path: "**", redirectTo: "" },
];
