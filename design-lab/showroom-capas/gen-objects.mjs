// node design-lab/showroom-capas/gen-objects.mjs [--force]
// Recortes IA (fondo transparente) que el showroom de capas usa como capa `image` editable.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { creative } from "../tools/img.mjs";
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));
const DIR = import.meta.dirname, RAW = path.join(DIR, "raw"), PUB = path.resolve(DIR, "../../apps/web/public/showrooms/showroom-capas/img");
const STUDIO = "single isolated object, three-quarter view, crisp soft studio light, realistic matte materials, subtle contact shadow, no text, no logos";
export const OBJECTS = {
  "angular-signals": "a small matte crimson ceramic sculpture of a lightning bolt standing upright on a tiny round base",
  "flutter-arquitectura": "three rounded rectangular matte clay tiles stacked with gaps like floating layers, in sky blue, mid blue and navy",
  "java-virtual-threads": "a vintage white enamel coffee mug with a thin rust-orange rim and a wisp of steam",
  "agente-ia-rag": "isometric matte clay miniature: a small server block in terracotta next to a teal database cylinder",
  "proyectos-nuevos-2026": "a single oversized mechanical keyboard keycap in warm off-white with a vermilion top face",
  "git-flujo-ramas": "a black whiteboard marker pen lying diagonally with its cap off beside it",
  "docker-capas": "isometric matte clay miniature of a blue shipping container with three stacked translucent layer slabs on top",
  "event-loop-js": "a yellow highlighter marker pen lying diagonally with its cap off",
  "dato-primer-bug": "a vintage moth specimen taped with a strip of yellowed tape onto a small aged paper card",
};
const force = process.argv.includes("--force");
await Promise.all(Object.entries(OBJECTS).map(async ([slug, prompt], i) => {
  await new Promise(r => setTimeout(r, i * 1200));
  const raw = path.join(RAW, `${slug}.png`);
  if (force || !fs.existsSync(raw)) {
    const t = Date.now();
    try { await creative(raw, { prompt: `${prompt}. ${STUDIO}`, transparent: true, aspectRatio: 1, quality: "high" }); console.log(`✓ ${slug} (${Math.round((Date.now() - t) / 1000)}s)`); }
    catch (e) { console.log(`✗ ${slug}: ${e.message}`); return; }
  }
  const trimmed = await sharp(raw).trim({ threshold: 8 }).toBuffer();
  await sharp(trimmed).resize({ width: 820, height: 820, fit: "inside", withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(PUB, `${slug}.webp`));
}));
