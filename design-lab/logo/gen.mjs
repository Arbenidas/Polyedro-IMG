// node design-lab/logo/gen.mjs [--only=a,b] [--force]
// Propuestas de símbolo para Polyedro con GPT Image (función img-openai, operación creative).
// La función añade "sin texto": el símbolo sale solo y el nombre se compone después en código.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { gen } from "../tools/img.mjs";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "../..");
const sharpPkg = fs.readdirSync(path.join(root, "node_modules/.pnpm")).find(d => d.startsWith("sharp@"));
const sharp = require(path.join(root, "node_modules/.pnpm", sharpPkg, "node_modules/sharp"));

const RAW = path.join(root, "design-lab/out/logo-raw");
const OUT = path.join(root, "design-lab/logo/propuestas");
fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.find(a => a.startsWith("--only="))?.slice(7).split(",");

const BASE = "Professional brand logo symbol for an editorial print studio app called Polyedro. Flat vector logo mark, perfectly centered, crisp clean edges, solid flat colors only, no gradients, no shadows, no texture, no 3D render, no mockup. Must read clearly at 32 px as an app icon.";

const LOGOS = [
  {
    id: "a-facetas",
    palette: ["#E3392A", "#15130F", "#F6C21C"],
    prompt: `${BASE} A bold geometric polyhedron seen straight on as a hexagon split into three rhombus faces (top face vermilion red #E3392A, left face ink black #15130F, right face golden yellow #F6C21C), with a tiny gap of empty space between faces like cut paper pieces. Strong, simple, iconic.`,
  },
  {
    id: "b-papel",
    palette: ["#E3392A", "#2257D4", "#F6C21C", "#15130F"],
    prompt: `${BASE} A polyhedron folded from paper: a hexagonal outline built from four overlapping flat cut-paper triangles in vermilion red #E3392A, cobalt blue #2257D4 and golden yellow #F6C21C, where overlapping areas multiply into darker tones like risograph ink overprint. Playful but precise, editorial collage spirit.`,
  },
  {
    id: "c-sello",
    palette: ["#E3392A", "#15130F"],
    prompt: `${BASE} A hexagonal rubber-stamp style emblem: thick vermilion red #E3392A hexagon border with a clean wireframe polyhedron (three visible faces drawn with ink black #15130F lines) inside. Confident, minimal, two colors only.`,
  },
  {
    id: "d-pliego",
    palette: ["#15130F", "#E3392A"],
    prompt: `${BASE} A minimal monogram-like mark: a single continuous ink black #15130F hexagon outline whose top-right corner folds over like the corner of a printed sheet of paper, revealing a small vermilion red #E3392A triangle. Elegant, Swiss design, lots of negative space.`,
  },
];

for (const logo of LOGOS.filter(l => !only || only.includes(l.id))) {
  const raw = path.join(RAW, `${logo.id}.png`);
  if (!fs.existsSync(raw) || force) {
    const t = Date.now();
    const res = await gen(raw, { operation: "creative", prompt: logo.prompt, palette: logo.palette, aspectRatio: 1, transparent: true, quality: "high" });
    console.log(`✓ ${logo.id} (${res.model}, ${Math.round((Date.now() - t) / 1000)}s)`);
  }
  await sharp(raw).trim().resize(1024, 1024, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(path.join(OUT, `${logo.id}.png`));
  // Vista previa sobre papel crema, como se verá en la web.
  const mark = await sharp(raw).trim().resize(560, 560, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp({ create: { width: 800, height: 800, channels: 4, background: "#F1E9D8" } })
    .composite([{ input: mark, gravity: "center" }]).webp({ quality: 90 }).toFile(path.join(OUT, `${logo.id}-preview.webp`));
}
console.log("Listo:", OUT);
