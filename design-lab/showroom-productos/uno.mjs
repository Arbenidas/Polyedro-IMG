// node design-lab/showroom-productos/uno.mjs [fotos|ia|data|all] [--only=onda-buds] [--force]
// Carruseles de UN solo producto: cada lámina muestra el producto desde otro ángulo (generado a
// partir de la foto que subió el vendedor, sin cambiar el producto) y cuenta una sola cosa.
// Layouts sin tarjeta flotante, alternados: portada · A revista · C sobre la foto · B columna ·
// A revista · ficha final. Dos versiones: capas (uno.js) y solo IA (img-product, modo "ad").
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { gen } from "../tools/img.mjs";
import { BRANDS, PRODUCTS } from "../showroom-catalogo/catalog.mjs";
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));
const DIR = import.meta.dirname, ROOT = path.resolve(DIR, "../.."), RAW = path.join(DIR, "raw"), CRAW = path.join(DIR, "../showroom-catalogo/raw");
const PUB = path.join(ROOT, "apps/web/public/showrooms/showroom-productos");
for (const d of ["uno", "uno-ia"]) { fs.mkdirSync(path.join(RAW, d), { recursive: true }); fs.mkdirSync(path.join(PUB, "img", d), { recursive: true }); }
const stage = process.argv[2] ?? "all", force = process.argv.includes("--force");
const only = (process.argv.find(a => a.startsWith("--only=")) ?? "").slice(7).split(",").filter(Boolean);
const P = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const money = v => "$" + (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(".", ","));

const KEEP = "The product in the attached photo is the seller's real item: keep it EXACTLY identical — same shape, proportions, material, color and shade, finish, label and printed details. Do not redesign, recolor or replace it.";
const REAL = "A natural, believable photo like a great shot taken by the shop owner with a phone: soft daylight, true-to-life color, crisp detail, gentle depth of field. No studio backdrop, no render look, no text, no added logos.";
// Encuadre que pide cada layout (la foto se recorta después a su hueco).
const FRAME = {
  portada: "Vertical frame. The product sits in the LOWER 55% of the frame, large; the UPPER 45% is a calm, plain, softly lit and uncluttered background (plain light wall or soft blur) with nothing in it, where a big headline will go.",
  A: "Vertical frame; the subject centered and fully visible in the middle of the frame with comfortable margin on all sides (it will be cropped to a slightly landscape window).",
  B: "Vertical frame; the subject centered horizontally and tall in the frame (it will be cropped to a narrow vertical strip).",
  C: "Vertical frame. The subject sits in the UPPER 65% of the frame; the LOWER third is calm and fairly DARK (a dark wooden table, deep shadow or dark fabric) so white text can sit there.",
};

