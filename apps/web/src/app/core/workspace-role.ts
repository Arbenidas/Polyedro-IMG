import type { ModuleSnapshot } from "@polyedro/contracts";

export type WorkspaceRole = "admin" | "member";

/**
 * El rol visible sale del mismo permiso que el API ya aplica: `canManage` en
 * `/workspace/modules` (lista POLYEDRO_MODULE_ADMIN_IDS). No hay un segundo modelo
 * de roles; mientras el control no responde, no se afirma ninguno.
 */
export function workspaceRole(snapshot: ModuleSnapshot | null): WorkspaceRole | null {
  if (!snapshot) return null;
  return snapshot.canManage ? "admin" : "member";
}

export const ROLE_COPY: Record<WorkspaceRole, { label: string; detail: string }> = {
  admin: { label: "Admin", detail: "Cuenta administradora: puedes activar, pausar o desactivar módulos para todas las cuentas." },
  member: { label: "Miembro", detail: "Miembro: creas, guardas y publicas en tus espacios. Los módulos los gestiona una cuenta administradora." },
};
