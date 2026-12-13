import type { SupabaseService } from "../../supabase.service";

/**
 * Almacenamiento opcional en Cloudflare R2 (10 GB gratis y sin coste por descarga).
 * Las rutas guardadas en R2 llevan el prefijo `r2:`; las de siempre, sin prefijo,
 * siguen leyéndose de Supabase. Todo pasa por la Edge Function `img-r2`, que firma
 * con las credenciales de R2: mientras no tenga sus secretos responde
 * `enabled: false` y la app sigue subiendo a Supabase como hasta ahora.
 */
export const R2_PREFIX = "r2:";
export const isR2Path = (path: string) => path.startsWith(R2_PREFIX);
export const r2Key = (path: string) => path.slice(R2_PREFIX.length);

const FUNCTION = "img-r2";
/** Se pregunta una vez por sesión; si la función no existe o falla, R2 queda apagado. */
const STATUS_KEY = "polyedro.r2.status";
const STATUS_TTL = 30 * 60 * 1000;

type Status = { enabled: boolean; checked: number };

export class R2Assets {
  private status: Promise<boolean> | null = null;

  constructor(private readonly supabase: SupabaseService) {}

  /** ¿Las subidas nuevas van a R2? Falso mientras falten los secretos de la función. */
  enabled(): Promise<boolean> {
    if (!this.status) {
      this.status = (async () => {
        try {
          const raw = sessionStorage.getItem(STATUS_KEY);
          const saved = raw ? JSON.parse(raw) as Status : null;
          if (saved && Date.now() - saved.checked < STATUS_TTL) return saved.enabled;
        } catch { /* sin almacenamiento de sesión */ }
        let enabled = false;
        try {
          const res = await this.call<{ enabled?: boolean }>({ action: "status" });
          enabled = res.enabled === true;
        } catch { enabled = false; }
        try { sessionStorage.setItem(STATUS_KEY, JSON.stringify({ enabled, checked: Date.now() } satisfies Status)); } catch { /* da igual */ }
        return enabled;
      })();
    }
    return this.status;
  }

  /** Sube un archivo a R2 en `key` (sin prefijo) con una URL firmada de un solo uso. */
  async put(key: string, file: Blob): Promise<void> {
    const contentType = file.type || "application/octet-stream";
    const { url } = await this.call<{ url: string }>({ action: "sign-upload", key, contentType });
    const res = await fetch(url, { method: "PUT", body: file, headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000, immutable" } });
    if (!res.ok) throw new Error(`R2 rechazó la subida (${res.status}).`);
  }

  /** Enlaces de lectura (firmados, o públicos si el bucket tiene dominio público). */
  async readUrls(keys: string[]): Promise<{ urls: Record<string, string>; expiresIn: number }> {
    if (!keys.length) return { urls: {}, expiresIn: 0 };
    return this.call<{ urls: Record<string, string>; expiresIn: number }>({ action: "sign-get", keys });
  }

  async remove(key: string): Promise<void> {
    await this.call({ action: "delete", key });
  }

  private async call<T>(body: Record<string, unknown>): Promise<T> {
    const { data, error } = await this.supabase.client.functions.invoke<T>(FUNCTION, { body });
    if (error || !data) throw error ?? new Error("La función de R2 no respondió.");
    return data;
  }
}
