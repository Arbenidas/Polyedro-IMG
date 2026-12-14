// Polyedro IMG · generación de imágenes con OpenAI.
// Recibe la sesión de Supabase del usuario (misma base que polyedro-editorial),
// arma el prompt editorial y devuelve la imagen como data URL. La clave de
// OpenAI vive solo aquí, como secreto: `supabase secrets set OPENAI_API_KEY=...`.
import { createClient } from "npm:@supabase/supabase-js@2.110.0";
import { archetype, direction, directorPrompt, fullAiDirection, fullAiDirectorPrompt, researchPrompt, type Palette } from "./director.ts";
import { AccountError, BudgetError, reserve, today } from "./budget.ts";
import { DIRECTOR_PROMPTS } from "./director.ts";
import { loadPrompts, p, promptOverrides, type PromptDef, type PromptOverrides } from "./prompts.ts";
import { appendFormat, dataUrl, LIGHT, sendWithFormat } from "./format.ts";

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
type Size = "1024x1024" | "1024x1536" | "1536x1024" | "1088x1360";
/**
 * Las láminas se piden ya en 4:5 (1088x1360) para no recortar nada al encajarlas;
 * si el modelo no acepta ese tamaño se vuelve a 2:3 y el editor recorta con cuidado.
 */
let portraitOk = true;
const SLIDE_SIZE = (): Size => portraitOk ? "1088x1360" : "1024x1536";
const sizeRejected = (status: number, message: string) => status === 400 && /\bsize\b|resolution|dimension/i.test(message);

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

const NO_TEXT_ORIGINAL = "Absolutely no text, letters, words, numbers, logos, signatures or watermarks anywhere in the image.";
const CLICHES_ORIGINAL = "Avoid stock-photo clichés (glowing brains, binary rain, handshakes). The visual must be clearly about the topic: show the real thing it talks about (its interface, screen, device, document or tool) with editorial quality, or a metaphor only if it is instantly obvious and tied to the topic.";
const CRAFT_INSPIRATION = "Follow the VISUAL DESIGN SYSTEM above literally — its background (dark photo, paper, mat…), technique and color mood win over any generic preference. Keep it crisp, legible and well aligned.";
const CRAFT_DEFAULT = "Design must look genuinely human-crafted by a top editorial/Swiss print studio (tactile paper/clean matte surfaces, strict 8pt grid alignment, 60-30-10 color balance, crisp high-contrast value separation).";
const SAFE_ZONE_45_ORIGINAL = "SAFE ZONE: the canvas is exactly 4:5 (the final post) — keep ALL text, cards, icons and buttons inside the middle 86% of the height and 88% of the width, with calm background in the outer margins; nothing touches the edges.";
const SAFE_ZONE_23_ORIGINAL = "SAFE ZONE: Generated at 2:3 (1024x1536) and cropped to 4:5 (1080x1350) — keep ALL text, headlines, cards, icons, and CTA buttons strictly inside the vertical middle 72% (14% clean background margin top & bottom) and inside the horizontal middle 84%. TRIM: the top 9% and bottom 9% bands are cut away, so they hold ONLY background texture.";
const LIGHTING_DEFAULT_ORIGINAL = "LIGHTING: the page background is evenly lit and the same tone edge to edge — no dark corners, vignette, smoke, fog or burnt edges; any photographic mood applies only to the photographed object.";
const REF_STYLE_ORIGINAL = "Use the attached reference image strictly as a VISUAL ART-DIRECTION REFERENCE. Inherit its exact graphic design style, surface material/texture, lighting, shadow realism, typography treatment (such as paper strips, die-cut outlines, sticky notes, hand-drawn doodles, halftone cutouts, Swiss grid lines, or fluid masks), and print grain finish. Do NOT copy any text, words, or specific subject from the reference. Create a completely original publication slide with the new Spanish content and visuals below.";
const REF_COVER_ORIGINAL = "Create the NEXT slide in the exact same editorial Instagram/LinkedIn carousel series as the attached cover slide. Match the EXACT same background surface texture, lighting, color palette, typography hierarchy, graphic accents, shadow treatment, and print finish — do NOT copy the previous slide's text or topic. Replace ALL text and visuals with this new slide.";
const PHOTOS_ORIGINAL = "Feature the client's attached real photo(s) as the main subject of the slide: keep the person's identity, the product's exact shape, label and colors faithful; you may cut out, crop, frame or restyle them to match the design technique (for example die-cut sticker, halftone, risograph or photocopy treatment), but never replace them with an invented subject.";
const CUTOUT_ORIGINAL = "A single subject (or one inseparable group), centered and fully inside the frame with generous margin, isolated on a transparent background so it can be placed as a sticker layer on a social media slide.";
const ILLUSTRATION_ORIGINAL = "A complete editorial illustration for an educational social media slide with one clear protagonist. Leave calm negative space so a headline can sit on top.";
const PLATE_OBJECT_ORIGINAL = "Minimal studio backdrop photograph, vertical 4:5. Seamless paper sweep with a soft light falloff toward the bottom and a faint paper texture. The backdrop must be light and bright (off-white, cream or a pale pastel tint) so dark headline text reads clearly on it; never dark or saturated. Completely empty: no objects, no props.";
const PLATE_PHOTO_ORIGINAL = "Cinematic editorial photograph, vertical 4:5. Composition: the main subject is small and sits only in the bottom 30–35% of the frame; the top 60% is clean open space (sky, wall or backdrop) smooth enough to carry a huge white headline. Natural light, shallow depth of field, rich film color.";
const PRODUCT_FIDELITY_ORIGINAL = "PRODUCT FIDELITY (highest priority): the product in the attached reference photo(s) is the seller's real item. Reproduce it EXACTLY — same shape, proportions, cut, fabric or material, color and shade, stitching, buttons, ports, finish and every existing brand mark, label, logo or embroidery in the same place and size. Never redesign, recolor, simplify or 'improve' the product, never swap it for a similar or famous-brand item, never add or remove details. If a person wears the product in a reference, keep that garment identical. If a brand logo image is attached, use it only to keep the marks already on the product accurate. Do NOT add any other text, captions, prices, watermarks or extra logos anywhere in the image.";
const PRODUCT_AD_RULES_ORIGINAL = "AD CRAFT: a polished, human-designed social-commerce post for a real small brand: the PRODUCT is the hero and fills most of the frame, photographed cleanly (seamless backdrop or the product's own clean setting), never hidden behind text. Typography is crisp, well kerned and aligned to a clear grid; price is the strongest typographic element after the product name. Render ONLY the quoted texts, verbatim, with perfect Spanish spelling and accents (á é í ó ú ñ ¿ ¡); no other words, no fake UI, no watermarks. SAFE ZONE: generated at 2:3 and center-cropped to 4:5 — the top 9% and bottom 9% hold only background; keep every text, the logo and the product inside the middle 82% vertically and 88% horizontally.";

