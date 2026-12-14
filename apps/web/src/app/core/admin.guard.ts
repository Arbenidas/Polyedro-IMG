import { inject } from "@angular/core";
import type { CanActivateFn } from "@angular/router";
import { Router } from "@angular/router";
import { AccountService } from "./account.service";

/** El modo admin solo abre con una cuenta admin; las demás vuelven a Crear. */
export const adminGuard: CanActivateFn = async route => {
  const account = inject(AccountService);
  const router = inject(Router);
  if ((await account.ensure().catch(() => false)) && account.isAdmin()) return true;
  return router.createUrlTree(["/brands", route.paramMap.get("brandId") ?? "local-brand", "estudio"]);
};
