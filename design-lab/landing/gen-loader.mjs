// node design-lab/landing/gen-loader.mjs [--only=id,id] [--force]
// Assets del preloader de la landing: papel amarillo con fibra (la hoja que se rasga)
// y una portada de periódico que aparece debajo. Salida: apps/web/public/landing/loader/*.webp
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { gen } from "../tools/img.mjs";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "../..");
const sharpPkg = fs.readdirSync(path.join(root, "node_modules/.pnpm")).find(d => d.startsWith("sharp@"));
const sharp = require(path.join(root, "node_modules/.pnpm", sharpPkg, "node_modules/sharp"));

const RAW = path.join(root, "design-lab/out/loader-raw");
const OUT = path.join(root, "apps/web/public/landing/loader");
fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
const force = process.argv.includes("--force");
const only = process.argv.find(a => a.startsWith("--only="))?.slice(7).split(",");

const JOBS = {
  papel: {
    operation: "creative",
    aspectRatio: 1.5,
    quality: "high",
    prompt: "Flat top-down scan of a single sheet of saturated golden yellow construction paper (#F2C01C), filling the entire frame edge to edge. Visible natural paper fibers, subtle mottled texture and very faint grain, perfectly even lighting, no shadows, no folds, no objects, no text, no border. Pure texture.",
  },
  periodico: {
    operation: "creative",
    aspectRatio: 1.5,
    quality: "high",
    prompt: "Flat top-down scan of the front page of a vintage Spanish broadsheet newspaper, filling the entire frame edge to edge, no perspective, no shadows, no table. Off-white slightly yellowed newsprint with fine grain. Masthead at the top in a heavy blackletter-free condensed serif: «POLYEDRO». Under it a thin rule with small caps «EDICIÓN DEL ESTUDIO · MADRID». Huge black headline across the page: «TU IDEA, PUBLICADA». Below, a large black-and-white halftone photograph of an old letterpress printing press with stacked paper, and several narrow columns of small grey body text, small subheads and rules, classic 1960s newspaper layout. Only black ink plus one small red (#E3392A) stamp in a corner reading «100%». Crisp, editorial, realistic print.",
  },
};

for (const [id, body] of Object.entries(JOBS)) {
  if (only && !only.includes(id)) continue;
  const raw = path.join(RAW, `${id}.png`);
  if (!fs.existsSync(raw) || force) {
    const t = Date.now();
    await gen(raw, body);
    console.log(`✓ ${id} (${Math.round((Date.now() - t) / 1000)}s)`);
  }
  await sharp(raw).resize(1680, 1120, { fit: "cover" }).webp({ quality: id === "papel" ? 78 : 70 }).toFile(path.join(OUT, `${id}.webp`));
  console.log(`→ ${id}.webp`);
}
