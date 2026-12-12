// node design-lab/showroom-gemini/gen.mjs [--only=cafe,dormir] [--slides=cover,steps] [--model=...] [--force] [--list]
// Mismos carruseles del showroom FULL IA (mismo copy, misma piel, mismas reglas), pero dibujados
// con Gemini en vez de GPT Image, para compararlos lado a lado (compare.html) con su costo real.
// Lee GEMINI_API_KEY del .env de la raíz; la clave nunca se imprime.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));

const env = Object.fromEntries(fs.readFileSync(new URL("../../.env", import.meta.url), "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const KEY = env.GEMINI_API_KEY ?? env.GOOGLE_API_KEY;
if (!KEY) { console.error("Falta GEMINI_API_KEY en el .env de la raíz del proyecto."); process.exit(1); }
const API = "https://generativelanguage.googleapis.com/v1beta";
const headers = { "Content-Type": "application/json", "x-goog-api-key": KEY };

const DIR = import.meta.dirname;
const SOURCE = JSON.parse(fs.readFileSync(path.resolve(DIR, "../showroom-full-ia/manifest.json"), "utf8"));
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const only = args.only ? String(args.only).split(",") : ["cafe", "plantas"];
const onlySlides = args.slides ? String(args.slides).split(",") : null;

/** El modelo de imagen más nuevo de la cuenta (prefiere Pro, luego Flash), salvo que se fije con --model. */
async function pickModel() {
  const r = await fetch(`${API}/models?pageSize=200`, { headers });
  const j = await r.json();
  if (!r.ok) throw new Error(`${r.status}: ${j.error?.message}`);
  const ids = j.models.filter(m => m.supportedGenerationMethods?.includes("generateContent") && /image/.test(m.name)).map(m => m.name.replace("models/", ""));
  if (args.list) { console.log(ids.join("\n")); process.exit(0); }
  if (args.model) return String(args.model);
  const score = id => (parseFloat(/gemini-(\d+(?:\.\d+)?)/.exec(id)?.[1] ?? "0") * 10) + (/pro/.test(id) ? 3 : /flash(?!-lite)/.test(id) ? 2 : 1) - (/preview|exp/.test(id) ? 0.5 : 0);
  const best = ids.filter(id => /^gemini-/.test(id)).sort((a, b) => score(b) - score(a))[0];
  if (!best) throw new Error("La cuenta no tiene modelos de imagen de Gemini: " + ids.join(", "));
  return best;
}

async function generate(model, prompt, ref) {
  const parts = [{ text: prompt }];
  if (ref) parts.push({ inline_data: { mime_type: "image/jpeg", data: ref } });
  const r = await fetch(`${API}/models/${model}:generateContent`, {
    method: "POST", headers,
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "2:3" } } }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`${r.status}: ${j.error?.message}`);
  const img = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData ?? p.inline_data);
  if (!img) throw new Error("sin imagen: " + (j.candidates?.[0]?.finishReason ?? JSON.stringify(j.promptFeedback ?? {})));
  return { b64: (img.inlineData ?? img.inline_data).data, usage: j.usageMetadata ?? {} };
}

/** 2:3 → recorte central 4:5 → 1080×1350, igual que el showroom de OpenAI. */
async function publish(raw, out) {
  const m = await sharp(raw).metadata();
  const h = Math.min(m.height, Math.round(m.width * 1.25)), top = Math.round((m.height - h) / 2);
  await sharp(raw).extract({ left: 0, top, width: m.width, height: h }).resize(1080, 1350).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
}

const model = await pickModel();
console.log("modelo ·", model);
// Cada modelo en su carpeta: raw/<modelo>, img/<modelo>, y su bloque en el manifest.
const RAW = path.join(DIR, "raw", model), OUT = path.join(DIR, "img", model);
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const manifestPath = path.join(DIR, "manifest.json");
const all = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};
const manifest = all[model] ??= {};
const slugs = Object.keys(SOURCE).filter(s => only.some(o => s.startsWith(o)));

