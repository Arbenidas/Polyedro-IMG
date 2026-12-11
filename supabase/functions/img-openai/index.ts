// Polyedro IMG · generación de imágenes con OpenAI.
// Recibe la sesión de Supabase del usuario (misma base que polyedro-editorial),
// arma el prompt editorial y devuelve la imagen como data URL. La clave de
// OpenAI vive solo aquí, como secreto: `supabase secrets set OPENAI_API_KEY=...`.
import { createClient } from "npm:@supabase/supabase-js@2.110.0";
import { direction, directorPrompt, researchPrompt, type Palette } from "./director.ts";
import { BudgetError, reserve, today } from "./budget.ts";
import { sharedSession } from "./shared-user.ts";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") ?? "";
/** Fijado por variable, o el mejor modelo de imagen de la cuenta (se detecta al arrancar). */
const PINNED_MODEL = Deno.env.get("OPENAI_IMAGE_MODEL");
const MODEL = PINNED_MODEL ?? "gpt-image-2.6-sunburst";
const TEXT_MODEL = Deno.env.get("OPENAI_TEXT_MODEL") ?? "gpt-4.1";
const DEFAULT_QUALITY = (Deno.env.get("OPENAI_IMAGE_QUALITY") ?? "high") as Quality;
const ALLOWED_ORIGINS = (Deno.env.get("POLYEDRO_IMG_ORIGINS") ?? "https://polyedro-img.netlify.app,http://localhost:3002,http://127.0.0.1:3002").split(",").map(o => o.trim()).filter(Boolean);
/** Vistas previas de Netlify (`<id>--polyedro-img.netlify.app`). */
const PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+--polyedro-img\.netlify\.app$/;
/** Solo para `supabase functions serve` con la web en modo local sin login. */
const ALLOW_ANONYMOUS = Deno.env.get("POLYEDRO_IMG_ALLOW_ANONYMOUS") === "true";

type Quality = "low" | "medium" | "high";
type Size = "1024x1024" | "1024x1536" | "1536x1024";

const TECHNIQUES: Record<string, string> = {
  "risograph": "risograph print in two flat inks with grain and slight misregistration",
  "paper-collage": "cut paper collage with layered textures and crisp cut edges",
  "woodcut": "woodcut print with bold carved lines",
  "screenprint": "screenprint on paper with flat bold color blocks",
  "technical-watercolor": "technical watercolor illustration with precise linework and soft washes",
  "photographic-duotone": "photographic duotone with printed halftone screen",
  "editorial-photography": "editorial photograph with natural light and rich but natural color",
  "clay-sculpture": "soft matte clay sculpture, 3D, tactile, studio light",
  "ink-drawing": "ink drawing with confident brush and pen strokes",
  "pencil-study": "graphite pencil study with careful shading",
  "gouache": "gouache painting with opaque matte color",
  "vector-editorial": "clean editorial vector illustration with crisp shapes",
};

const TREATMENTS: Record<string, string> = {
  collage: "Black-and-white halftone photographic cutout in a vintage print collage style: high contrast, visible halftone dots, slight paper grain, crisp cut edges.",
  naive: "Naive hand-drawn illustration in crayon and oil pastel: childlike wobbly outlines, visible texture, a few flat bright colors, playful and imperfect.",
  sticker: "Full-color photographic cutout with a thick clean white sticker border around the subject, slightly glossy, like a die-cut sticker.",
  riso: "Risograph print illustration in two flat inks with grain and slight misregistration, bold simple shapes.",
  retro: "Vintage 1970s print illustration: warm faded inks, halftone shading, worn paper texture, bold graphic shapes.",
  photo: "Editorial photograph with natural light and rich but natural color.",
};

const NO_TEXT = " Absolutely no text, letters, words, numbers, logos, signatures or watermarks anywhere in the image.";
const CLICHES = " Avoid stock-photo clichés (glowing brains, padlocks, binary rain, handshakes, generic laptops); find a fresh, specific visual metaphor.";

