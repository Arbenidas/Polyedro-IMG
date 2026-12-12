// node design-lab/showroom-modelos/gen.mjs [--only=finanzas,correr] [--models=openai,nb2,nbpro] [--slides=cover,steps] [--force]
// Mismo carrusel (copy, piel y reglas de showroom-full-ia/skins.mjs) dibujado por tres modelos:
// OpenAI gpt-image (vía img-openai, como la app), Gemini Nano Banana 2 y Nano Banana Pro.
// Guarda tiempo y tokens de cada lámina para el showroom de comparativa (precio y calidad).
// Claves desde el .env de la raíz; nunca se imprimen.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { RULES, SKINS, slides } from "../showroom-full-ia/skins.mjs";
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));

const env = Object.fromEntries(fs.readFileSync(new URL("../../.env", import.meta.url), "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const DIR = import.meta.dirname, CONTENT = path.join(DIR, "content"), RAW = path.join(DIR, "raw");
const PUB = path.resolve(DIR, "../../apps/web/public/showrooms/showroom-modelos");
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const only = args.only ? String(args.only).split(",") : null;
const onlySlides = args.slides ? String(args.slides).split(",") : null;

/** Precio de lista por imagen (USD) para el showroom; OpenAI no publica precio fijo para 2.6. */
export const MODELS = {
  openai: { label: "OpenAI · gpt-image-2.6", id: "gpt-image-2.6-sunburst", price: [0.05, 0.17], knownAvg: 28 },
  nb2: { label: "Gemini · Nano Banana 2", id: "gemini-3.1-flash-image", price: [0.067, 0.067] },
  nbpro: { label: "Gemini · Nano Banana Pro", id: "gemini-3-pro-image", price: [0.134, 0.134] },
};
const models = args.models ? String(args.models).split(",") : Object.keys(MODELS);

// ── OpenAI, por la misma función que usa la app ──
const FN = `${env.SUPABASE_URL}/functions/v1/img-openai`;
const base = { "Content-Type": "application/json", apikey: env.SUPABASE_PUBLISHABLE_KEY, Origin: "http://localhost:3002" };
let tokenP = null;
async function callOpenAI(body, auth = true) {
  const token = auth ? await (tokenP ??= callOpenAI({ operation: "session" }, false).then(j => j.access_token)) : null;
  const r = await fetch(FN, { method: "POST", headers: { ...base, Authorization: `Bearer ${auth ? token : env.SUPABASE_PUBLISHABLE_KEY}` }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(`${r.status} ${j.error?.code}: ${j.error?.message}`);
  return j;
}

// ── Gemini, directo ──
async function callGemini(model, prompt, ref) {
  const key = env.GEMINI_API_KEY ?? env.GOOGLE_API_KEY;
  if (!key) throw new Error("falta GEMINI_API_KEY en .env");
  const parts = [{ text: prompt }];
  if (ref) parts.push({ inline_data: { mime_type: "image/jpeg", data: ref } });
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "2:3" } } }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`${r.status}: ${j.error?.message}`);
  const img = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData ?? p.inline_data);
  if (!img) throw new Error("sin imagen: " + (j.candidates?.[0]?.finishReason ?? JSON.stringify(j.promptFeedback ?? {})));
  return { b64: (img.inlineData ?? img.inline_data).data, tokens: j.usageMetadata?.candidatesTokenCount ?? null };
}

async function draw(m, s, idx, style, palette, ref) {
  const folio = `Series folio for THIS slide: "${String(idx).padStart(2, "0")} / 06" (slide ${idx} of 6 — do not copy the folio of the reference).`;
  if (m === "openai") {
    const body = { operation: "full-slide", prompt: `${s.prompt} ${folio}`, style, palette, quality: "high" };
    if (ref) Object.assign(body, { referenceImage: "data:image/jpeg;base64," + ref, referenceKind: "cover" });
    const j = await callOpenAI(body);
    return { b64: j.image.split(",")[1], tokens: null };
  }
  const prompt = `Design one finished slide of an Instagram carousel (portrait 2:3, all text rendered in Spanish exactly as written, perfectly spelled).\n\n${s.prompt} ${folio}${ref ? " Keep EXACTLY the same visual system as the attached cover (fonts, colors, header, footer, textures) but do not copy its content." : ""}\n\nSTYLE:\n${style}`;
  return callGemini(MODELS[m].id, prompt, ref);
}

