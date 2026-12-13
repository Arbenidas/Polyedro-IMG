import { Injectable } from "@angular/core";
import { SupabaseService } from "../../supabase.service";
import { imageCache } from "./image-cache";
import { isR2Path, R2_PREFIX, R2Assets, r2Key } from "./r2-assets";

/** Los enlaces duran 12 h y se renuevan cuando les queda menos de 1 h. */
const SIGNED_TTL = 12 * 3600;
const SIGNED_MARGIN = 3600 * 1000;
const SIGNED_KEY = "polyedro.signed.";
/** Descargas a la vez cuando faltan muchas miniaturas. */
const PARALLEL = 4;
type SignedEntry = { url: string; expires: number };
const signedMemo = new Map<string, SignedEntry>();
// Al arrancar se tiran los enlaces caducados para no llenar el almacenamiento local.
try {
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(SIGNED_KEY)) continue;
    const entry = JSON.parse(localStorage.getItem(key) ?? "null") as SignedEntry | null;
    if (!entry || entry.expires < Date.now()) localStorage.removeItem(key);
  }
} catch { /* sin almacenamiento local */ }
function readStoredUrl(path: string): SignedEntry | null {
  try { const raw = localStorage.getItem(SIGNED_KEY + path); return raw ? JSON.parse(raw) as SignedEntry : null; } catch { return null; }
}
function writeStoredUrl(path: string, entry: SignedEntry) {
  try { localStorage.setItem(SIGNED_KEY + path, JSON.stringify(entry)); } catch { /* sin espacio: basta la memoria */ }
}
function freshSigned(path: string, now = Date.now()): string | null {
  const hit = signedMemo.get(path) ?? readStoredUrl(path);
  if (!hit || hit.expires - now <= SIGNED_MARGIN) return null;
  signedMemo.set(path, hit);
  return hit.url;
}
function rememberSigned(path: string, url: string, ttlSeconds: number, now = Date.now()) {
  const entry = { url, expires: now + ttlSeconds * 1000 };
  signedMemo.set(path, entry);
  writeStoredUrl(path, entry);
}

/** Descargas en curso, para que dos pantallas pidiendo la misma imagen hagan una sola. */
const inflight = new Map<string, Promise<Blob>>();
/** URL local (blob:) de cada ruta mientras la app está abierta. Nadie debe revocarlas. */
const localUrlMemo = new Map<string, string>();

@Injectable({ providedIn: "root" })
export class RemoteAssetService {
  private readonly bucket = "editorial-assets";
  private readonly r2: R2Assets;

  constructor(private readonly supabase: SupabaseService) {
    this.r2 = new R2Assets(supabase);
  }

  async upload(input: {
    brandId: string;
    projectId?: string;
    file: Blob;
    name: string;
    kind: string;
    contentHash?: string;
    tags?: string[];
  }) {
    const { data: auth, error: authError } = await this.supabase.client.auth.getUser();
    if (authError || !auth.user) throw authError ?? new Error("Sesión requerida.");

    const id = crypto.randomUUID();
    const projectSegment = input.projectId ?? "library";
    // La extensión sigue al tipo real (la IA ahora entrega WebP aunque el nombre diga .png).
    const typed = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" }[input.file.type];
    const extension = typed ?? (input.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "").toLowerCase() || "bin");
    const key = `${auth.user.id}/${projectSegment}/${id}.${extension}`;

    // Con R2 configurado las subidas nuevas van allí (prefijo `r2:`); si no, a Supabase como siempre.
    const useR2 = await this.r2.enabled();
    const storagePath = useR2 ? R2_PREFIX + key : key;
    if (useR2) {
      await this.r2.put(key, input.file);
    } else {
      const upload = await this.supabase.client.storage
        .from(this.bucket)
        .upload(key, input.file, {
          contentType: input.file.type || "application/octet-stream",
          // Cada ruta lleva un id nuevo y nunca se reescribe: el navegador puede guardarla un año.
          cacheControl: "31536000",
          upsert: false
        });
      if (upload.error) throw upload.error;
    }

