import { Injectable } from "@angular/core";
import { SupabaseService } from "../../supabase.service";

/** Los enlaces duran 12 h y se renuevan cuando les queda menos de 1 h. */
const SIGNED_TTL = 12 * 3600;
const SIGNED_MARGIN = 3600 * 1000;
const SIGNED_KEY = "polyedro.signed.";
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

@Injectable({ providedIn: "root" })
export class RemoteAssetService {
  private readonly bucket = "editorial-assets";

  constructor(private readonly supabase: SupabaseService) {}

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
    const storagePath = `${auth.user.id}/${projectSegment}/${id}.${extension}`;

    const upload = await this.supabase.client.storage
      .from(this.bucket)
      .upload(storagePath, input.file, {
        contentType: input.file.type || "application/octet-stream",
        // Cada ruta lleva un id nuevo y nunca se reescribe: el navegador puede guardarla un año.
        cacheControl: "31536000",
        upsert: false
      });
    if (upload.error) throw upload.error;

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
      await this.supabase.client.storage.from(this.bucket).remove([storagePath]);
      throw metadata.error;
    }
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
   * Enlaces firmados reutilizables: el mismo archivo da la misma URL durante horas,
   * así el navegador sirve la imagen de su caché en vez de volver a descargarla
   * (cada descarga cuenta como tráfico de salida de Supabase).
   */
  async signedUrl(storagePath: string, expiresIn = SIGNED_TTL) {
    const now = Date.now();
    const hit = signedMemo.get(storagePath) ?? readStoredUrl(storagePath);
    if (hit && hit.expires - now > SIGNED_MARGIN) {
      signedMemo.set(storagePath, hit);
      return { data: { signedUrl: hit.url }, error: null };
    }
    const result = await this.supabase.client.storage.from(this.bucket).createSignedUrl(storagePath, Math.max(expiresIn, SIGNED_TTL));
    if (result.data?.signedUrl) {
      const entry = { url: result.data.signedUrl, expires: now + Math.max(expiresIn, SIGNED_TTL) * 1000 };
      signedMemo.set(storagePath, entry);
      writeStoredUrl(storagePath, entry);
    }
    return result;
  }

  /** Miniaturas guardadas: rutas que ya existen, con su enlace (una sola petición para todas). */
  async signedUrls(paths: string[]): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    const missing: string[] = [];
    const now = Date.now();
    for (const path of paths) {
      const hit = signedMemo.get(path) ?? readStoredUrl(path);
      if (hit && hit.expires - now > SIGNED_MARGIN) out[path] = hit.url; else missing.push(path);
    }
    if (!missing.length) return out;
    const { data } = await this.supabase.client.storage.from(this.bucket).createSignedUrls(missing, SIGNED_TTL);
    for (const item of data ?? []) {
      if (!item.path || !item.signedUrl || item.error) continue;
      const entry = { url: item.signedUrl, expires: now + SIGNED_TTL * 1000 };
      signedMemo.set(item.path, entry);
      writeStoredUrl(item.path, entry);
      out[item.path] = item.signedUrl;
    }
    return out;
  }

  /** Sube (o reemplaza) una imagen en una ruta fija, p. ej. la miniatura de una pieza. */
  async put(storagePath: string, file: Blob) {
    const { error } = await this.supabase.client.storage.from(this.bucket).upload(storagePath, file, { contentType: file.type, cacheControl: "31536000", upsert: true });
    if (error) throw error;
  }

  async ownerId() {
    const { data } = await this.supabase.client.auth.getSession();
    return data.session?.user.id ?? null;
  }

  async remove(id: string, storagePath: string) {
    const storage = await this.supabase.client.storage.from(this.bucket).remove([storagePath]);
    if (storage.error) throw storage.error;
    const metadata = await this.supabase.client.from("editorial_assets").delete().eq("id", id);
    if (metadata.error) throw metadata.error;
  }
}