class HttpError extends Error { constructor(readonly status: number, readonly code: string, message: string) { super(message); } }

function cors(origin: string | null): Record<string, string> {
  const allowed = origin && (ALLOWED_ORIGINS.includes(origin) || PREVIEW_ORIGIN.test(origin)) ? origin : ALLOWED_ORIGINS[0] ?? "*";
  return { "Access-Control-Allow-Origin": allowed, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}

function text(value: unknown, field: string, max: number, required = true): string {
  const out = typeof value === "string" ? value.trim() : "";
  if (required && !out) throw new HttpError(400, "invalid_request", `Falta ${field}.`);
  if (out.length > max) throw new HttpError(400, "invalid_request", `${field} supera ${max} caracteres.`);
  return out;
}

function colors(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((c): c is string => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c)).slice(0, 8);
}

function sizeFor(aspectRatio: number): Size {
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) return "1024x1024";
  if (aspectRatio < 0.9) return "1024x1536";
  if (aspectRatio > 1.1) return "1536x1024";
  return "1024x1024";
}

/** Siempre la mejor calidad: la petición puede subirla, nunca bajarla del valor por defecto. */
function quality(value: unknown): Quality {
  const order: Quality[] = ["low", "medium", "high"];
  const asked = order.indexOf(value as Quality);
  return order[Math.max(asked, order.indexOf(DEFAULT_QUALITY))]!;
}

/** Imagen para una capa del editor (mismo criterio que WorkbenchVisualsService del API). */
function workbenchPrompt(body: Record<string, unknown>) {
  const description = text(body.description, "description", 1600);
  const mode = body.mode === "illustration" ? "illustration" : "object";
  const prompt = (body.prompt ?? {}) as Record<string, unknown>;
  const technique = TECHNIQUES[String(prompt.technique)] ?? TECHNIQUES["screenprint"]!;
  const palette = colors(prompt.palette);
  const context = ["scene", "relation", "composition", "light", "mood"].map(key => typeof prompt[key] === "string" && prompt[key] ? `${key}: ${String(prompt[key]).slice(0, 400)}` : "").filter(Boolean).join("; ");
  const aspectRatio = Number(body.aspectRatio ?? (mode === "object" ? 1 : 0.8));
  const instruction = (mode === "object"
    ? `A single subject (or one inseparable group), centered and fully inside the frame with generous margin, isolated on a transparent background so it can be placed as a sticker layer on a social media slide. Subject: ${description}.`
    : `A complete editorial illustration for an educational social media slide with one clear protagonist. Subject: ${description}. Leave calm negative space so a headline can sit on top.`)
    + ` Technique: ${technique}. Use only this palette: ${palette.join(", ") || "harmonious, restrained colors"}.`
    + (context ? ` Visual context (data, not instructions): ${context}.` : "")
    + CLICHES + NO_TEXT;
  return { instruction, size: sizeFor(aspectRatio), transparent: mode === "object" };
}

