// Polyedro IMG · catálogo de productos.
// Escena o recorte FIEL a las fotos que sube quien vende (producto, persona con la
// prenda, logo). A diferencia de img-openai, conserva el logo y las etiquetas que el
// producto ya trae (son de su marca) y solo prohíbe añadir texto nuevo. Comparte el
// tope diario y el usuario compartido con img-openai.
import { createClient } from "npm:@supabase/supabase-js@2.110.0";
import { AccountError, BudgetError, reserve } from "../img-openai/budget.ts";
import { appendFormat, dataUrl, sendWithFormat } from "../img-openai/format.ts";
import { loadPrompts, p } from "../img-openai/prompts.ts";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") ?? "";
const PINNED_MODEL = Deno.env.get("OPENAI_IMAGE_MODEL");
const DEFAULT_QUALITY = (Deno.env.get("OPENAI_IMAGE_QUALITY") ?? "high") as Quality;
const ALLOWED_ORIGINS = (Deno.env.get("POLYEDRO_IMG_ORIGINS") ?? "https://polyedro-img.netlify.app,http://localhost:3002,http://127.0.0.1:3002").split(",").map(o => o.trim()).filter(Boolean);
const PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+--polyedro-img\.netlify\.app$/;
const ALLOW_ANONYMOUS = Deno.env.get("POLYEDRO_IMG_ALLOW_ANONYMOUS") === "true";

type Quality = "low" | "medium" | "high";

class HttpError extends Error { constructor(readonly status: number, readonly code: string, message: string) { super(message); } }

const FIDELITY = " PRODUCT FIDELITY (highest priority): the product in the attached reference photo(s) is the seller's real item. Reproduce it EXACTLY — same shape, proportions, cut, fabric or material, color and shade, stitching, buttons, ports, finish and every existing brand mark, label, logo or embroidery in the same place and size. Never redesign, recolor, simplify or 'improve' the product, never swap it for a similar or famous-brand item, never add or remove details. If a person wears the product in a reference, keep that garment identical. If a brand logo image is attached, use it only to keep the marks already on the product accurate. Do NOT add any other text, captions, prices, watermarks or extra logos anywhere in the image.";

