// Polyedro IMG · almacenamiento opcional en Cloudflare R2 (10 GB gratis, descargas sin coste).
// Firma con las credenciales S3 de R2 (aws4fetch) las subidas y descargas que hace el
// navegador; las credenciales nunca salen de aquí. APAGADA mientras falte cualquiera
// de los secretos R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET:
// entonces responde `{ enabled: false }` y la web sigue subiendo a Supabase.
// Opcionales: R2_PUBLIC_URL (dominio público del bucket, p. ej. https://img.midominio.com
// o https://pub-xxxx.r2.dev) para leer sin firmar, y R2_UPLOADS=off para apagarla
// sin borrar los secretos.
import { createClient } from "npm:@supabase/supabase-js@2.110.0";
import { AwsClient } from "npm:aws4fetch@1.0.20";

const ACCOUNT_ID = Deno.env.get("R2_ACCOUNT_ID") ?? "";
const ACCESS_KEY_ID = Deno.env.get("R2_ACCESS_KEY_ID") ?? "";
const SECRET_ACCESS_KEY = Deno.env.get("R2_SECRET_ACCESS_KEY") ?? "";
const BUCKET = Deno.env.get("R2_BUCKET") ?? "";
const PUBLIC_URL = (Deno.env.get("R2_PUBLIC_URL") ?? "").replace(/\/+$/, "");
const ENABLED = Boolean(ACCOUNT_ID && ACCESS_KEY_ID && SECRET_ACCESS_KEY && BUCKET) && Deno.env.get("R2_UPLOADS") !== "off";
const ALLOWED_ORIGINS = (Deno.env.get("POLYEDRO_IMG_ORIGINS") ?? "https://polyedro-img.netlify.app,http://localhost:3002,http://127.0.0.1:3002").split(",").map(o => o.trim()).filter(Boolean);
const PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+--polyedro-img\.netlify\.app$/;

/** Subir: 10 min. Leer: 24 h (la web guarda cada imagen en su caché y apenas vuelve a pedirla). */
const UPLOAD_TTL = 600;
const READ_TTL = 24 * 3600;
const MAX_KEYS = 100;
const IMAGE_TYPES = new Set(["image/webp", "image/jpeg", "image/png", "image/gif", "image/avif", "image/svg+xml"]);

class HttpError extends Error { constructor(readonly status: number, readonly code: string, message: string) { super(message); } }

const r2 = ENABLED ? new AwsClient({ accessKeyId: ACCESS_KEY_ID, secretAccessKey: SECRET_ACCESS_KEY, service: "s3", region: "auto" }) : null;

function cors(origin: string | null): Record<string, string> {
  const allowed = origin && (ALLOWED_ORIGINS.includes(origin) || PREVIEW_ORIGIN.test(origin)) ? origin : ALLOWED_ORIGINS[0] ?? "*";
  return { "Access-Control-Allow-Origin": allowed, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}

async function requireUser(request: Request): Promise<string> {
  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_ANON_KEY");
  if (url && key && token) {
    const client = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await client.auth.getUser(token);
    if (!error && data.user && !data.user.is_anonymous) return data.user.id;
  }
  throw new HttpError(401, "unauthorized", "Inicia sesión para usar el almacenamiento.");
}

/** Solo rutas propias (`<user_id>/...`) y sin trucos de ruta. */
function ownKey(value: unknown, user: string): string {
  const key = typeof value === "string" ? value : "";
  if (!key || key.length > 300 || !/^[A-Za-z0-9._\-\/]+$/.test(key) || key.includes("..") || key.includes("//")) throw new HttpError(400, "invalid_key", "Ruta no válida.");
  if (!key.startsWith(`${user}/`)) throw new HttpError(403, "forbidden", "Esa ruta no es tuya.");
  return key;
}

/** Para leer: rutas propias o de una cuenta de biblioteca. */
function readableKey(value: unknown, user: string, library: string[]): string {
  const owner = typeof value === "string" ? value.split("/")[0] ?? "" : "";
  return ownKey(value, library.includes(owner) ? owner : user);
}

let libraryCache: { at: number; ids: string[] } | null = null;
/** Cuentas cuyo contenido es biblioteca pública (tabla img_library_owners), con un minuto de caché. */
async function libraryOwners(): Promise<string[]> {
  if (libraryCache && Date.now() - libraryCache.at < 60_000) return libraryCache.ids;
  const url = Deno.env.get("SUPABASE_URL"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !service) return [];
  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data } = await admin.from("img_library_owners").select("owner_id");
  libraryCache = { at: Date.now(), ids: (data ?? []).map(row => String(row.owner_id)) };
  return libraryCache.ids;
}

function objectUrl(key: string) {
  return `https://${ACCOUNT_ID}.r2.cloudflarestorage.com/${BUCKET}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

async function presign(method: "GET" | "PUT", key: string, ttl: number): Promise<string> {
  const url = new URL(objectUrl(key));
  url.searchParams.set("X-Amz-Expires", String(ttl));
  const signed = await r2!.sign(new Request(url, { method }), { aws: { signQuery: true } });
  return signed.url;
}

Deno.serve(async request => {
  const headers = { ...cors(request.headers.get("Origin")), "Content-Type": "application/json" };
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
  try {
    if (request.method !== "POST") throw new HttpError(405, "method_not_allowed", "Usa POST.");
    const body = await request.json().catch(() => { throw new HttpError(400, "invalid_request", "El cuerpo no es JSON."); }) as Record<string, unknown>;
    const user = await requireUser(request);
    if (body.action === "status") return reply({ enabled: ENABLED, publicReads: ENABLED && Boolean(PUBLIC_URL) });
    if (!ENABLED || !r2) throw new HttpError(503, "not_configured", "R2 no está configurado (faltan secretos R2_*).");

    switch (body.action) {
      case "sign-upload": {
        const key = ownKey(body.key, user);
        const type = typeof body.contentType === "string" ? body.contentType : "";
        if (!IMAGE_TYPES.has(type)) throw new HttpError(400, "invalid_type", "Solo se guardan imágenes.");
        return reply({ url: await presign("PUT", key, UPLOAD_TTL), expiresIn: UPLOAD_TTL });
      }
      case "sign-get": {
        // Se pueden leer las rutas propias y las de la biblioteca pública (solo lectura).
        const library = await libraryOwners();
        const keys = Array.isArray(body.keys) ? body.keys.slice(0, MAX_KEYS).map(k => readableKey(k, user, library)) : [];
        const urls: Record<string, string> = {};
        for (const key of keys) urls[key] = PUBLIC_URL ? `${PUBLIC_URL}/${key}` : await presign("GET", key, READ_TTL);
        // Con dominio público los enlaces no caducan: se dicen válidos 30 días para el recuerdo de la web.
        return reply({ urls, expiresIn: PUBLIC_URL ? 30 * 24 * 3600 : READ_TTL });
      }
      case "delete": {
        const key = ownKey(body.key, user);
        const res = await r2.fetch(objectUrl(key), { method: "DELETE" });
        if (!res.ok && res.status !== 404) throw new HttpError(502, "r2_error", `R2 no pudo borrar (${res.status}).`);
        return reply({ ok: true });
      }
      default:
        throw new HttpError(400, "invalid_action", "Acción desconocida.");
    }
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    const code = error instanceof HttpError ? error.code : "internal_error";
    const message = error instanceof Error ? error.message : "Error inesperado.";
    if (status >= 500) console.error(JSON.stringify({ event: "img_r2_error", code, message }));
    return reply({ error: { code, message } }, status);
  }
});