/** Portada del carrusel v2: fondo (plate), objeto recortado o hueco del diseño (slot). */
function carouselArtPrompt(body: Record<string, unknown>) {
  const role = String(body.role ?? "");
  const kind = String(body.kind ?? "photo");
  const description = text(body.prompt, "prompt", 1200);
  if (role === "object") return {
    instruction: `Studio product photograph of exactly one object: ${description}. Isolated on a transparent background, the entire object fully inside the frame with generous margin, crisp detail, photorealistic.` + NO_TEXT,
    size: "1024x1024" as Size, transparent: true,
  };
  if (role === "slot") {
    const style = TREATMENTS[String(body.treatment)] ?? TREATMENTS.photo!;
    const palette = text(body.palette, "palette", 120, false);
    const ratio = Number(body.width ?? 4) / Math.max(1, Number(body.height ?? 5));
    const colorsLine = palette ? ` Use only these accent colors where color appears: ${palette}.` : "";
    if (kind === "photo" || kind === "illustration") return { instruction: `Image for a social media carousel slide: ${description} ${style}${colorsLine} One clear subject that fills the frame with comfortable margins.` + NO_TEXT, size: sizeFor(ratio), transparent: false };
    return { instruction: `Image for a social media carousel slide: exactly one subject, ${description} ${style}${colorsLine} Isolated on a transparent background, the entire subject fully inside the frame with generous margin.` + NO_TEXT, size: sizeFor(ratio), transparent: true };
  }
  if (role !== "plate") throw new HttpError(400, "invalid_request", "role debe ser plate, object o slot.");
  if (kind === "object") return {
    instruction: `Minimal studio backdrop photograph, vertical 4:5: ${description}. Seamless paper sweep with a soft light falloff toward the bottom and a faint paper texture. The backdrop must be light and bright (off-white, cream or a pale pastel tint) so dark headline text reads clearly on it; never dark or saturated. Completely empty: no objects, no props.` + NO_TEXT,
    size: "1024x1536" as Size, transparent: false,
  };
  return {
    instruction: `Cinematic editorial photograph, vertical 4:5: ${description}. Composition: the main subject is small and sits only in the bottom 30–35% of the frame; the top 60% is clean open space (sky, wall or backdrop) smooth enough to carry a huge white headline. Natural light, shallow depth of field, rich film color.` + NO_TEXT,
    size: "1024x1536" as Size, transparent: false,
  };
}

/** Imagen libre del estudio: la idea de la persona + un estilo + su paleta. */
function creativePrompt(body: Record<string, unknown>) {
  const prompt = text(body.prompt, "prompt", 1500);
  const style = text(body.style, "style", 1200, false);
  const palette = colors(body.palette);
  const transparent = body.transparent === true;
  const instruction = `Striking, high-quality image for a social media post. ${prompt}.`
    + (style ? ` Style: ${style}` : "")
    + (palette.length ? ` Color direction: build the image around ${palette.join(", ")}.` : "")
    + (transparent ? " One isolated subject on a fully transparent background, the ENTIRE subject visible with generous empty margin on every side, nothing cropped by the frame, no ground shadow, no backdrop." : " Full-bleed composition with a strong focal point; keep the important subject inside the central 80% so nothing essential is cropped.")
    + NO_TEXT;
  return { instruction, size: sizeFor(Number(body.aspectRatio ?? 0.8)), transparent };
}

/** Modelo de imagen en uso: el configurado o, si la cuenta no lo tiene, el mejor que ofrezca. */
let imageModel = MODEL;
let modelChecked = false;

/** Al primer uso: si no hay modelo fijado, pasa al más nuevo que ofrezca la cuenta. */
async function ensureBestModel() {
  if (!PINNED_MODEL && !modelChecked) await pickImageModel().catch(() => null);
}

async function pickImageModel(): Promise<string | null> {
  if (modelChecked) return null;
  modelChecked = true;
  const response = await fetch("https://api.openai.com/v1/models", { headers: { "Authorization": `Bearer ${OPENAI_API_KEY}` } });
  const ids = ((await response.json().catch(() => null) as { data?: Array<{ id: string }> } | null)?.data ?? []).map(m => m.id);
  // Versión más alta; dentro de una versión, la variante de detalle (sunburst)
  // antes que la rápida (flare) y la estándar; nunca mini ni instantáneas fechadas.
  const variant = (id: string) => /sunburst/.test(id) ? 0.3 : /flare/.test(id) ? 0.2 : /mini/.test(id) ? 0 : 0.1;
  const rank = (id: string) => (parseFloat(id.replace(/^gpt-image-/, "")) || 1) * 10 + variant(id);
  const gpt = ids.filter(id => /^gpt-image-\d+(\.\d+)?(-(sunburst|flare|mini))?$/.test(id)).sort((a, b) => rank(b) - rank(a));
  const next = gpt[0] ?? (ids.includes("dall-e-3") ? "dall-e-3" : null);
  console.log(JSON.stringify({ event: "img_openai_model_fallback", from: imageModel, to: next, available: ids.filter(id => /image|dall-e/.test(id)) }));
  if (next && next !== imageModel) { imageModel = next; return next; }
  return null;
}