    const metadata = await this.supabase.client
      .from("editorial_assets")
      .insert({
        id,
        owner_id: auth.user.id,
        brand_id: input.brandId,
        project_id: input.projectId ?? null,
        name: input.name,
        kind: input.kind,
        storage_path: storagePath,
        mime_type: input.file.type || "application/octet-stream",
        byte_size: input.file.size,
        content_hash: input.contentHash ?? null,
        tags: input.tags ?? [],
        metadata: {}
      })
      .select()
      .single();
    if (metadata.error) {
      await this.removeStored(storagePath).catch(() => undefined);
      throw metadata.error;
    }
    // Quien la sube ya la tiene: se guarda en la caché y nunca se descarga en este navegador.
    void imageCache.put(storagePath, input.file);
    return metadata.data;
  }

  list(brandId: string) {
    return this.supabase.client
      .from("editorial_assets")
      .select("*")
      .eq("brand_id", brandId)
      .order("updated_at", { ascending: false });
  }

  /**
   * La imagen de una ruta: primero la caché del navegador (persistente, por ruta),
   * y solo si no está se descarga una vez y se guarda para siempre.
   */
  async blob(storagePath: string, signal?: AbortSignal): Promise<Blob> {
    signal?.throwIfAborted();
    let pending = inflight.get(storagePath);
    if (!pending) {
      pending = (async () => {
        const cached = await imageCache.get(storagePath);
        if (cached) return cached;
        const url = await this.remoteUrl(storagePath);
        const response = await fetch(url);
        if (!response.ok) throw new Error("No se pudo descargar la imagen.");
        const blob = await response.blob();
        await imageCache.put(storagePath, blob);
        return blob;
      })().finally(() => inflight.delete(storagePath));
      inflight.set(storagePath, pending);
    }
    return signal ? abortable(pending, signal) : pending;
  }

  /** URL local (blob:) de una ruta, la misma durante toda la sesión. */
  async localUrl(storagePath: string): Promise<string> {
    const memo = localUrlMemo.get(storagePath);
    if (memo) return memo;
    const blob = await this.blob(storagePath);
    const again = localUrlMemo.get(storagePath);
    if (again) return again;
    const url = URL.createObjectURL(blob);
    localUrlMemo.set(storagePath, url);
    return url;
  }

  /**
   * Varias rutas que quizá no existan (p. ej. miniaturas guardadas): devuelve URL
   * locales solo de las que existen. Las que ya están en la caché no tocan la red;
   * para el resto basta una petición de enlaces y una descarga por imagen.
   */
  async localUrls(paths: string[]): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    const missing: string[] = [];
    await Promise.all([...new Set(paths)].map(async path => {
      const memo = localUrlMemo.get(path);
      if (memo) { out[path] = memo; return; }
      const cached = await imageCache.get(path);
      if (cached) out[path] = this.memoUrl(path, cached);
      else missing.push(path);
    }));
    if (!missing.length) return out;
    const remote = await this.remoteUrls(missing);
    const queue = Object.entries(remote);
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const [path, url] = next;
        try {
          const response = await fetch(url);
          if (!response.ok) continue;
          const blob = await response.blob();
          void imageCache.put(path, blob);
          out[path] = this.memoUrl(path, blob);
        } catch { /* esa imagen se rehace o se queda con su vista de respaldo */ }
      }
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, queue.length) }, worker));
    return out;
  }

  /**
   * Compatibilidad: antes devolvía el enlace firmado de Supabase. Ahora devuelve una
   * URL local (blob:) servida desde la caché, que se lee igual con `fetch` o `<img>`.
   * Para código nuevo, mejor `blob()` o `localUrl()`.
   */
  async signedUrl(storagePath: string, _expiresIn = SIGNED_TTL) {
    try {
      return { data: { signedUrl: await this.localUrl(storagePath) }, error: null };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error : new Error(String(error)) };
    }
  }

  /** Compatibilidad: igual que `localUrls()`. */
  signedUrls(paths: string[]): Promise<Record<string, string>> {
    return this.localUrls(paths);
  }

  /** Sube (o reemplaza) una imagen en una ruta fija, p. ej. la miniatura de una pieza. */
  async put(storagePath: string, file: Blob) {
    const { error } = await this.supabase.client.storage.from(this.bucket).upload(storagePath, file, { contentType: file.type, cacheControl: "31536000", upsert: true });
    if (error) throw error;
    void imageCache.put(storagePath, file);
  }

  async ownerId() {
    const { data } = await this.supabase.client.auth.getSession();
    return data.session?.user.id ?? null;
  }

  async remove(id: string, storagePath: string) {
    await this.removeStored(storagePath);
    const metadata = await this.supabase.client.from("editorial_assets").delete().eq("id", id);
    if (metadata.error) throw metadata.error;
  }

  /** Cuánto ocupa la caché de imágenes en este navegador. */
  cacheUsage() {
    return imageCache.usage();
  }

  /** Vacía la caché de imágenes de este navegador (se vuelven a descargar al usarse). */
  async clearCache() {
    await imageCache.clear();
  }

  private async removeStored(storagePath: string) {
    if (isR2Path(storagePath)) await this.r2.remove(r2Key(storagePath));
    else {
      const storage = await this.supabase.client.storage.from(this.bucket).remove([storagePath]);
      if (storage.error) throw storage.error;
    }
    void imageCache.delete(storagePath);
  }

  private memoUrl(path: string, blob: Blob) {
    const memo = localUrlMemo.get(path);
    if (memo) return memo;
    const url = URL.createObjectURL(blob);
    localUrlMemo.set(path, url);
    return url;
  }

  /** Enlace de descarga de una ruta (Supabase o R2), reutilizado mientras no caduque. */
  private async remoteUrl(storagePath: string): Promise<string> {
    const hit = freshSigned(storagePath);
    if (hit) return hit;
    if (isR2Path(storagePath)) {
      const url = (await this.remoteUrls([storagePath]))[storagePath];
      if (!url) throw new Error("No se encontró la imagen.");
      return url;
    }
    const { data, error } = await this.supabase.client.storage.from(this.bucket).createSignedUrl(storagePath, SIGNED_TTL);
    if (error || !data?.signedUrl) throw error ?? new Error("No se pudo abrir la imagen.");
    rememberSigned(storagePath, data.signedUrl, SIGNED_TTL);
    return data.signedUrl;
  }

  /** Enlaces de descarga de varias rutas; las que no existen en Supabase no aparecen. */
  private async remoteUrls(paths: string[]): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    const supabase: string[] = [];
    const r2: string[] = [];
    for (const path of paths) {
      const hit = freshSigned(path);
      if (hit) out[path] = hit;
      else (isR2Path(path) ? r2 : supabase).push(path);
    }
    if (supabase.length) {
      const { data } = await this.supabase.client.storage.from(this.bucket).createSignedUrls(supabase, SIGNED_TTL);
      for (const item of data ?? []) {
        if (!item.path || !item.signedUrl || item.error) continue;
        rememberSigned(item.path, item.signedUrl, SIGNED_TTL);
        out[item.path] = item.signedUrl;
      }
    }
    if (r2.length) {
      const { urls, expiresIn } = await this.r2.readUrls(r2.map(r2Key));
      for (const path of r2) {
        const url = urls[r2Key(path)];
        if (!url) continue;
        rememberSigned(path, url, expiresIn);
        out[path] = url;
      }
    }
    return out;
  }
}

function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason ?? new DOMException("Cancelado", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
}
