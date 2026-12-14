// node design-lab/landing/gen-novedades.mjs [--only=id,id] [--force]
// Recortes y texturas para «Cinco cambios» y la Rueda: grabados vintage en trama con borde
// de sticker blanco (mismo estilo que el collage del editor), cinta adhesiva y cartón kraft.
// Salida: apps/web/public/landing/nuevo/*.webp
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { gen } from "../tools/img.mjs";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "../..");
const sharpPkg = fs.readdirSync(path.join(root, "node_modules/.pnpm")).find(d => d.startsWith("sharp@"));
const sharp = require(path.join(root, "node_modules/.pnpm", sharpPkg, "node_modules/sharp"));
const RAW = path.join(root, "design-lab/out/novedades-raw");
const OUT = path.join(root, "apps/web/public/landing/nuevo");
fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
const force = process.argv.includes("--force");
const only = process.argv.find(a => a.startsWith("--only="))?.slice(7).split(",");

const CUT = "Vintage black-and-white halftone engraving illustration, like a cut-out from an old 1950s catalogue, fine dot screen and crosshatching, high contrast, centered single object, die-cut with a thick clean white sticker border around the silhouette, isolated on a transparent background, no text, no shadow.";
const JOBS = {
  maquina: { operation: "creative", transparent: true, aspectRatio: 1, quality: "high", prompt: `A vintage typewriter with a sheet of paper in it. ${CUT}` },
  polaroid: { operation: "creative", transparent: true, aspectRatio: 1, quality: "high", prompt: `A vintage instant camera ejecting a blank instant photo. ${CUT}` },
  tipos: { operation: "creative", transparent: true, aspectRatio: 1, quality: "high", prompt: `A wooden letterpress type case drawer with metal type blocks and a composing stick. ${CUT}` },
  sellos: { operation: "creative", transparent: true, aspectRatio: 1, quality: "high", prompt: `Three vintage wooden rubber stamps standing next to a round ink pad. ${CUT}` },
  pincel: { operation: "creative", transparent: true, aspectRatio: 1, quality: "high", prompt: `A fan of paper color swatch cards held together by a metal rivet, next to a flat paint brush. ${CUT}` },
  cinta: { operation: "creative", transparent: true, aspectRatio: 2, quality: "high", prompt: "A single torn strip of semi-transparent beige masking tape, flat top-down, with ragged torn ends and subtle paper texture, isolated on a transparent background, no text, no shadow." },
  kraft: { operation: "creative", aspectRatio: 1.5, quality: "high", prompt: "Flat top-down scan of uncoated recycled kraft cardboard paper filling the entire frame edge to edge: warm light brown, visible fibers and specks, very even lighting, no folds, no objects, no text, no border. Pure texture." },
};
await Promise.all(Object.entries(JOBS).map(async ([id, body]) => {
  if (only && !only.includes(id)) return;
  const raw = path.join(RAW, `${id}.png`);
  if (!fs.existsSync(raw) || force) {
    const t = Date.now();
    await gen(raw, body);
    console.log(`✓ ${id} (${Math.round((Date.now() - t) / 1000)}s)`);
  }
  const out = path.join(OUT, `${id}.webp`);
  if (id === "kraft") await sharp(raw).resize(1200, 800, { fit: "cover" }).webp({ quality: 74 }).toFile(out);
  else await sharp(raw).trim().resize(560, 560, { fit: "inside" }).webp({ quality: 86 }).toFile(out);
  console.log(`→ ${id}.webp`);
}));