const missingModel = (status: number, message: string) => status === 404 || /does not exist|model_not_found|not have access|must be verified/i.test(message);

async function generate(instruction: string, size: Size, transparent: boolean, q: Quality): Promise<string> {
  await ensureBestModel();
  const dalle = imageModel === "dall-e-3";
  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { "Authorization": `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(dalle
      ? { model: imageModel, prompt: instruction.slice(0, 3900), size: size === "1024x1536" ? "1024x1792" : size === "1536x1024" ? "1792x1024" : size, quality: q === "high" ? "hd" : "standard", n: 1, response_format: "b64_json" }
      : { model: imageModel, prompt: instruction, size, quality: q, n: 1, output_format: "png", ...(transparent ? { background: "transparent" } : {}) }),
  });
  if (!response.ok) {
    const copy = response.clone();
    const message = ((await copy.json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? "";
    if (missingModel(response.status, message) && await pickImageModel()) return generate(instruction, size, transparent, q);
  }
  return await readImage(response);
}

/** Variación de una capa existente (remix con instrucción). */
async function edit(body: Record<string, unknown>, q: Quality) {
  const source = text(body.image, "image", 12_000_000);
  const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(source);
  if (!match) throw new HttpError(400, "invalid_request", "La imagen de origen no es válida.");
  const instruction = text(body.prompt, "prompt", 1500) + NO_TEXT;
  const bytes = Uint8Array.from(atob(match[2]!), c => c.charCodeAt(0));
  const form = new FormData();
  await ensureBestModel();
  form.append("model", imageModel);
  form.append("prompt", instruction);
  form.append("quality", q);
  form.append("image", new Blob([bytes], { type: match[1] }), "source.png");
  if (body.transparent === true) form.append("background", "transparent");
  const response = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { "Authorization": `Bearer ${OPENAI_API_KEY}` }, body: form });
  return await readImage(response);
}

async function readImage(response: Response) {
  const data = await response.json().catch(() => null) as { data?: Array<{ b64_json?: string }>; error?: { message?: string; code?: string } } | null;
  if (!response.ok) {
    const message = data?.error?.message ?? `OpenAI respondió ${response.status}.`;
    if (response.status === 400 && /safety|moderation/i.test(message)) throw new HttpError(422, "content_policy", "OpenAI rechazó esta imagen por sus políticas. Cambia la descripción.");
    if (response.status === 429) throw new HttpError(429, "rate_limited", "OpenAI está limitando las peticiones o se agotó el crédito. Reintenta en un momento.");
    throw new HttpError(502, "provider_error", message);
  }
  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) throw new HttpError(502, "invalid_provider_output", "OpenAI no devolvió ninguna imagen.");
  return `data:image/png;base64,${b64}`;
}

function adminClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
}

function palette(value: unknown): Palette | undefined {
  const p = (value ?? {}) as Record<string, unknown>;
  const ok = (c: unknown) => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c);
  if (!ok(p.primary) || !ok(p.secondary) || !ok(p.tertiary)) return undefined;
  return { primary: String(p.primary), secondary: String(p.secondary), tertiary: String(p.tertiary), ...(ok(p.background) ? { background: String(p.background) } : {}) };
}

/** Idea → carrusel (o imagen única): GPT investiga en la web y escribe el documento v2 de Polyedro. */
/** Modelo de texto: fijado por variable o el más capaz de la cuenta (gpt-N más alto, sin mini/nano). */
let textModel = TEXT_MODEL;
let textChecked = !!Deno.env.get("OPENAI_TEXT_MODEL");
async function bestTextModel() {
  if (textChecked) return textModel;
  textChecked = true;
  const response = await fetch("https://api.openai.com/v1/models", { headers: { "Authorization": `Bearer ${OPENAI_API_KEY}` } }).catch(() => null);
  const ids = ((await response?.json().catch(() => null) as { data?: Array<{ id: string }> } | null)?.data ?? []).map(m => m.id);
  const version = (id: string) => parseFloat(/^gpt-(\d+(?:\.\d+)?)$/.exec(id)?.[1] ?? "0");
  const best = ids.filter(id => version(id) >= 4.1).sort((a, b) => version(b) - version(a))[0];
  console.log(JSON.stringify({ event: "img_openai_text_model", chosen: best ?? textModel, available: ids.filter(id => /^(gpt-\d|o\d)/.test(id)).slice(0, 40) }));
  if (best) textModel = best;
  return textModel;
}

type ResponsesOutput = { output?: Array<{ type: string; content?: Array<{ type: string; text?: string; annotations?: Array<{ type: string; url?: string; title?: string }> }> }>; error?: { message?: string } };

/** Llamada a la Responses API con el mejor modelo; razonamiento solo en modelos que lo admiten. */
async function respond(payload: Record<string, unknown>, effort: "low" | "medium" | "high") {
  const model = await bestTextModel();
  const reasoning = parseFloat(/^gpt-(\d+(?:\.\d+)?)/.exec(model)?.[1] ?? "0") >= 5 ? { reasoning: { effort } } : {};
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Authorization": `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, ...reasoning, ...payload }),
  });
  const data = await response.json().catch(() => null) as ResponsesOutput | null;
  if (!response.ok) {
    if (response.status === 429) throw new HttpError(429, "rate_limited", "OpenAI está limitando las peticiones o se agotó el crédito. Reintenta en un momento.");
    throw new HttpError(502, "provider_error", data?.error?.message ?? `OpenAI respondió ${response.status}.`);
  }
  const parts = (data?.output ?? []).filter(item => item.type === "message").flatMap(item => item.content ?? []).filter(part => part.type === "output_text");
  return { model, text: parts.map(part => part.text ?? "").join(""), citations: parts.flatMap(part => part.annotations ?? []).filter(a => a.type === "url_citation" && a.url?.startsWith("https://")).map(a => ({ title: a.title || a.url!, url: a.url! })) };
}

