import { inject } from "@angular/core";
import type { CanActivateFn } from "@angular/router";
import { Router } from "@angular/router";
import { AccountService } from "./account.service";

/** El estudio pide cuenta: sin sesión se va a /entrar y luego se vuelve a donde se iba. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  try {
    if (await inject(AccountService).ensure()) return true;
    return router.createUrlTree(["/entrar"], { queryParams: { next: state.url } });
  } catch {
    return router.createUrlTree(["/sin-conexion"]);
  }
};