export const UNO = [
  { id: "onda-buds", cta: "Pídelos por WhatsApp", slides: [
    { layout: "portada", ink: "dark", kicker: "Nuevos · Onda Buds", title: "Silencio cuando lo necesitas", key: "lo necesitas", sub: "Cancelación de ruido activa",
      shot: "Hero product close-up: the open charging case with both earbuds inside and one earbud resting on the desk in front of it, on a light oak desk, low three-quarter angle, soft morning window light, the case large and sharp, the background a calm softly blurred light wall. No people" },
    { layout: "A", title: "Cancelación de ruido", body: "Bloquea el café, el tráfico y la oficina.", spec: ["ANC", "Activa"],
      shot: "The open charging case with both earbuds inside, seen from straight above on a light oak desk, a corner of a notebook at the edge" },
    { layout: "C", title: "Te los pones y te olvidas", body: "Tres tamaños de almohadilla incluidos.",
      shot: "Close-up of a young woman's ear wearing one of these exact earbuds, her hair tucked behind the ear, warm evening light, the lower part of the frame falls into a dark knit sweater" },
    { layout: "B", title: "30 horas con el estuche", body: "Una carga y te olvidas toda la semana.",
      shot: "The closed charging case standing upright, charging with a white USB-C cable, on a light wooden shelf, the small charging light on" },
    { layout: "A", title: "Tres colores", body: "Salvia, arena y negro.", swatches: true,
      shot: "Three closed charging cases of exactly this design side by side in a row on a light linen cloth, in sage green (the original), warm sand beige and matte black, seen from slightly above" },
    { layout: "ficha" },
  ] },
  { id: "lua-serum", cta: "Pídelo por WhatsApp", slides: [
    { layout: "portada", ink: "dark", kicker: "Sérum de noche · lúa", title: "Tu piel, también de noche", key: "de noche", sub: "Niacinamida y ácido hialurónico",
      shot: "Hero product close-up: the amber bottle standing on a small cream travertine stone block, its dropper lying beside it with one golden drop on the stone, warm side light with a soft leaf shadow, the bottle large and sharp, the background a calm warm beige wall. No people" },
    { layout: "A", title: "Tres gotas bastan", body: "Sobre la piel limpia, antes de dormir.", spec: ["Uso", "Noche"],
      shot: "Close-up of the black dropper lifted just above the open amber bottle, a single golden drop falling from its tip, bottle on a stone bathroom shelf" },
    { layout: "C", title: "Textura ligera", body: "Se absorbe rápido y no pega.",
      shot: "Close-up of the back of a hand with a small glossy drop of the serum being spread by two fingertips, the amber bottle softly out of focus behind, the lower part of the frame in deep warm shadow" },
    { layout: "B", title: "Lo que lleva dentro", body: "Niacinamida y ácido hialurónico.",
      shot: "The amber bottle standing next to its small cream cardboard box with the same 'lúa' label, on a marble bathroom counter, soft morning light" },
    { layout: "A", title: "Parte de tu noche", body: "Un frasco de 30 ml para tu rutina.", spec: ["Tamaño", "30 ml"],
      shot: "The amber bottle on a wooden bedside table next to a small ceramic lamp turned on and a closed book, warm night light" },
    { layout: "ficha" },
  ] },
  { id: "barro-taza", cta: "Pídela por mensaje", slides: [
    { layout: "portada", ink: "dark", kicker: "Taza Mar · Barro Taller", title: "Tu café, en una taza hecha a mano", key: "hecha a mano", sub: "Gres torneado, 350 ml",
      shot: "Hero product close-up: this exact mug full of coffee with a little steam rising, on a light wooden table by a window, low angle so the glaze and the speckled clay base are clearly visible, the mug large and sharp, the background a calm softly blurred light wall. No people" },
    { layout: "A", title: "Torneada a mano", body: "Cada taza sale con su propia forma.", spec: ["Material", "Gres"],
      shot: "This exact mug seen from the side showing the handle and the glaze dripping over the speckled raw clay base, on a light wooden table by a window" },
    { layout: "C", title: "350 ml de café", body: "Lo justo para empezar la mañana.",
      shot: "This exact mug full of black coffee seen from above on a dark walnut table, a few coffee beans beside it, morning light from one side" },
    { layout: "B", title: "Para el día a día", body: "Apta para lavavajillas y microondas.",
      shot: "This exact mug upside down drying on a wooden dish rack next to a kitchen sink, water drops on the glaze, soft daylight" },
    { layout: "A", title: "Tres esmaltes", body: "Cobalto, salvia y óxido.", swatches: true,
      shot: "Three mugs of exactly this shape side by side on a light wooden shelf, glazed in cobalt blue (the original), sage green and rust orange, each with the same speckled raw clay base" },
    { layout: "ficha" },
  ] },
];
const pick = () => UNO.filter(u => !only.length || only.includes(u.id));
const dataUrl = async (file, w = 1024) => "data:image/jpeg;base64," + (await sharp(file).resize({ width: w, height: 1536, fit: "inside" }).flatten({ background: "#ffffff" }).jpeg({ quality: 88 }).toBuffer()).toString("base64");
async function retry(label, fn) {
  for (let a = 1; a <= 4; a++) {
    const t = Date.now();
    try { await fn(); console.log(`✓ ${label} (${Math.round((Date.now() - t) / 1000)}s)`); return true; }
    catch (e) { console.log(`… ${label} intento ${a}: ${e.message.slice(0, 140)}`); if (/422|400/.test(e.message)) return false; await sleep(8000 * a); }
  }
  return false;
}
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async (_, k) => { await sleep(k * 1200); while (i < items.length) await fn(items[i++]); })); }