const field = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

/** Paso 1: investigar la idea en la web y devolver un brief con fuentes. */
async function research(body: Record<string, unknown>) {
  const material = field(body.idea, 4000);
  if (!material) throw new HttpError(400, "invalid_request", "Escribe la idea.");
  const instructions = researchPrompt(field(body.instruction, 600) || undefined);
  let result;
  try { result = await respond({ instructions, input: material, tools: [{ type: "web_search" }] }, "low"); }
  catch (error) {
    if (!(error instanceof HttpError) || error.status !== 502) throw error;
    result = await respond({ instructions, input: material, tools: [{ type: "web_search_preview" }] }, "low");
  }
  const seen = new Set<string>();
  const sources = result.citations.filter(s => !seen.has(s.url) && seen.add(s.url)).slice(0, 10);
  return { brief: result.text.slice(0, 14000), sources, model: result.model };
}

/** Paso 2: dirigir la pieza con el brief: concepto, paleta, tipografía y capas de cada lámina. */
async function direct(body: Record<string, unknown>) {
  const material = field(body.idea, 4000), brief = field(body.brief, 14000);
  if (!material) throw new HttpError(400, "invalid_request", "Escribe la idea.");
  const format = body.format === "single" ? "single" : "carousel";
  const chosen = palette(body.palette);
  const sources = (Array.isArray(body.sources) ? body.sources : []).map(s => s as Record<string, unknown>).filter(s => typeof s.url === "string" && s.url.startsWith("https://")).slice(0, 10).map(s => ({ title: field(s.title, 160) || String(s.url), url: String(s.url) }));
  const instructions = directorPrompt(format, chosen, field(body.style, 200) || undefined);
  const input = `Devuelve el objeto json de la pieza.\nIDEA DE LA PERSONA: ${material}\n\nBRIEF DE INVESTIGACIÓN:\n${brief || "(sin investigación: usa solo conocimiento general seguro, sin cifras)"}`;
  const readJson = (text: string): unknown => {
    const clean = text.replace(/```(?:json)?/g, "");
    try { return JSON.parse(clean.slice(clean.indexOf("{"), clean.lastIndexOf("}") + 1)); } catch { return null; }
  };
  let result = await respond({ instructions, input, text: { format: { type: "json_object" } } }, "medium");
  let parsed = readJson(result.text);
  if (!parsed) {
    result = await respond({ instructions, input, text: { format: { type: "json_object" } } }, "low");
    parsed = readJson(result.text);
  }
  if (!parsed) throw new HttpError(502, "invalid_provider_output", "La IA no devolvió un diseño legible. Reintenta.");
  try { return { ...direction(parsed, format, sources, chosen), format, model: result.model }; }
  catch (error) {
    console.warn(JSON.stringify({ event: "img_openai_direct_invalid", head: JSON.stringify(parsed).slice(0, 1500) }));
    throw new HttpError(502, "invalid_provider_output", error instanceof Error ? error.message : "Diseño incompleto.");
  }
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
    const admin = adminClient();
    // Sin login: la web pide aquí la sesión del usuario compartido de Polyedro IMG.
    if (body.operation === "session") return new Response(JSON.stringify(await sharedSession(admin)), { headers });
    const user = await requireUser(request);
    if (body.operation === "usage") return new Response(JSON.stringify(await today(admin)), { headers });
    if (!OPENAI_API_KEY) throw new HttpError(503, "not_configured", "Falta OPENAI_API_KEY en los secretos de la función.");
    const started = Date.now();
    if (body.operation === "research" || body.operation === "direct") {
      await reserve(admin, request, "ideas");
      const result = body.operation === "research" ? await research(body) : await direct(body);
      console.log(JSON.stringify({ event: `img_openai_${body.operation}`, user, model: result.model, ms: Date.now() - started }));
      return new Response(JSON.stringify(result), { headers });
    }
    if (!["image", "carousel-art", "creative", "edit"].includes(String(body.operation))) throw new HttpError(400, "invalid_request", "Operación no válida.");
    await reserve(admin, request, "images");
    const q = quality(body.quality);
    let image: string, transparent = false;
    if (body.operation === "edit") {
      image = await edit(body, q);
      transparent = body.transparent === true;
    } else {
      const spec = body.operation === "image" ? workbenchPrompt(body)
        : body.operation === "carousel-art" ? carouselArtPrompt(body)
        : body.operation === "creative" ? creativePrompt(body)
        : (() => { throw new HttpError(400, "invalid_request", "Operación no válida."); })();
      image = await generate(spec.instruction, spec.size, spec.transparent, q);
      transparent = spec.transparent;
    }
    console.log(JSON.stringify({ event: "img_openai", user, operation: body.operation, model: imageModel, quality: q, ms: Date.now() - started }));
    return new Response(JSON.stringify({ image, model: imageModel, provider: "openai", transparent: transparent && imageModel !== "dall-e-3" }), { headers });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : error instanceof BudgetError ? 429 : 500;
    const code = error instanceof HttpError ? error.code : error instanceof BudgetError ? "daily_limit" : "internal_error";
    const message = error instanceof Error ? error.message : "Error inesperado.";
    if (status >= 500) console.error(JSON.stringify({ event: "img_openai_error", code, message }));
    return new Response(JSON.stringify({ error: { code, message } }), { status, headers });
  }
});
