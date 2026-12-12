// node design-lab/showroom-v2/gen-images.mjs [--force]
// Por cada content/<slug>.json pide a GPT Image (función img-openai, operación creative):
//   hero  → imagen protagonista vertical (sin texto, con aire planeado)
//   objeto → objeto icónico recortado (fondo transparente)
// y deja versiones ligeras en apps/web/public/showrooms/showroom-v2/img/.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { creative } from "../tools/img.mjs";
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));
const DIR = import.meta.dirname, RAW = path.join(DIR, "img"), PUB = path.resolve(DIR, "../../apps/web/public/showrooms/showroom-v2/img");
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(PUB, { recursive: true });
const force = process.argv.includes("--force");
const only = process.argv.find(a => a.startsWith("--only="))?.slice(7).split(",");

const jobs = [];
for (const f of fs.readdirSync(path.join(DIR, "content")).filter(f => f.endsWith(".json"))) {
  const slug = f.replace(/\.json$/, "");
  if (only && !only.some(o => slug.startsWith(o))) continue;
  const c = JSON.parse(fs.readFileSync(path.join(DIR, "content", f), "utf8"));
  const pal = Object.values(c.paleta).filter(v => /^#[0-9a-f]{6}$/i.test(v));
  const style = c.imagen.estilo;
  jobs.push({ slug, key: "hero", body: { prompt: `${c.imagen.hero}. Vertical editorial composition: the subject sits in the lower 60% of the frame, the upper 35% is calm, uncluttered negative space`, style, palette: pal, aspectRatio: 0.8, quality: "high" } });
  jobs.push({ slug, key: "objeto", body: { prompt: `${c.imagen.objeto}. A single iconic object, three-quarter view, crisp studio light, realistic materials`, style, palette: pal, transparent: true, aspectRatio: 1, quality: "high" } });
}
await Promise.all(jobs.map(async j => {
  const raw = path.join(RAW, `${j.slug}-${j.key}.png`);
  if (!force && fs.existsSync(raw)) { /* ya generada */ }
  else {
    const t = Date.now();
    try { const r = await creative(raw, j.body); console.log(`✓ ${j.slug}-${j.key} (${r.model}, ${Math.round((Date.now() - t) / 1000)}s)`); }
    catch (e) { console.log(`✗ ${j.slug}-${j.key}: ${e.message}`); return; }
  }
  if (j.key === "hero") await sharp(raw).resize({ width: 1080 }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(PUB, `${j.slug}-hero.jpg`));
  else {
    const t = await sharp(raw).trim({ threshold: 8 }).toBuffer();
    await sharp(t).resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(PUB, `${j.slug}-objeto.webp`));
  }
}));
