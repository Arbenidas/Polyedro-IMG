// node design-lab/showroom-productos/gen.mjs [--only=onda] [--mode=ia|capas] [--force]
// Showroom de productos con los cambios recientes, en dos versiones con el mismo texto:
//   · ia    → láminas completas (`full-slide`): portada con la portada del estilo como referencia
//             de ESTILO; interiores con la portada como referencia de estilo + layout propio + VARY.
//   · capas → plato sin texto (`full-slide` + NOTEXT) con zona despejada; tipografía como capas
//             editables (showroom-capas-ia/capas-ia.js). Referencia = portada del estilo.
// El producto se describe igual en todas las láminas para que no cambie de forma ni color.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { PRODUCTS, HANDLE_OF } from "./content.mjs";
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));
const env = Object.fromEntries(fs.readFileSync(new URL("../../.env", import.meta.url), "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const FN = `${env.SUPABASE_URL}/functions/v1/img-openai`;
const base = { "Content-Type": "application/json", apikey: env.SUPABASE_PUBLISHABLE_KEY, Origin: "http://localhost:3002" };
let tokenP = null;
async function call(body, auth = true) {
  const token = auth ? await (tokenP ??= call({ operation: "session" }, false).then(j => j.access_token)) : null;
  for (let k = 1; ; k++) {
    const r = await fetch(FN, { method: "POST", headers: { ...base, Authorization: `Bearer ${auth ? token : env.SUPABASE_PUBLISHABLE_KEY}` }, body: JSON.stringify(body) });
    const j = await r.json();
    if (r.ok) return j;
    if (k >= 3 || r.status < 429) throw new Error(`${r.status} ${j.error?.code}: ${j.error?.message}`);
    await new Promise(res => setTimeout(res, 8000 * k));
  }
}

const DIR = import.meta.dirname, RAW = path.join(DIR, "raw"), ROOT = path.resolve(DIR, "../..");
const PUB = path.join(ROOT, "apps/web/public/showrooms/showroom-productos-estilo");
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(path.join(PUB, "img"), { recursive: true });
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const only = args.only ? String(args.only).split(",") : null;
const modes = args.mode ? [args.mode] : ["ia", "capas"];
const directorSrc = fs.readFileSync(path.join(ROOT, "supabase/functions/img-openai/director.ts"), "utf8");
const ARCH = id => (new RegExp(`"${id}": "((?:[^"\\\\]|\\\\.)*)"`).exec(directorSrc) ?? [])[1]?.replace(/`/g, "");
const q = s => `"${String(s).replace(/"/g, "'")}"`;
const ZONE = { top: "upper half", bottom: "lower half", left: "left half", right: "right half", center: "central area" };

const RULES = h => `COMPOSITION RULES: the product photo is the main attraction; every text sits on a calm, clear area or on its own solid shape with strong contrast; one dominant entry point; headline at least 3x the body size; max 3 text levels; generous margins; no text in the outer 9% top and bottom bands (cropped to 4:5). PRODUCT CONSISTENCY: the product must look identical in every slide (same shape, colour, material, label). RELEVANCE: each visual shows exactly what the slide says. Write ONLY the Spanish text given, spelled exactly with accents; no extra words, badges, percentages, real-company logos or invented data. Footer on every slide: "${h}" small on one side and the folio on the other.`;
const VARY = `Same series as the reference image: keep its visual SYSTEM (materials, light, type families, palette, decorative vocabulary, footer) but use a CLEARLY DIFFERENT layout, camera angle and scene. Do NOT copy the reference composition.`;
const NOTEXT = "ABSOLUTELY NO TEXT anywhere: no letters, words, numbers, logos, labels, captions, folios or handles (the product's own small engraved/printed mark is the only exception); any paper, card, sticker, tag or screen that would carry text is left BLANK. This is a background plate: typography is added later as separate layers.";

function iaPrompt(p, s, k, n) {
  const prod = `PRODUCT (identical in every slide): ${p.product}.`;
  if (s.kind === "cover") return `COVER slide for a product carousel. ${prod} Scene: ${s.shot} Small kicker ${q(s.kicker)}. Huge headline ${q(s.title)} with ${q(s.key)} emphasised as the style's second voice. Subtitle ${q(s.body)}. A small swipe cue ${q("Desliza →")}.`;
  if (s.kind === "closing") return `CLOSING slide ${k + 1} of ${n}. ${prod} Scene: ${s.shot} Headline ${q(s.title)}. One line ${q(s.body)}. A clear button-like shape with the text ${q(s.button)}. ${VARY}`;
  return `CONTENT slide ${k + 1} of ${n}. ${prod} Scene: ${s.shot} A big numeral ${q(s.n)}, headline ${q(s.title)} and one short body line ${q(s.body)}. ${VARY}`;
}
const platePrompt = (p, s, k) => `BACKGROUND PLATE for slide ${k + 1} of a product carousel in this visual style. PRODUCT (identical in every slide): ${p.product}. Scene: ${s.shot} Keep the ${ZONE[s.zone]} calm, evenly lit and free of objects so large typography can sit there with strong contrast. Keep the outer 10% top and bottom bands simple. Do NOT paint empty stickers, cards, tags, frames, labels or note papers as placeholders: the layout layers add them. ${NOTEXT}`;

async function softCrop(raw, out) { // conserva el pie del modelo (≈92% de la altura)
  const core = await sharp(raw).extract({ left: 0, top: 64, width: 1024, height: 1408 }).resize({ height: 1350 }).toBuffer();
  const cw = (await sharp(core).metadata()).width, side = await sharp(raw).resize(1080, 1350, { fit: "cover" }).blur(28).modulate({ brightness: 0.92 }).toBuffer();
  await sharp(side).composite([{ input: core, left: Math.round((1080 - cw) / 2), top: 0 }]).jpeg({ quality: 86, mozjpeg: true }).toFile(out);
}
async function centerCrop(raw, out) { // plato: no hay pie que salvar
  const m = await sharp(raw).metadata(), h = Math.round(m.width * 1.25);
  await sharp(raw).extract({ left: 0, top: Math.round((m.height - h) / 2), width: m.width, height: h }).resize(1080, 1350).jpeg({ quality: 86, mozjpeg: true }).toFile(out);
}
const dataUrl = async (file, w = 768) => "data:image/jpeg;base64," + (await sharp(file).resize({ width: w }).jpeg({ quality: 82 }).toBuffer()).toString("base64");

async function gen(name, body) {
  const raw = path.join(RAW, `${name}.png`);
  if (fs.existsSync(raw) && !args.force) return raw;
  const t = Date.now();
  try {
    const j = await call({ operation: "full-slide", quality: "high", ...body });
    fs.writeFileSync(raw, Buffer.from(j.image.split(",")[1], "base64"));
    console.log(`✓ ${name} (${Math.round((Date.now() - t) / 1000)}s)`);
    return raw;
  } catch (e) { console.log(`✗ ${name}: ${e.message}`); return null; }
}

await Promise.all(PRODUCTS.filter(p => !only || only.includes(p.id)).flatMap(p => modes.map(async mode => {
  const n = p.slides.length, styleRef = await dataUrl(path.join(ROOT, "apps/web/public/styles", `ref-${p.style}.jpg`));
  if (mode === "ia") {
    const style = `${ARCH(p.style)}\n\n${RULES(HANDLE_OF[p.id])}`.slice(0, 2800);
    const one = (k, ref) => gen(`ia-${p.id}-${k + 1}`, { prompt: iaPrompt(p, p.slides[k], k, n), style, palette: p.palette, slideIndex: k, slideCount: n, referenceImage: ref, referenceKind: "style" })
      .then(raw => raw && softCrop(raw, path.join(PUB, "img", `ia-${p.id}-${k + 1}.jpg`)).then(() => raw));
    const cover = await one(0, styleRef);
    if (cover) { const ref = await dataUrl(cover); await Promise.all(p.slides.slice(1).map((_, k) => one(k + 1, ref))); }
  } else {
    const style = `${ARCH(p.style)}\n\n${NOTEXT}`;
    await Promise.all(p.slides.map(async (s, k) => {
      const raw = await gen(`capas-${p.id}-${k + 1}`, { prompt: platePrompt(p, s, k), style, palette: p.palette, referenceImage: styleRef, referenceKind: "style" });
      if (raw) await centerCrop(raw, path.join(PUB, "img", `capas-${p.id}-${k + 1}.jpg`));
    }));
  }
})));

const LABEL = Object.fromEntries([...fs.readFileSync(path.join(ROOT, "apps/web/src/app/features/studio/studio.service.ts"), "utf8").matchAll(/id: "([a-z-]+)", label: "([^"]+)"/g)].map(m => [m[1], m[2]]));
const data = Object.fromEntries(PRODUCTS.map(p => [p.id, {
  style: p.style, label: LABEL[p.style] ?? p.style, brand: p.brand, topic: p.topic, handle: HANDLE_OF[p.id], palette: p.palette,
  zones: p.slides.map(s => s.zone), slides: p.slides.map(({ shot, zone, ...s }) => s),
  plates: p.slides.map((_, k) => `img/capas-${p.id}-${k + 1}.jpg`), ia: p.slides.map((_, k) => `img/ia-${p.id}-${k + 1}.jpg`),
}]));
fs.writeFileSync(path.join(PUB, "data.js"), "window.PRODUCTOS = " + JSON.stringify(data, null, 1) + ";\n");
console.log("listo ·", Object.keys(data).length, "productos");
