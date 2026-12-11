import { Injectable, signal } from "@angular/core";
import { MODULE_CATALOG, moduleChangeSchema, moduleSnapshotSchema, type ModuleSnapshot, type ModuleState } from "@polyedro/contracts";
import { SupabaseService } from "../supabase.service";
import { runtimeConfig } from "./runtime-config";
import { backendHeaders } from "./coordinated-backend";

@Injectable({ providedIn: "root" })
export class ModuleAvailabilityService {
  readonly snapshot = signal<ModuleSnapshot | null>(null);
  private pendingLoad: Promise<ModuleSnapshot> | null = null;
  private generation = 0;
  constructor(private readonly supabase: SupabaseService) {}

  clear() { this.generation++; this.snapshot.set(null); this.pendingLoad = null; }

  load(): Promise<ModuleSnapshot> {
    if (this.pendingLoad) return this.pendingLoad;
    const generation = this.generation;
    const request = this.readSnapshot(generation).finally(() => {
      if (this.pendingLoad === request) this.pendingLoad = null;
    });
    this.pendingLoad = request;
    return request;
  }

  private async readSnapshot(generation: number) {
    try {
      const snapshot = moduleSnapshotSchema.parse(await this.request());
      this.assertCurrent(generation);
      this.snapshot.set(snapshot);
      return snapshot;
    } catch (error) {
      if (generation === this.generation) this.snapshot.set(null);
      throw error;
    }
  }

  isActive(code: string): boolean {
    if (!MODULE_CATALOG.modules.some(module => module.code === code && module.stage === "connected")) return false;
    const snapshot = this.snapshot();
    return (snapshot?.mode === "unconfigured" && code !== "social_publishing") || snapshot?.modules.some(module => module.code === code && module.state === "ACTIVE") === true;
  }

  async requireActive(code: string): Promise<void> {
    await this.load();
    if (this.isActive(code)) return;
    const name = MODULE_CATALOG.modules.find(module => module.code === code)?.name ?? "El módulo";
    const state = this.snapshot()?.modules.find(module => module.code === code)?.state;
    throw new Error(`${name} ${state === 'MAINTENANCE' ? 'está en mantenimiento' : 'no está disponible'}. Tus temas y piezas guardados siguen en Biblioteca.`);
  }

  async change(code: string, state: ModuleState, version: number, reason: string) {
    const generation = this.generation;
    const body = moduleChangeSchema.parse({ state, version, reason });
    const snapshot = moduleSnapshotSchema.parse(await this.request(`/${encodeURIComponent(code)}/state`, body));
    this.assertCurrent(generation);
    this.snapshot.set(snapshot);
    return snapshot;
  }

  private async request(path = "", body?: unknown): Promise<unknown> {
    const headers: Record<string, string> = { "Content-Type": "application/json", ...backendHeaders(runtimeConfig.backendRevision) };
    if (!runtimeConfig.devNoAuth) {
      const { data } = await this.supabase.client.auth.getSession();
      if (!data.session) throw new Error("La sesión expiró. Vuelve a entrar para consultar los módulos.");
      headers["Authorization"] = `Bearer ${data.session.access_token}`;
    }
    const response = await fetch(`${runtimeConfig.apiBaseUrl}/workspace/modules${path}`, {
      method: body ? "POST" : "GET", headers, body: body ? JSON.stringify(body) : undefined,
      cache: "no-store", signal: AbortSignal.timeout(15_000),
    });
    const result = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    if (!response.ok) throw new Error(result?.error?.message ?? "No se pudo consultar el control de módulos. Intenta recargar.");
    return result;
  }

  private assertCurrent(generation: number) {
    if (generation !== this.generation) {
      throw new DOMException("La sesión cambió durante la consulta de módulos.", "AbortError");
    }
  }
}
