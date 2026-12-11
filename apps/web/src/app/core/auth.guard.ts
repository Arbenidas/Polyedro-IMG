import { inject } from "@angular/core";
import type { CanActivateFn } from "@angular/router";
import { Router } from "@angular/router";
import { SharedSessionService } from "./shared-session.service";

/** Sin pantalla de login: abre (o recupera) la sesión compartida del estudio. */
export const authGuard: CanActivateFn = async () => {
  try {
    await inject(SharedSessionService).ensure();
    return true;
  } catch {
    return inject(Router).createUrlTree(["/sin-conexion"]);
  }
};
