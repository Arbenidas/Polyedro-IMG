export type CoordinatedBackendConfig = {
  apiBaseUrl: string;
  supabaseUrl: string;
  supabasePublishableKey: string;
  coordinatedBackend?: boolean;
  backendRevision?: string;
  backend?: "primary";
};

function publicKey(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value.startsWith("sb_publishable_") && value.length > 15) return true;
  try {
    const parts = value.split(".");
    if (parts.length !== 3) return false;
    const encoded = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "="))) as { role?: string };
    return payload.role === "anon";
  } catch { return false; }
}

/** Resolve once before constructing any Supabase client. Failed discovery never
 * falls back to a different database or repeats a user operation. */
export async function loadCoordinatedBackend(config: CoordinatedBackendConfig, request = fetch): Promise<void> {
  if (!config.coordinatedBackend) return;
  try {
    const response = await request(`${config.apiBaseUrl.replace(/\/+$/, "")}/runtime-config`, {
      cache: "no-store", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error();
    const data = await response.json() as {
      contract?: unknown; backend?: unknown; revision?: unknown;
      supabaseUrl?: unknown; supabasePublishableKey?: unknown;
    };
    if (data.contract !== "polyedro-backend-v1" || data.backend !== "primary" ||
        typeof data.revision !== "string" || !/^[a-f0-9]{64}$/.test(data.revision) ||
        typeof data.supabaseUrl !== "string" || !publicKey(data.supabasePublishableKey)) throw new Error();
    const url = new URL(data.supabaseUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") throw new Error();
    // Assign only the public whitelist after all fields have been validated.
    config.supabaseUrl = url.origin;
    config.supabasePublishableKey = data.supabasePublishableKey;
    config.backendRevision = data.revision;
    config.backend = "primary";
  } catch {
    throw new Error("No se pudo confirmar la conexión de la aplicación. Intenta recargar la página.");
  }
}

export function backendHeaders(revision: string | undefined): Record<string, string> {
  return revision ? { "X-Polyedro-Backend": revision } : {};
}
