import { inject } from "@angular/core";
import type { CanActivateFn } from "@angular/router";
import { Router } from "@angular/router";
import { SupabaseService } from "../supabase.service";
import { runtimeConfig } from "./runtime-config";

export const authGuard: CanActivateFn = async (_route, state) => {
  // Puerta abierta solo en local para recorrer la UI sin iniciar sesión.
  // `devNoAuth` ya exige localhost.
  if (runtimeConfig.devNoAuth) return true;
  const supabase = inject(SupabaseService);
  const router = inject(Router);
  const { data, error } = await supabase.client.auth.getUser();
  if (!error && data.user && !data.user.is_anonymous) return true;
  return router.createUrlTree(["/login"], {
    queryParams: state.url === "/" ? {} : { redirect: state.url }
  });
};