/** 2:3 → recorte central 4:5 → 1080×1350, como el editor. */
async function publish(raw, out) {
  const m = await sharp(raw).metadata();
  const h = Math.min(m.height, Math.round(m.width * 1.25)), top = Math.round((m.height - h) / 2);
  await sharp(raw).extract({ left: 0, top, width: m.width, height: h }).resize(1080, 1350).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
}

const dataPath = path.join(DIR, "manifest.json");
const data = fs.existsSync(dataPath) ? JSON.parse(fs.readFileSync(dataPath, "utf8")) : { topics: {} };
data.models = MODELS;
const files = fs.readdirSync(CONTENT).filter(f => f.endsWith(".json")).filter(f => !only || only.some(o => f.startsWith(o)));

await Promise.all(files.flatMap(f => {
  const slug = f.replace(/\.json$/, ""), c = JSON.parse(fs.readFileSync(path.join(CONTENT, f), "utf8"));
  const pal = c.paleta, palette = Object.values(pal).filter(v => /^#[0-9a-f]{6}$/i.test(v));
  const style = `${SKINS[c.skin](pal)}\n\n${RULES}\nTopic palette (derive every color from it): background ${pal.background}, ink ${pal.ink}, muted ${pal.muted}, accent ${pal.accent}, accent 2 ${pal.accent2}, surface ${pal.panel}. Photography mood — applies ONLY to the photographic object itself: ${c.imagen.estilo}`;
  const list = slides(c);
  const topic = data.topics[slug] ??= { tema: c.tema, kicker: c.kicker, skin: c.skin, paleta: pal, slides: list.map(s => ({ id: s.id, label: s.label })), runs: {} };
  return models.map(async m => {
    const runs = topic.runs[m] ??= {};
    fs.mkdirSync(path.join(RAW, m), { recursive: true }); fs.mkdirSync(path.join(PUB, "img", m), { recursive: true });
    const run = async (s, idx, ref) => {
      if (onlySlides && !onlySlides.includes(s.id)) return;
      const raw = path.join(RAW, m, `${slug}-${s.id}.png`);
      if (!fs.existsSync(raw) || args.force) {
        const t = Date.now();
        try {
          const { b64, tokens } = await draw(m, s, idx, style, palette, ref);
          fs.writeFileSync(raw, Buffer.from(b64, "base64"));
          runs[s.id] = { ms: Date.now() - t, tokens };
          console.log(`✓ ${m} ${slug}-${s.id} (${Math.round((Date.now() - t) / 1000)}s${tokens ? ` · ${tokens} tok` : ""})`);
        } catch (e) { runs[s.id] = { error: e.message.slice(0, 200) }; console.log(`✗ ${m} ${slug}-${s.id}: ${e.message}`); return; }
      }
      await publish(raw, path.join(PUB, "img", m, `${slug}-${s.id}.jpg`));
    };
    await run(list[0], 1);
    const cover = path.join(RAW, m, `${slug}-cover.png`);
    const ref = fs.existsSync(cover) ? (await sharp(cover).resize({ width: 768 }).jpeg({ quality: 80 }).toBuffer()).toString("base64") : null;
    await Promise.all(list.slice(1).map((s, i) => run(s, i + 2, ref)));
  });
}));
fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
fs.writeFileSync(path.join(PUB, "data.js"), "window.MODELOS = " + JSON.stringify(data) + ";\n");
console.log("listo ·", Object.keys(data.topics).length, "temas");
