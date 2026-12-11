import { runtimeConfig } from "./runtime-config";
import { inject } from "@angular/core";
import type { CanActivateFn } from "@angular/router";
import { Router } from "@angular/router";
import { EditorialService } from "../editorial.service";
import { isDatabaseBrandId, replaceBrandId } from "./brand-route";
import { AiProviderPreferencesService } from "./ai-provider-preferences.service";

/** Recupera enlaces antiguos como /brands/local-brand sin dejar que ese alias
 * llegue a columnas UUID de Supabase. Conserva el resto de la ruta y query. */
export const brandRouteGuard: CanActivateFn = async (route, state) => {
  if (runtimeConfig.devNoAuth) return true;
  const currentBrandId = route.paramMap.get("brandId");
  const editorial = inject(EditorialService);
  const providers = inject(AiProviderPreferencesService);
  const router = inject(Router);
  if (isDatabaseBrandId(currentBrandId)) {
    try {
      if (await editorial.ownsBrand(currentBrandId)) {
        editorial.rememberBrand(currentBrandId);
        await providers.load(currentBrandId).catch(() => undefined);
        return true;
      }
      const brand = await editorial.preferredBrand();
      editorial.rememberBrand(brand.id);
      await providers.load(brand.id).catch(() => undefined);
      return router.parseUrl(replaceBrandId(state.url, currentBrandId, brand.id));
    } catch {
      return router.createUrlTree(["/login"], { queryParams: { returnUrl: state.url } });
    }
  }
  try {
    const brand = await editorial.preferredBrand();
    editorial.rememberBrand(brand.id);
    await providers.load(brand.id).catch(() => undefined);
    return router.parseUrl(replaceBrandId(state.url, currentBrandId ?? "", brand.id));
  } catch {
    return router.createUrlTree(["/login"], { queryParams: { returnUrl: state.url } });
  }
};