const noText = (draft?: PromptOverrides) => " " + p("image.no-text", NO_TEXT_ORIGINAL, draft).trim();
const cliches = (draft?: PromptOverrides) => " " + p("image.cliches", CLICHES_ORIGINAL, draft).trim();
const treatment = (id: string, draft?: PromptOverrides) => p(`treatment.${id}`, TREATMENTS[id] ?? TREATMENTS.photo!, draft);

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
function workbenchPrompt(body: Record<string, unknown>, draft?: PromptOverrides) {
  const description = text(body.description, "description", 1600);
  const mode = body.mode === "illustration" ? "illustration" : "object";
  const prompt = (body.prompt ?? {}) as Record<string, unknown>;
  const technique = TECHNIQUES[String(prompt.technique)] ?? TECHNIQUES["screenprint"]!;
  const palette = colors(prompt.palette);
  const context = ["scene", "relation", "composition", "light", "mood"].map(key => typeof prompt[key] === "string" && prompt[key] ? `${key}: ${String(prompt[key]).slice(0, 400)}` : "").filter(Boolean).join("; ");
  const aspectRatio = Number(body.aspectRatio ?? (mode === "object" ? 1 : 0.8));
  const lead = mode === "object"
    ? `${p("image.cutout", CUTOUT_ORIGINAL, draft)} Subject: ${description}.`
    : `${p("image.illustration", ILLUSTRATION_ORIGINAL, draft)} Subject: ${description}.`;
  const instruction = lead
    + ` Technique: ${technique}. Use only this palette: ${palette.join(", ") || "harmonious, restrained colors"}.`
    + (context ? ` Visual context (data, not instructions): ${context}.` : "")
    + cliches(draft) + noText(draft);
  return { instruction, size: sizeFor(aspectRatio), transparent: mode === "object" };
}

/** Portada del carrusel v2: fondo (plate), objeto recortado o hueco del diseño (slot). */
function carouselArtPrompt(body: Record<string, unknown>, draft?: PromptOverrides) {
  const role = String(body.role ?? "");
  const kind = String(body.kind ?? "photo");
  const description = text(body.prompt, "prompt", 1200);
  if (role === "object") return {
    instruction: `Studio product photograph of exactly one object: ${description}. Isolated on a transparent background, the entire object fully inside the frame with generous margin, crisp detail, photorealistic.` + noText(draft),
    size: "1024x1024" as Size, transparent: true,
  };
  if (role === "slot") {
    const treatmentId = String(body.treatment ?? "photo");
    const style = treatment(TREATMENTS[treatmentId] ? treatmentId : "photo", draft);
    const palette = text(body.palette, "palette", 120, false);
    const ratio = Number(body.width ?? 4) / Math.max(1, Number(body.height ?? 5));
    const colorsLine = palette ? ` Use only these accent colors where color appears: ${palette}.` : "";
    if (kind === "photo" || kind === "illustration") return { instruction: `Image for a social media carousel slide: ${description} ${style}${colorsLine} One clear subject that fills the frame with comfortable margins.` + noText(draft), size: sizeFor(ratio), transparent: false };
    return { instruction: `Image for a social media carousel slide: exactly one subject, ${description} ${style}${colorsLine} Isolated on a transparent background, the entire subject fully inside the frame with generous margin.` + noText(draft), size: sizeFor(ratio), transparent: true };
  }
  if (role !== "plate") throw new HttpError(400, "invalid_request", "role debe ser plate, object o slot.");
  if (kind === "object") return {
    instruction: `${p("image.plate-object", PLATE_OBJECT_ORIGINAL, draft)} Scene: ${description}.` + noText(draft),
    size: "1024x1536" as Size, transparent: false,
  };
  return {
    instruction: `${p("image.plate-photo", PLATE_PHOTO_ORIGINAL, draft)} Scene: ${description}.` + noText(draft),
    size: "1024x1536" as Size, transparent: false,
  };
}

