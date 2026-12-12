// node design-lab/showroom-catalogo/gen.mjs [inputs|derived|all] [--force] [--only=id,id]
// 1) inputs: la foto que sube el vendedor (entrada simulada, como la tomaría con su móvil).
// 2) derived: a partir de ESA foto, la escena de campaña y el recorte sin fondo, conservando
//    el producto (operación `edit` de img-openai, con la foto como referencia).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { creative, gen } from "../tools/img.mjs";
import { PRODUCTS, PIECES } from "./catalog.mjs";
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));
const DIR = import.meta.dirname, RAW = path.join(DIR, "raw"), PUB = path.resolve(DIR, "../../apps/web/public/showroom-catalogo/img");
for (const d of ["input", "scene", "cut", "extra", "clean"]) { fs.mkdirSync(path.join(RAW, d), { recursive: true }); fs.mkdirSync(path.join(PUB, d), { recursive: true }); }
const stage = process.argv[2] ?? "all", force = process.argv.includes("--force");
const only = (process.argv.find(a => a.startsWith("--only=")) ?? "").slice(7).split(",").filter(Boolean);
const pick = list => only.length ? list.filter(p => only.includes(p.id)) : list;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const KEEP = "The product in the attached photo is the seller's real item: keep it EXACTLY identical — same shape, cut, proportions, material, color and shade, stitching, buttons, ports, patches and embroidered details. Do not redesign, recolor or replace it.";

async function retry(label, fn) {
  for (let a = 1; a <= 4; a++) {
    const t = Date.now();
    try { await fn(); console.log(`✓ ${label} (${Math.round((Date.now() - t) / 1000)}s)`); return true; }
    catch (e) { console.log(`… ${label} intento ${a}: ${e.message.slice(0, 140)}`); if (/422|content_policy|400/.test(e.message)) return false; await sleep(8000 * a); }
  }
  return false;
}
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async (_, k) => { await sleep(k * 1500); while (i < items.length) await fn(items[i++]); })); }
const dataUrl = async file => "data:image/jpeg;base64," + (await sharp(file).resize({ width: 1024, height: 1536, fit: "inside" }).flatten({ background: "#ffffff" }).jpeg({ quality: 90 }).toBuffer()).toString("base64");
const toJpg = (src, dst, w = 1080) => sharp(src).resize({ width: w, withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toFile(dst);
const toCut = async (src, dst) => sharp(await sharp(src).trim({ threshold: 8 }).toBuffer()).resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 92 }).toFile(dst);

if (stage === "inputs" || stage === "all") {
  await pool(pick(PRODUCTS), 4, async p => {
    const raw = path.join(RAW, "input", `${p.id}.png`);
    if (!force && fs.existsSync(raw)) return;
    if (await retry(`foto ${p.id}`, () => creative(raw, { prompt: p.foto, aspectRatio: 0.67, quality: "high", style: "Honest documentary product snapshot, true-to-life colors, no styling, no props beyond what is described." })))
      await toJpg(raw, path.join(PUB, "input", `${p.id}.jpg`), 720);
  });
}

// 1b) clean: la MISMA foto del vendedor, retocada (fondo limpio, luz pareja, sin arrugas).
if (stage === "clean" || stage === "all") {
  await pool(pick(PRODUCTS), 4, async p => {
    const input = path.join(RAW, "input", `${p.id}.png`), raw = path.join(RAW, "clean", `${p.id}.png`);
    if (!fs.existsSync(input) || (!force && fs.existsSync(raw))) return;
    const worn = /wearing/.test(p.foto);
    const ok = await retry(`retoque ${p.id}`, async () => gen(raw, { operation: "edit", image: await dataUrl(input),
      prompt: `Professional e-commerce retouch of this exact photo. Keep the same framing, the same ${worn ? "person, pose and expression" : "product position and angle"}, and the product filling the frame. Replace the messy background with a seamless, clean, softly lit studio backdrop in a light neutral tone close to the original, with a soft natural shadow; even, flattering diffused light; correct white balance and true-to-life color; remove wrinkles, lint, dust, reflections and clutter. Crisp detail, high-end catalog finish. Do not add props or decoration. ${KEEP}` }));
    if (ok) await toJpg(raw, path.join(PUB, "clean", `${p.id}.jpg`), 1080);
  });
}