// 1) fotos: un ángulo por lámina, desde la foto del vendedor.
if (stage === "fotos" || stage === "all") {
  const jobs = pick().flatMap(u => u.slides.map((s, k) => ({ u, s, k })).filter(j => j.s.shot));
  await pool(jobs, 4, async ({ u, s, k }) => {
    const raw = path.join(RAW, "uno", `${u.id}-${k + 1}.png`);
    if (!force && fs.existsSync(raw)) return;
    const ok = await retry(`foto ${u.id}-${k + 1}`, async () => gen(raw, { operation: "edit", image: await dataUrl(path.join(CRAW, "input", `${u.id}.png`)), prompt: `${s.shot}. ${FRAME[s.layout]} ${REAL} ${KEEP}` }));
    if (ok) await sharp(raw).resize({ width: 1080 }).jpeg({ quality: 85, mozjpeg: true }).toFile(path.join(PUB, "img", "uno", `${u.id}-${k + 1}.jpg`));
  });
}

// 2) solo IA: la lámina entera con img-product, el mismo layout descrito con palabras.
const env = Object.fromEntries(fs.readFileSync(path.join(ROOT, ".env"), "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const base = { "Content-Type": "application/json", apikey: env.SUPABASE_PUBLISHABLE_KEY, Origin: "http://localhost:3002" };
let tokenP = null;
async function call(fn, body, auth = true) {
  const token = auth ? await (tokenP ??= call("img-openai", { operation: "session" }, false).then(j => j.access_token)) : env.SUPABASE_PUBLISHABLE_KEY;
  const r = await fetch(`${env.SUPABASE_URL}/functions/v1/${fn}`, { method: "POST", headers: { ...base, Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(`${r.status} ${j.error?.code}: ${j.error?.message}`); return j;
}
const q = s => `"${s}"`;
const NOBOX = "NO floating cards, NO colored rectangles or panels behind the text, NO gradients, NO veils, NO glossy buttons: the typography is part of the page or sits directly on a calm area of the photo, like a premium magazine or a high-end online shop.";
const SAFE = "Keep every text and the logo away from the outer 7% top and bottom bands (the image is trimmed to 4:5).";
function iaPrompt(u, s, k, n) {
  const p = P[u.id], B = BRANDS[p.brand], folio = q(`${String(k + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`);
  const head = `Logo of ${B.name} top-left, exactly as in the logo image, small. Small folio ${folio} top-right.`;
  if (s.layout === "portada") return `Instagram carousel COVER for a single product, ${q(p.name)} by ${B.name}. The photo fills the whole slide edge to edge, full bleed, exactly as photographed. ${head} In the calm upper area of the photo, directly on the photo: small uppercase kicker ${q(s.kicker)}; a huge, elegant headline ${q(s.title)} in ${B.fonts.display} with ${q(s.key)} in the brand color ${B.colors.primary}; one short line ${q(s.sub)}. Near the bottom, small text ${q(money(p.price))} and an editorial swipe cue ${q("Desliza →")} (thin line with arrow). ${NOBOX} ${SAFE}`;
  if (s.layout === "A") return `Instagram carousel slide ${k + 1} for ${q(p.name)} by ${B.name}. MAGAZINE LAYOUT: the page is the brand paper color ${B.colors.bg}. ${head} The product photo sits in a large framed window with softly rounded corners occupying the top 65% of the slide with even margins. Below the photo, printed directly on the page: the headline ${q(s.title)} large in ${B.fonts.display} on the left and the price ${q(money(p.price))} large in the brand color on the right, on the same line; one short line ${q(s.body)} under the headline; then a thin hairline rule and ${s.swatches ? `three small color dots with names ${p.colores.map(([nn]) => q(nn)).join(" ")}` : `one small spec: label ${q(s.spec[0])} and value ${q(s.spec[1])}`}. ${NOBOX} ${SAFE}`;
  if (s.layout === "B") return `Instagram carousel slide ${k + 1} for ${q(p.name)} by ${B.name}. COLUMN LAYOUT: the product photo fills the RIGHT two thirds of the slide, full height, edge to edge. The LEFT third is a plain column in the brand paper color ${B.colors.bg} like a shop label: logo at the top, a short accent line, the headline ${q(s.title)} in ${B.fonts.display} on two or three lines, the line ${q(s.body)}, the price ${q(money(p.price))} large in the brand color, then three spec rows separated by thin hairlines: ${p.specs.map(([a, b]) => `${q(a)} ${q(b)}`).join(", ")}; the handle ${q(B.handle)} small at the bottom. Small folio ${folio}. ${NOBOX} ${SAFE}`;
  if (s.layout === "C") return `Instagram carousel slide ${k + 1} for ${q(p.name)} by ${B.name}. The photo fills the whole slide edge to edge, exactly as photographed. ${head} (both in white). Directly on the calm dark lower part of the photo, in white with no box: the headline ${q(s.title)} large in ${B.fonts.display}, the line ${q(s.body)} under it, and the price ${q(money(p.price))} large on the right. ${NOBOX} ${SAFE}`;
  return `Instagram carousel CLOSING slide for ${q(p.name)} by ${B.name}: the full product sheet. The page is the brand paper color ${B.colors.bg}. ${head} The product exactly as in the packshot image, large in the center with a soft natural shadow, no frame. Above it: the name ${q(p.name)} huge in ${B.fonts.display}. Below it, printed directly on the page: the price ${q(money(p.price))} very large in the brand color${p.oldPrice ? ` with ${q("Antes " + money(p.oldPrice))} crossed out` : ""}; a row of three specs separated by thin vertical hairlines: ${p.specs.map(([a, b]) => `${q(a)} ${q(b)}`).join(", ")}${p.colores ? `; color dots ${p.colores.map(([nn]) => q(nn)).join(" ")}` : ""}; and a text link ${q(u.cta + " →")} underlined in the brand color, with ${q(B.handle)} small under it. ${NOBOX} ${SAFE}`;
}
async function publishIA(raw, out) {
  const core = await sharp(raw).extract({ left: 0, top: 64, width: 1024, height: 1408 }).resize({ height: 1350 }).toBuffer();
  const cw = (await sharp(core).metadata()).width, side = await sharp(raw).resize(1080, 1350, { fit: "cover" }).blur(28).modulate({ brightness: 0.92 }).toBuffer();
  await sharp(side).composite([{ input: core, left: Math.round((1080 - cw) / 2), top: 0 }]).jpeg({ quality: 86, mozjpeg: true }).toFile(out);
}
if (stage === "ia" || stage === "all") {
  const jobs = pick().flatMap(u => u.slides.map((s, k) => ({ u, s, k, n: u.slides.length })));
  await pool(jobs, 4, async ({ u, s, k, n }) => {
    const raw = path.join(RAW, "uno-ia", `${u.id}-${k + 1}.png`);
    if (!force && fs.existsSync(raw)) return;
    const p = P[u.id], photo = s.layout === "ficha" ? path.join(CRAW, "cut", `${u.id}.png`) : path.join(RAW, "uno", `${u.id}-${k + 1}.png`);
    if (!fs.existsSync(photo)) return console.log(`· sin foto ${u.id}-${k + 1}`);
    const refs = [[photo, s.layout === "ficha" ? "product packshot (transparent background)" : "the product photo for this slide"], [path.join(CRAW, "logo", `${p.brand}.png`), `the seller's logo "${BRANDS[p.brand].name}"`]];
    const ok = await retry(`ia ${u.id}-${k + 1}`, async () => {
      const j = await call("img-product", { mode: "ad", prompt: iaPrompt(u, s, k, n).slice(0, 2990), images: await Promise.all(refs.map(([f]) => dataUrl(f))), refRoles: refs.map(r => r[1]), palette: Object.values(BRANDS[p.brand].colors), fonts: `headlines in ${BRANDS[p.brand].fonts.display}, body in ${BRANDS[p.brand].fonts.body}`, quality: "high" });
      fs.writeFileSync(raw, Buffer.from(j.image.split(",")[1], "base64"));
    });
    if (ok) await publishIA(raw, path.join(PUB, "img", "uno-ia", `${u.id}-${k + 1}.jpg`));
  });
}

// 3) data.js para la página.
const ver = f => fs.existsSync(path.join(PUB, f)) ? `${f}?v=${Math.round(fs.statSync(path.join(PUB, f)).mtimeMs / 1000).toString(36)}` : f;
const data = UNO.map(u => ({ id: u.id, cta: u.cta, slides: u.slides.map((s, k) => {
  const { shot, ...rest } = s;
  return { ...rest, photo: shot ? ver(`img/uno/${u.id}-${k + 1}.jpg`) : null, ia: ver(`img/uno-ia/${u.id}-${k + 1}.jpg`) };
}) }));
fs.writeFileSync(path.join(PUB, "uno-data.js"), "window.UNO = " + JSON.stringify(data, null, 1) + ";\n");
console.log("listo");