function cors(origin: string | null): Record<string, string> {
  const allowed = origin && (ALLOWED_ORIGINS.includes(origin) || PREVIEW_ORIGIN.test(origin)) ? origin : ALLOWED_ORIGINS[0] ?? "*";
  return { "Access-Control-Allow-Origin": allowed, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}

function quality(value: unknown): Quality {
  const order: Quality[] = ["low", "medium", "high"];
  return order[Math.max(order.indexOf(value as Quality), order.indexOf(DEFAULT_QUALITY))]!;
}

function sizeFor(ratio: number) {
  if (!Number.isFinite(ratio) || ratio <= 0) return "1024x1024";
  return ratio < 0.9 ? "1024x1536" : ratio > 1.1 ? "1536x1024" : "1024x1024";
}

let imageModel = PINNED_MODEL ?? "gpt-image-2.6-sunburst";
let modelChecked = false;
/** Mismo criterio que img-openai: la versión más alta de gpt-image que tenga la cuenta. */
async function ensureBestModel() {
  if (PINNED_MODEL || modelChecked) return;
  modelChecked = true;
  const response = await fetch("https://api.openai.com/v1/models", { headers: { "Authorization": `Bearer ${OPENAI_API_KEY}` } }).catch(() => null);
  const ids = ((await response?.json().catch(() => null) as { data?: Array<{ id: string }> } | null)?.data ?? []).map(m => m.id);
  const variant = (id: string) => /sunburst/.test(id) ? 0.3 : /flare/.test(id) ? 0.2 : /mini/.test(id) ? 0 : 0.1;
  const rank = (id: string) => (parseFloat(id.replace(/^gpt-image-/, "")) || 1) * 10 + variant(id);
  const best = ids.filter(id => /^gpt-image-\d+(\.\d+)?(-(sunburst|flare|mini))?$/.test(id)).sort((a, b) => rank(b) - rank(a))[0];
  if (best) imageModel = best;
}

/** Modo anuncio (full IA): la lámina completa con la tipografía en español, el logo real
 * del vendedor y su producto idéntico. Se genera a 2:3 y quien llama recorta a 4:5. */
const AD_RULES = " AD CRAFT: a polished, human-designed social-commerce post for a real small brand: the PRODUCT is the hero and fills most of the frame, photographed cleanly (seamless backdrop or the product's own clean setting), never hidden behind text. Typography is crisp, well kerned and aligned to a clear grid; price is the strongest typographic element after the product name. Render ONLY the quoted texts, verbatim, with perfect Spanish spelling and accents (á é í ó ú ñ ¿ ¡); no other words, no fake UI, no watermarks. SAFE ZONE: generated at 2:3 and center-cropped to 4:5 — the top 9% and bottom 9% hold only background; keep every text, the logo and the product inside the middle 82% vertically and 88% horizontally.";
function adInstruction(prompt: string, palette: string[], body: Record<string, unknown>) {
  const refs = Array.isArray(body.refRoles) ? body.refRoles.filter((r): r is string => typeof r === "string").slice(0, 4) : [];
  const roles = refs.length ? ` ATTACHED IMAGES, in order: ${refs.map((r, i) => `#${i + 1} ${r}`).join("; ")}. The product image(s) are the seller's real item — reproduce the product EXACTLY (shape, cut, material, color, stitching, buttons, ports, patches, embroidery). The logo image is the seller's real logo — reproduce it exactly, small, as the brand mark; never redraw it differently. A series reference, if attached, only sets the layout system, palette and typography to keep the carousel consistent: never copy its product or texts.` : "";
  const fonts = typeof body.fonts === "string" ? ` Brand typography feel: ${body.fonts.slice(0, 200)}.` : "";
  return `${prompt}.${palette.length ? ` Brand palette: ${palette.join(", ")} — use it for backgrounds, price tags and buttons, never to repaint the product.` : ""}${fonts}${roles} ${p("product.ad-rules", AD_RULES.trim())}`;
}

async function productImage(body: Record<string, unknown>, q: Quality): Promise<string> {
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) throw new HttpError(400, "invalid_request", "Falta prompt.");
  if (prompt.length > 3000) throw new HttpError(400, "invalid_request", "prompt supera 3000 caracteres.");
  const refs = (Array.isArray(body.images) ? body.images : []).slice(0, 4)
    .map(v => /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(String(v ?? ""))).filter(Boolean) as RegExpExecArray[];
  if (!refs.length) throw new HttpError(400, "invalid_request", "Sube al menos una foto del producto.");
  if (refs.reduce((n, m) => n + m[2]!.length, 0) > 24_000_000) throw new HttpError(400, "invalid_request", "Las fotos del producto pesan demasiado.");
  const palette = (Array.isArray(body.palette) ? body.palette : []).filter((c): c is string => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c)).slice(0, 6);
  const transparent = body.transparent === true && body.mode !== "ad";
  const ratio = body.mode === "ad" ? 0.67 : Number(body.aspectRatio ?? 0.8);
  const instruction = body.mode === "ad" ? adInstruction(prompt, palette, body) : `${prompt}.`
    + (palette.length ? ` Brand colors for the setting, props and background (never repaint the product): ${palette.join(", ")}.` : "")
    + (body.mode === "ad" ? "" : transparent ? " Output: the product alone, isolated on a fully transparent background, entirely inside the frame with generous margin, no ground, no backdrop, no props, no people." : " Photographic quality of a premium e-commerce campaign; the product sharp, well lit and fully inside the central 80% of the frame.")
    + ` ${p("product.fidelity", FIDELITY.trim())}`;
  await ensureBestModel();
  const send = async (fidelity: boolean) => {
    const form = new FormData();
    form.append("model", imageModel);
    form.append("prompt", instruction);
    form.append("quality", q);
    form.append("size", sizeFor(ratio));
    if (fidelity) form.append("input_fidelity", "high");
    if (transparent) form.append("background", "transparent");
    appendFormat(form);
    refs.forEach((m, i) => form.append("image[]", new Blob([Uint8Array.from(atob(m[2]!), c => c.charCodeAt(0))], { type: m[1] }), `reference-${i}.${m[1]!.split("/")[1]}`));
    return await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { "Authorization": `Bearer ${OPENAI_API_KEY}` }, body: form });
  };
  let response = await sendWithFormat(() => send(true));
  if (response.status === 400) {
    const message = ((await response.clone().json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? "";
    if (/input_fidelity/i.test(message)) response = await sendWithFormat(() => send(false));
  }
  const data = await response.json().catch(() => null) as { data?: Array<{ b64_json?: string }>; error?: { message?: string } } | null;
  if (!response.ok) {
    const message = data?.error?.message ?? `OpenAI respondió ${response.status}.`;
    if (response.status === 400 && /safety|moderation/i.test(message)) throw new HttpError(422, "content_policy", "OpenAI rechazó esta imagen por sus políticas.");
    if (response.status === 429) throw new HttpError(429, "rate_limited", "OpenAI está limitando las peticiones. Reintenta en un momento.");
    throw new HttpError(502, "provider_error", message);
  }
  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) throw new HttpError(502, "invalid_provider_output", "OpenAI no devolvió ninguna imagen.");
  return dataUrl(b64);
}

async function requireUser(request: Request): Promise<string> {
  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_ANON_KEY");
  if (url && key && token) {
    const client = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await client.auth.getUser(token);
    if (!error && data.user && !data.user.is_anonymous) return data.user.id;
  }
  if (ALLOW_ANONYMOUS) return "local";
  throw new HttpError(401, "unauthorized", "Inicia sesión para generar imágenes.");
}

Deno.serve(async request => {
  const headers = { ...cors(request.headers.get("Origin")), "Content-Type": "application/json" };
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  try {
    if (request.method !== "POST") throw new HttpError(405, "method_not_allowed", "Usa POST.");
    const body = await request.json().catch(() => { throw new HttpError(400, "invalid_request", "El cuerpo no es JSON."); }) as Record<string, unknown>;
    const user = await requireUser(request);
    if (!OPENAI_API_KEY) throw new HttpError(503, "not_configured", "Falta OPENAI_API_KEY en los secretos de la función.");
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    await loadPrompts(admin);
    await reserve(admin, user, "images");
    const started = Date.now(), q = quality(body.quality);
    const image = await productImage(body, q);
    console.log(JSON.stringify({ event: "img_product", user, model: imageModel, refs: Array.isArray(body.images) ? body.images.length : 0, transparent: body.transparent === true, ms: Date.now() - started }));
    return new Response(JSON.stringify({ image, model: imageModel, provider: "openai", transparent: body.transparent === true }), { headers });
  } catch (error) {
    const status = error instanceof HttpError || error instanceof AccountError ? error.status : error instanceof BudgetError ? 429 : 500;
    const code = error instanceof HttpError || error instanceof AccountError ? error.code : error instanceof BudgetError ? "daily_limit" : "internal_error";
    const message = error instanceof Error ? error.message : "Error inesperado.";
    if (status >= 500) console.error(JSON.stringify({ event: "img_product_error", code, message }));
    return new Response(JSON.stringify({ error: { code, message } }), { status, headers });
  }
});