await Promise.all(slugs.map(async slug => {
  const src = SOURCE[slug];
  const entry = manifest[slug] ??= { tema: src.tema, skin: src.skin, slides: {} };
  entry.model = model;
  const run = async (s, idx, ref) => {
    if (onlySlides && !onlySlides.includes(s.id)) return;
    const raw = path.join(RAW, `${slug}-${s.id}.png`);
    if (!fs.existsSync(raw) || args.force) {
      const t = Date.now();
      const prompt = `Design one finished slide of an Instagram carousel (portrait 2:3, all text rendered in Spanish exactly as written, perfectly spelled).\n\n${s.prompt} Series folio for THIS slide: "${String(idx).padStart(2, "0")} / 06".${ref ? " Keep EXACTLY the same visual system as the attached cover (fonts, colors, header, footer, textures) but do not copy its content or folio." : ""}\n\nSTYLE:\n${src.style}`;
      try {
        const { b64, usage } = await generate(model, prompt, ref);
        fs.writeFileSync(raw, Buffer.from(b64, "base64"));
        entry.slides[s.id] = { label: s.label, ms: Date.now() - t, usage };
        console.log(`✓ ${slug}-${s.id} (${Math.round((Date.now() - t) / 1000)}s · ${usage.candidatesTokenCount ?? "?"} tokens de salida)`);
      } catch (e) { console.log(`✗ ${slug}-${s.id}: ${e.message}`); return; }
    }
    entry.slides[s.id] ??= { label: s.label };
    await publish(raw, path.join(OUT, `${slug}-${s.id}.jpg`));
  };
  await run(src.slides[0], 1);
  const coverRaw = path.join(RAW, `${slug}-cover.png`);
  const ref = fs.existsSync(coverRaw) ? (await sharp(coverRaw).resize({ width: 768 }).jpeg({ quality: 80 }).toBuffer()).toString("base64") : null;
  await Promise.all(src.slides.slice(1).map((s, i) => run(s, i + 2, ref)));
}));
fs.writeFileSync(manifestPath, JSON.stringify(all, null, 2));
const models = Object.keys(all);
const allSlugs = [...new Set(models.flatMap(m => Object.keys(all[m])))];

// Página local para comparar: cada lámina de OpenAI junto a la de Gemini.
const rows = allSlugs.map(slug => `<h2>${SOURCE[slug].tema} <small>${SOURCE[slug].skin}</small></h2>` + SOURCE[slug].slides.map(s => `
  <div class="pair"><span>${s.label}</span>
    <figure><img src="../../apps/web/public/showrooms/showroom-full-ia/img/${slug}-${s.id}.jpg" loading="lazy"><figcaption>OpenAI · gpt-image</figcaption></figure>
    ${models.map(m => `<figure><img src="img/${m}/${slug}-${s.id}.jpg" loading="lazy" onerror="this.replaceWith('—')"><figcaption>Gemini · ${m}${all[m][slug]?.slides?.[s.id]?.usage?.candidatesTokenCount ? ` · ${all[m][slug].slides[s.id].usage.candidatesTokenCount} tokens` : ""}</figcaption></figure>`).join("")}</div>`).join("")).join("");
fs.writeFileSync(path.join(DIR, "compare.html"), `<!doctype html><meta charset="utf-8"><title>OpenAI vs Gemini</title>
<style>body{font:15px system-ui;background:#151412;color:#eee;margin:2rem auto;max-width:1500px;--n:${models.length + 1}}h2{margin:2.5rem 0 1rem}small{color:#999;font-weight:400}
.pair{display:grid;grid-template-columns:110px repeat(var(--n),1fr);gap:1rem;align-items:start;margin-bottom:1.5rem}.pair span{color:#aaa;padding-top:.3rem}
figure{margin:0}img{width:100%;border-radius:8px;display:block}figcaption{color:#999;font-size:13px;margin-top:.35rem}</style>
<h1>OpenAI vs Gemini · mismos prompts</h1>${rows}`);
console.log("listo · compara en design-lab/showroom-gemini/compare.html");