/** Imagen libre del estudio: la idea de la persona + un estilo + su paleta. */
function creativePrompt(body: Record<string, unknown>, draft?: PromptOverrides) {
  const prompt = text(body.prompt, "prompt", 1500);
  const style = text(body.style, "style", 1200, false);
  const palette = colors(body.palette);
  const transparent = body.transparent === true;
  const instruction = `Striking, high-quality image for a social media post. ${prompt}.`
    + (style ? ` Style: ${style}` : "")
    + (palette.length ? ` Color direction: build the image around ${palette.join(", ")}.` : "")
    + (transparent ? " One isolated subject on a fully transparent background, the ENTIRE subject visible with generous empty margin on every side, nothing cropped by the frame, no ground shadow, no backdrop." : " Full-bleed composition with a strong focal point; keep the important subject inside the central 80% so nothing essential is cropped.")
    + noText(draft);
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
  const response = await sendWithFormat(() => fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { "Authorization": `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(dalle
      ? { model: imageModel, prompt: instruction.slice(0, 3900), size: size === "1024x1536" || size === "1088x1360" ? "1024x1792" : size === "1536x1024" ? "1792x1024" : size, quality: q === "high" ? "hd" : "standard", n: 1, response_format: "b64_json" }
      : { model: imageModel, prompt: instruction, size, quality: q, n: 1, ...LIGHT(), ...(transparent ? { background: "transparent" } : {}) }),
  }));
  if (!response.ok) {
    const copy = response.clone();
    const message = ((await copy.json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? "";
    if (missingModel(response.status, message) && await pickImageModel()) return generate(instruction, size, transparent, q);
    if (size === "1088x1360" && sizeRejected(response.status, message)) { portraitOk = false; return generate(instruction, "1024x1536", transparent, q); }
  }
  return await readImage(response);
}

/** Arma el prompt final de una lámina Arte IA (usado en producción y en el laboratorio del admin). */
function buildFullSlideInstruction(body: Record<string, unknown>, draft?: PromptOverrides) {
  const prompt = text(body.prompt, "prompt", 3200);
  const styleBible = text(body.style, "style", 3000, false);
  const paletteList = colors(body.palette);
  // Con una inspiración elegida, su fondo y su técnica mandan (p. ej. foto oscura a sangre): no se fuerza el papel claro.
  const locked = body.styleLocked === true;
  const craftRule = locked ? p("slide.craft-inspiration", CRAFT_INSPIRATION, draft) : p("slide.craft-default", CRAFT_DEFAULT, draft);
  const safeZone = portraitOk ? p("slide.safe-zone-45", SAFE_ZONE_45_ORIGINAL, draft) : p("slide.safe-zone-23", SAFE_ZONE_23_ORIGINAL, draft);
  const lighting = locked ? "LIGHTING: no vignette, smoke, fog or burnt edges." : p("slide.lighting", LIGHTING_DEFAULT_ORIGINAL, draft);
  const typographyGuard = ` CRITICAL CRAFT & SAFE-ZONE RULES: ${craftRule} NEVER use generic dark-neon AI clichés, glowing cyan/purple glassmorphism, futuristic robots, or glowing brains. ${safeZone} ${lighting} Render every quoted Spanish text string verbatim with 100% accurate Spanish spelling, accents (á, é, í, ó, ú, ñ, ¿, ¡), crisp kerning, and zero garbled letters or watermarks.`;
  const colorLine = paletteList.length ? ` Core color palette: ${paletteList.join(", ")}.` : "";
  const slideNo = typeof body.slideIndex === "number" && body.slideIndex >= 0 ? Math.floor(body.slideIndex) + 1 : 0;
  const slideTotal = typeof body.slideCount === "number" && body.slideCount > 0 ? Math.floor(body.slideCount) : 0;
  const folio = slideNo && slideTotal ? ` Series folio for THIS slide: "${String(slideNo).padStart(2, "0")} / ${String(slideTotal).padStart(2, "0")}" (slide ${slideNo} of ${slideTotal}; never copy the folio of a reference image).` : "";
  return `${styleBible ? `VISUAL DESIGN SYSTEM: ${styleBible}\n\n` : ""}SLIDE CONTENT & LAYOUT: ${prompt}${folio}${colorLine}${typographyGuard}`;
}

/** Lámina completa renderizada por IA (con tipografía en español y encadenamiento de referencia visual). */
async function fullSlideGenerate(body: Record<string, unknown>, q: Quality, draft?: PromptOverrides): Promise<{ image: string; assembledPrompt: string }> {
  const fullInstruction = buildFullSlideInstruction(body, draft);
  const reference = typeof body.referenceImage === "string" ? body.referenceImage.trim() : "";
  const referenceKind = body.referenceKind === "style" ? "style" : "cover";
  const refMatch = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(reference);
  // Fotos propias de la persona (su retrato, su producto…): deben aparecer tal cual en la lámina.
  const photos = (Array.isArray(body.contentImages) ? body.contentImages : [])
    .filter((x): x is string => typeof x === "string" && x.length < 6_000_000)
    .map(x => /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(x.trim()))
    .filter((m): m is RegExpExecArray => !!m)
    .slice(0, 3);
  if (refMatch || photos.length) {
    try {
      await ensureBestModel();
      if (imageModel !== "dall-e-3") {
        const blob = (m: RegExpExecArray) => new Blob([Uint8Array.from(atob(m[2]!), c => c.charCodeAt(0))], { type: m[1] });
        const form = new FormData();
        form.append("model", imageModel);
        form.append("size", SLIDE_SIZE());
        form.append("quality", q);
        const field = (refMatch ? 1 : 0) + photos.length > 1 ? "image[]" : "image";
        if (refMatch) form.append(field, blob(refMatch), referenceKind === "style" ? "style-reference.jpg" : "reference-cover.png");
        photos.forEach((m, i) => form.append(field, blob(m), `photo-${i + 1}.jpg`));
        const refLead = !refMatch ? ""
          : referenceKind === "style"
          ? p("slide.ref-style", REF_STYLE_ORIGINAL, draft)
          : p("slide.ref-cover", REF_COVER_ORIGINAL, draft);
        const photoLead = !photos.length ? "" : ` ${p("slide.photos", PHOTOS_ORIGINAL, draft)}`;
        const assembledPrompt = `${refLead}${photoLead}\n\n${fullInstruction}`;
        form.append("prompt", assembledPrompt);
        const send = () => sendWithFormat(() => { form.delete("output_format"); form.delete("output_compression"); appendFormat(form); return fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { "Authorization": `Bearer ${OPENAI_API_KEY}` }, body: form }); });
        let response = await send();
        if (!response.ok && portraitOk) {
          const message = ((await response.clone().json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? "";
          if (sizeRejected(response.status, message)) { portraitOk = false; form.set("size", SLIDE_SIZE()); response = await send(); }
        }
        if (response.ok) return { image: await readImage(response), assembledPrompt };
      }
    } catch {
      // Si la edición por referencia falla, genera la lámina completa directamente con la styleBible.
    }
  }
  return { image: await generate(fullInstruction, SLIDE_SIZE(), false, q), assembledPrompt: fullInstruction };
}

/** Variación de una capa existente (remix con instrucción). */
async function edit(body: Record<string, unknown>, q: Quality) {
  const source = text(body.image, "image", 12_000_000);
  const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(source);
  if (!match) throw new HttpError(400, "invalid_request", "La imagen de origen no es válida.");
  const instruction = text(body.prompt, "prompt", 1500) + noText();
  const bytes = Uint8Array.from(atob(match[2]!), c => c.charCodeAt(0));
  const form = new FormData();
  await ensureBestModel();
  form.append("model", imageModel);
  form.append("prompt", instruction);
  form.append("quality", q);
  form.append("image", new Blob([bytes], { type: match[1] }), "source.png");
  if (body.transparent === true) form.append("background", "transparent");
  const response = await sendWithFormat(() => { form.delete("output_format"); form.delete("output_compression"); appendFormat(form); return fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { "Authorization": `Bearer ${OPENAI_API_KEY}` }, body: form }); });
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
  return dataUrl(b64);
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
/**
 * Modelos de texto: el más nuevo de la cuenta. Para dirigir, la variante de
 * más razonamiento (astra > sol > estándar > terra > luna); para investigar,
 * la eficiente (sol). Se detecta una sola vez aunque lleguen varias peticiones.
 */
const PINNED_TEXT = Deno.env.get("OPENAI_TEXT_MODEL");
let modelsPromise: Promise<string[]> | null = null;
function accountModels() {
  modelsPromise ??= fetch("https://api.openai.com/v1/models", { headers: { "Authorization": `Bearer ${OPENAI_API_KEY}` } })
    .then(r => r.json()).then((d: { data?: Array<{ id: string }> }) => (d.data ?? []).map(m => m.id)).catch(() => []);
  return modelsPromise;
}
async function bestTextModel(role: "research" | "direct") {
  if (PINNED_TEXT) return PINNED_TEXT;
  const ids = await accountModels();
  const score = (id: string) => {
    const m = /^gpt-(\d+(?:\.\d+)?)(?:-(astra|sol|terra|luna))?$/.exec(id);
    if (!m) return 0;
    const variant = role === "direct" ? { astra: 0.4, sol: 0.3, terra: 0.2, luna: 0.1 } : { sol: 0.4, astra: 0.3, terra: 0.2, luna: 0.1 };
    return parseFloat(m[1]!) * 10 + (m[2] ? variant[m[2] as keyof typeof variant] : 0.25);
  };
  const best = ids.filter(id => score(id) >= 41).sort((a, b) => score(b) - score(a))[0] ?? TEXT_MODEL;
  return best;
}

type ResponsesOutput = { id?: string; status?: string; output?: Array<{ type: string; content?: Array<{ type: string; text?: string; annotations?: Array<{ type: string; url?: string; title?: string }> }> }>; error?: { message?: string } | null; incomplete_details?: { reason?: string } | null };

const openaiHeaders = () => ({ "Authorization": `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" });
function readOutput(data: ResponsesOutput) {
  const parts = (data.output ?? []).filter(item => item.type === "message").flatMap(item => item.content ?? []).filter(part => part.type === "output_text");
  return { text: parts.map(part => part.text ?? "").join(""), citations: parts.flatMap(part => part.annotations ?? []).filter(a => a.type === "url_citation" && a.url?.startsWith("https://")).map(a => ({ title: a.title || a.url!, url: a.url! })) };
}

/**
 * Lanza la petición en modo background de OpenAI: responde al instante con un
 * id y la web consulta el resultado, así ninguna dirección larga choca con el
 * tiempo máximo de la función.
 */
async function startResponse(role: "research" | "direct", payload: Record<string, unknown>, effort: "low" | "medium" | "high") {
  const model = await bestTextModel(role);
  const reasoning = parseFloat(/^gpt-(\d+(?:\.\d+)?)/.exec(model)?.[1] ?? "0") >= 5 ? { reasoning: { effort } } : {};
  const response = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: openaiHeaders(), body: JSON.stringify({ model, ...reasoning, ...payload, background: true, store: true }) });
  const data = await response.json().catch(() => null) as ResponsesOutput | null;
  if (!response.ok || !data?.id) {
    if (response.status === 429) throw new HttpError(429, "rate_limited", "OpenAI está limitando las peticiones o se agotó el crédito. Reintenta en un momento.");
    throw new HttpError(502, "provider_error", data?.error?.message ?? `OpenAI respondió ${response.status}.`);
  }
  return { job: data.id, model };
}

async function pollResponse(job: string) {
  if (!/^resp_[A-Za-z0-9]+$/.test(job)) throw new HttpError(400, "invalid_request", "Trabajo no válido.");
  const response = await fetch(`https://api.openai.com/v1/responses/${job}`, { headers: openaiHeaders() });
  const data = await response.json().catch(() => null) as (ResponsesOutput & { model?: string }) | null;
  if (!response.ok || !data) throw new HttpError(502, "provider_error", data?.error?.message ?? `OpenAI respondió ${response.status}.`);
  if (data.status === "queued" || data.status === "in_progress") return { status: "running" as const };
  if (data.status !== "completed") throw new HttpError(502, "provider_error", data.error?.message ?? `La IA no terminó (${data.incomplete_details?.reason ?? data.status}). Reintenta.`);
  return { status: "done" as const, model: data.model ?? "", ...readOutput(data) };
}

const field = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

/** Paso 1: lanzar la investigación de la idea en la web. */
async function startResearch(body: Record<string, unknown>, draft?: PromptOverrides) {
  const material = field(body.idea, 4000);
  if (!material) throw new HttpError(400, "invalid_request", "Escribe la idea.");
  const payload = { instructions: researchPrompt(field(body.instruction, 600) || undefined, draft), input: material };
  try { return await startResponse("research", { ...payload, tools: [{ type: "web_search" }] }, "low"); }
  catch (error) {
    if (!(error instanceof HttpError) || error.status !== 502) throw error;
    return await startResponse("research", { ...payload, tools: [{ type: "web_search_preview" }] }, "low");
  }
}

function finishResearch(result: { text: string; citations: Array<{ title: string; url: string }>; model: string }) {
  const seen = new Set<string>();
  return { brief: result.text.slice(0, 14000), sources: result.citations.filter(s => !seen.has(s.url) && seen.add(s.url)).slice(0, 10), model: result.model };
}

/** Paso 2: lanzar la dirección de arte con el brief. */
async function startDirect(body: Record<string, unknown>, draft?: PromptOverrides) {
  const material = field(body.idea, 4000), brief = field(body.brief, 14000);
  if (!material) throw new HttpError(400, "invalid_request", "Escribe la idea.");
  const format = body.format === "single" ? "single" : "carousel";
  const approach = body.approach === "full-ai" ? "full-ai" : "editorial";
  const instructions = approach === "full-ai"
    ? fullAiDirectorPrompt(format, palette(body.palette), field(body.style, 200) || undefined, draft)
    : directorPrompt(format, palette(body.palette), field(body.style, 200) || undefined, draft);
  const input = `Devuelve el objeto json de la pieza.\nIDEA DE LA PERSONA: ${material}\n\nBRIEF DE INVESTIGACIÓN:\n${brief || "(sin investigación: usa solo conocimiento general seguro, sin cifras)"}`;
  const started = await startResponse("direct", { instructions, input, text: { format: { type: "json_object" } } }, "medium");
  return { ...started, systemPrompt: instructions };
}

function finishDirect(body: Record<string, unknown>, result: { text: string; model: string }) {
  const format = body.format === "single" ? "single" : "carousel";
  const approach = body.approach === "full-ai" ? "full-ai" : "editorial";
  const sources = (Array.isArray(body.sources) ? body.sources : []).map(s => s as Record<string, unknown>).filter(s => typeof s.url === "string" && s.url.startsWith("https://")).slice(0, 10).map(s => ({ title: field(s.title, 160) || String(s.url), url: String(s.url) }));
  const clean = result.text.replace(/```(?:json)?/g, "");
  let parsed: unknown = null;
  try { parsed = JSON.parse(clean.slice(clean.indexOf("{"), clean.lastIndexOf("}") + 1)); } catch { /* abajo */ }
  if (!parsed) throw new HttpError(502, "invalid_provider_output", "La IA no devolvió un diseño legible. Reintenta.");
  try {
    const directed = approach === "full-ai"
      ? fullAiDirection(parsed, format, sources, palette(body.palette))
      : direction(parsed, format, sources, palette(body.palette));
    return { ...directed, approach, format, model: result.model };
  }
  catch (error) {
    console.warn(JSON.stringify({ event: "img_openai_direct_invalid", approach, head: JSON.stringify(parsed).slice(0, 1500) }));
    throw new HttpError(502, "invalid_provider_output", error instanceof Error ? error.message : "Diseño incompleto.");
  }
}

/** Catálogo completo del taller de prompts, con el texto vigente de cada uno. */
function promptCatalog() {
  const lamina: PromptDef[] = [
    { key: "slide.craft-default", group: "Lámina Arte IA y recortes", label: "Oficio de la lámina", detail: "Cómo debe verse cada lámina Arte IA cuando no hay inspiración elegida.", original: CRAFT_DEFAULT, testMode: "slide" },
    { key: "slide.craft-inspiration", group: "Lámina Arte IA y recortes", label: "Oficio con inspiración", detail: "Sustituye al anterior cuando la persona eligió una inspiración: su estética manda.", original: CRAFT_INSPIRATION, testMode: "slide" },
    { key: "slide.safe-zone-45", group: "Lámina Arte IA y recortes", label: "Zona segura 4:5 (1088×1360)", detail: "Márgenes seguros cuando OpenAI genera directamente en formato 4:5.", original: SAFE_ZONE_45_ORIGINAL, testMode: "slide" },
    { key: "slide.safe-zone-23", group: "Lámina Arte IA y recortes", label: "Recorte 2:3 → 4:5 (zona segura)", detail: "Cómo se reserva el 9% superior e inferior para recortar 2:3 a 4:5 sin cortar texto.", original: SAFE_ZONE_23_ORIGINAL, testMode: "slide" },
    { key: "slide.lighting", group: "Lámina Arte IA y recortes", label: "Iluminación uniforme del fondo", detail: "Evita viñetas, bordes quemados y humo en el fondo de las láminas.", original: LIGHTING_DEFAULT_ORIGINAL, testMode: "slide" },
    { key: "slide.ref-style", group: "Lámina Arte IA y recortes", label: "Imitar referencia de estilo", detail: "Cómo hereda textura, tipografía y acabado de una imagen de referencia sin copiar su texto.", original: REF_STYLE_ORIGINAL, testMode: "slide" },
    { key: "slide.ref-cover", group: "Lámina Arte IA y recortes", label: "Continuar serie desde la portada", detail: "Cómo mantiene la coherencia visual entre láminas de un mismo carrusel.", original: REF_COVER_ORIGINAL, testMode: "slide" },
    { key: "slide.photos", group: "Lámina Arte IA y recortes", label: "Integrar y recortar fotos propias", detail: "Cómo respeta identidad y producto en las fotos del usuario (recorte, sticker, halftone…).", original: PHOTOS_ORIGINAL, testMode: "slide" },
  ];
  const images: PromptDef[] = [
    { key: "image.cutout", group: "Imágenes y recortes por capas", label: "Recorte de objeto (sticker)", detail: "Instrucción base para aislar un objeto en fondo transparente con margen.", original: CUTOUT_ORIGINAL, testMode: "image" },
    { key: "image.illustration", group: "Imágenes y recortes por capas", label: "Ilustración editorial", detail: "Instrucción base para ilustraciones de apoyo con aire para titulares.", original: ILLUSTRATION_ORIGINAL, testMode: "image" },
    { key: "image.plate-photo", group: "Imágenes y recortes por capas", label: "Fondo foto (60% aire superior)", detail: "Cómo encuadra fotos editoriales dejando espacio limpio arriba para el titular.", original: PLATE_PHOTO_ORIGINAL, testMode: "image" },
    { key: "image.plate-object", group: "Imágenes y recortes por capas", label: "Fondo de estudio minimalista", detail: "Fondo de papel claro y limpio para colocar un objeto encima.", original: PLATE_OBJECT_ORIGINAL, testMode: "image" },
    { key: "image.no-text", group: "Imágenes y recortes por capas", label: "Sin texto en la imagen", detail: "Se añade a las fotos, recortes e ilustraciones por capas para que no salgan letras.", original: NO_TEXT_ORIGINAL, testMode: "image" },
    { key: "image.cliches", group: "Imágenes y recortes por capas", label: "Evitar clichés", detail: "Se añade a las imágenes de apoyo para que muestren el tema real.", original: CLICHES_ORIGINAL, testMode: "image" },
    ...Object.entries(TREATMENTS).map(([id, original]) => ({
      key: `treatment.${id}`,
      group: "Tratamientos de recorte",
      label: `Tratamiento «${id}»`,
      detail: `Estilo visual aplicado a huecos y recortes con tratamiento «${id}».`,
      original,
      testMode: "image" as const,
    })),
  ];
  const product: PromptDef[] = [
    { key: "product.fidelity", group: "Catálogo de productos", label: "Fidelidad exacta al producto", detail: "Usado por img-product: obliga a conservar forma, tela, color y logo reales del producto.", original: PRODUCT_FIDELITY_ORIGINAL, testMode: "slide" },
    { key: "product.ad-rules", group: "Catálogo de productos", label: "Reglas de anuncio y recorte 2:3 → 4:5", detail: "Usado por img-product en modo anuncio: jerarquía de precio, texto y zona segura.", original: PRODUCT_AD_RULES_ORIGINAL, testMode: "slide" },
  ];
  const current = promptOverrides();
  return [...DIRECTOR_PROMPTS, ...lamina, ...images, ...product].map(def => ({ ...def, override: current[def.key] ?? null }));
}

function parseDraftOverrides(value: unknown): PromptOverrides {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: PromptOverrides = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "string" && k.length >= 3 && k.length <= 80 && v.length <= 12000) out[k] = v;
  }
  return out;
}

function testQuality(value: unknown): Quality {
  return value === "low" || value === "medium" || value === "high" ? value : "low";
}

/** Laboratorio del admin: prueba un borrador de prompt/estilo sin guardar ni afectar a producción. */
async function adminTest(admin: ReturnType<typeof adminClient>, user: string, body: Record<string, unknown>) {
  await requireAdmin(admin, user);
  await loadPrompts(admin, true);
  const draft = parseDraftOverrides(body.draftOverrides);
  const mode = String(body.mode ?? "slide");
  const idea = field(body.idea, 2000) || "3 errores al diseñar un logo que te hacen perder clientes";
  const styleId = field(body.styleId, 80);
  const customStylePrompt = field(body.customStylePrompt, 6000);
  const resolvedStyle = customStylePrompt || (styleId ? archetype(styleId, draft) : "");
  const format = body.format === "carousel" ? "carousel" : "single";
  const approach = body.approach === "editorial" ? "editorial" : "full-ai";

  // 0. Vista previa gratuita del prompt ensamblado (no llama a OpenAI ni gasta cuota).
  if (mode === "preview-prompt") {
    const slideBody: Record<string, unknown> = {
      prompt: field(body.slidePrompt, 3200) || `Create a single high-impact 4:5 editorial social slide in Spanish about: "${idea}". Headline in bold Spanish at top, clear visual focal point in center, short takeaway at bottom.`,
      style: resolvedStyle || undefined,
      styleLocked: body.styleLocked === true,
      palette: body.palette,
    };
    const systemPrompt = approach === "full-ai"
      ? fullAiDirectorPrompt(format, palette(body.palette), styleId || undefined, draft)
      : directorPrompt(format, palette(body.palette), styleId || undefined, draft);
    return {
      mode,
      assembledPrompt: buildFullSlideInstruction(slideBody, draft),
      systemPrompt,
    };
  }

  if (!OPENAI_API_KEY) throw new HttpError(503, "not_configured", "Falta OPENAI_API_KEY en los secretos de la función.");

  // 1. Probar dirección de arte (texto/JSON, no gasta imagen).
  if (mode === "plan") {
    await reserve(admin, user, "ideas");
    const effectiveDraft = customStylePrompt && styleId ? { ...draft, [`style.${styleId}`]: customStylePrompt } : draft;
    const started = await startDirect({
      idea,
      brief: field(body.brief, 8000),
      format,
      approach,
      style: styleId || (customStylePrompt ? "__sandbox__" : undefined),
      palette: body.palette,
    }, customStylePrompt && !styleId ? { ...effectiveDraft, "style.__sandbox__": customStylePrompt } : effectiveDraft);
    return { mode, ...started, approach, format };
  }

  // 2. Probar imagen por capas (recorte, ilustración, fondo o tratamiento).
  if (mode === "image") {
    await reserve(admin, user, "images");
    const startedAt = Date.now();
    const q = testQuality(body.quality);
    const kind = String(body.imageKind ?? "cutout");
    let spec: { instruction: string; size: Size; transparent: boolean };
    if (kind.startsWith("treatment:")) {
      spec = carouselArtPrompt({ role: "slot", kind: "cutout", treatment: kind.slice(10), prompt: idea }, draft);
    } else if (kind === "plate-photo" || kind === "plate-object") {
      spec = carouselArtPrompt({ role: "plate", kind: kind === "plate-object" ? "object" : "photo", prompt: idea }, draft);
    } else {
      spec = workbenchPrompt({ mode: kind === "illustration" ? "illustration" : "object", description: idea, prompt: { technique: field(body.technique, 60) || "screenprint" } }, draft);
    }
    const image = await generate(spec.instruction, spec.size, spec.transparent, q);
    return { mode, image, assembledPrompt: spec.instruction, transparent: spec.transparent && imageModel !== "dall-e-3", model: imageModel, quality: q, ms: Date.now() - startedAt };
  }

  // 3. Probar lámina Arte IA completa (prompt + resultado real sin tocar producción).
  await reserve(admin, user, "images");
  const startedAt = Date.now();
  const q = testQuality(body.quality);
  const slidePrompt = field(body.slidePrompt, 3200)
    || `Design one standalone 4:5 editorial social media cover slide in Spanish about this topic: "${idea}". Include a punchy 4–6 word Spanish headline, one clear central visual protagonist tied directly to the topic, a short Spanish subline or badge, and generous margins.`;
  const result = await fullSlideGenerate({
    prompt: slidePrompt,
    style: resolvedStyle || undefined,
    palette: body.palette,
    styleLocked: body.styleLocked === true,
    referenceImage: body.referenceImage,
    referenceKind: "style",
    contentImages: body.contentImages,
  }, q, draft);
  return { mode: "slide", image: result.image, assembledPrompt: result.assembledPrompt, model: imageModel, quality: q, ms: Date.now() - startedAt };
}

async function requireAdmin(admin: ReturnType<typeof adminClient>, user: string) {
  if (!admin || user === "local") throw new HttpError(403, "forbidden", "Solo para administradores.");
  const { data } = await admin.from("img_profiles").select("role, blocked").eq("user_id", user).maybeSingle();
  if (data?.role !== "admin" || data.blocked) throw new HttpError(403, "forbidden", "Solo para administradores.");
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
    // La sesión compartida de antes ya no existe: cada persona entra con su cuenta.
    if (body.operation === "session") throw new HttpError(410, "account_required", "Polyedro IMG ahora usa cuentas: entra con la tuya.");
    const user = await requireUser(request);
    if (body.operation === "usage") return new Response(JSON.stringify(await today(admin, user)), { headers });
    if (body.operation === "prompts") {
      await requireAdmin(admin, user);
      await loadPrompts(admin, true);
      return new Response(JSON.stringify({ prompts: promptCatalog() }), { headers });
    }
    if (body.operation === "admin-test") {
      const tested = await adminTest(admin, user, body);
      return new Response(JSON.stringify(tested), { headers });
    }
    await loadPrompts(admin);
    if (!OPENAI_API_KEY) throw new HttpError(503, "not_configured", "Falta OPENAI_API_KEY en los secretos de la función.");
    const started = Date.now();
    if (body.operation === "research" || body.operation === "direct") {
      await reserve(admin, user, "ideas");
      const started_ = body.operation === "research" ? await startResearch(body) : await startDirect(body);
      console.log(JSON.stringify({ event: `img_openai_${body.operation}_start`, user, model: started_.model }));
      return new Response(JSON.stringify(started_), { headers });
    }
    if (body.operation === "job") {
      const polled = await pollResponse(String(body.job ?? ""));
      if (polled.status === "running") return new Response(JSON.stringify({ status: "running" }), { headers });
      const result = body.step === "direct" ? finishDirect(body, polled) : finishResearch(polled);
      console.log(JSON.stringify({ event: `img_openai_${body.step === "direct" ? "direct" : "research"}_done`, user, model: polled.model }));
      return new Response(JSON.stringify({ status: "done", result }), { headers });
    }
    if (!["image", "carousel-art", "creative", "edit", "full-slide"].includes(String(body.operation))) throw new HttpError(400, "invalid_request", "Operación no válida.");
    await reserve(admin, user, "images");
    const q = quality(body.quality);
    let image: string, transparent = false;
    if (body.operation === "edit") {
      image = await edit(body, q);
      transparent = body.transparent === true;
    } else if (body.operation === "full-slide") {
      image = (await fullSlideGenerate(body, q)).image;
      transparent = false;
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
    const status = error instanceof HttpError || error instanceof AccountError ? error.status : error instanceof BudgetError ? 429 : 500;
    const code = error instanceof HttpError || error instanceof AccountError ? error.code : error instanceof BudgetError ? "daily_limit" : "internal_error";
    const message = error instanceof Error ? error.message : "Error inesperado.";
    if (status >= 500) console.error(JSON.stringify({ event: "img_openai_error", code, message }));
    return new Response(JSON.stringify({ error: { code, message } }), { status, headers });
  }
});