if (stage === "derived" || stage === "all") {
  const jobs = [];
  for (const p of pick(PRODUCTS)) {
    const input = path.join(RAW, "input", `${p.id}.png`);
    if (!fs.existsSync(input)) { console.log(`· sin foto de entrada: ${p.id}`); continue; }
    jobs.push({ label: `escena ${p.id}`, raw: path.join(RAW, "scene", `${p.id}.png`), pub: path.join(PUB, "scene", `${p.id}.jpg`), body: async () => ({ operation: "edit", image: await dataUrl(input), prompt: `${p.escena}. ${KEEP} Vertical 4:5 framing with calm space above the subject.` }), out: toJpg });
    const worn = /wearing/.test(p.foto);
    jobs.push({ label: `recorte ${p.id}`, raw: path.join(RAW, "cut", `${p.id}.png`), pub: path.join(PUB, "cut", `${p.id}.webp`), body: async () => ({ operation: "edit", image: await dataUrl(input), transparent: true,
      prompt: `${worn ? "Show only the garment from the photo as a clean invisible-mannequin (ghost mannequin) e-commerce packshot, front view, no person" : "Show only the product from the photo as a clean e-commerce packshot, front three-quarter view"}, isolated on a fully transparent background, the whole product inside the frame with generous margin, soft natural studio light. ${KEEP}` }), out: toCut });
  }
  // Variantes de color del teléfono (el vendedor las lista en su ficha).
  const phone = PRODUCTS.find(p => p.id === "norte-phone5");
  if (!only.length || only.includes("norte-phone5")) for (const [name, hex] of phone.variantes.slice(1)) {
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    jobs.push({ label: `variante ${slug}`, raw: path.join(RAW, "extra", `phone-${slug}.png`), pub: path.join(PUB, "extra", `phone-${slug}.webp`), after: "recorte norte-phone5",
      body: async () => ({ operation: "edit", image: await dataUrl(path.join(RAW, "cut", "norte-phone5.png")), transparent: true, prompt: `The exact same smartphone, same angle, shape, camera module and finish, only the back color changed to ${name} (${hex}) matte. Isolated on a fully transparent background with generous margin.` }), out: toCut });
  }
  // Portada del kit volta: las cuatro fotos de entrada en una sola referencia.
  const kit = PIECES.find(p => p.slug === "volta-setup");
  if (!only.length && !process.argv.includes("--nokit")) jobs.push({ label: "kit volta", raw: path.join(RAW, "extra", "volta-kit.png"), pub: path.join(PUB, "extra", "volta-kit.jpg"),
    body: async () => {
      const tiles = await Promise.all(kit.products.map(id => sharp(path.join(RAW, "input", `${id}.png`)).resize(512, 768, { fit: "cover" }).toBuffer()));
      const grid = await sharp({ create: { width: 1024, height: 1536, channels: 3, background: "#ffffff" } }).composite(tiles.map((b, i) => ({ input: b, left: (i % 2) * 512, top: Math.floor(i / 2) * 768 }))).jpeg({ quality: 88 }).toBuffer();
      return { operation: "edit", image: "data:image/jpeg;base64," + grid.toString("base64"), prompt: `The attached image is a grid of four separate product photos from one seller (braided cable, GaN charger, power bank, USB-C hub). Create one product campaign photo with all four exact products arranged neatly on a dark charcoal desk next to a laptop, top-down three-quarter view, moody soft light with lime green accents. ${KEEP} Every one of the four products must keep its exact look.` };
    }, out: toJpg });

  const done = new Set();
  await pool(jobs.sort((a, b) => !!a.after - !!b.after), 4, async j => {
    if (j.after) while (!done.has(j.after) && !fs.existsSync(path.join(RAW, "cut", "norte-phone5.png"))) await sleep(4000);
    if (force || !fs.existsSync(j.raw)) { const ok = await retry(j.label, async () => { await gen(j.raw, await j.body()); }); if (!ok) return; }
    done.add(j.label);
    await j.out(j.raw, j.pub);
  });
}
console.log("listo");
