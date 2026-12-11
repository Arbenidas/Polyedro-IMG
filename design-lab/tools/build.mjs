// node design-lab/tools/build.mjs [--gen] [--only=s03,c1] [--guides] [--force=s03-...-cutout]
// Genera las imágenes que falten (función img-openai) y renderiza cada pieza por capas.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import * as R from "./recipes.mjs";
import { SINGLES, CAROUSELS } from "./pieces.mjs";
import { render } from "./render.mjs";
import { gen } from "./img.mjs";

const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));

const ROOT = path.resolve(import.meta.dirname, "..");
const ASSETS = path.join(ROOT, "assets"), OUT = path.join(ROOT, "out");
fs.mkdirSync(ASSETS, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const only = args.only ? String(args.only).split(",") : null;
const force = new Set(args.force ? String(args.force).split(",") : []);
const pick = id => !only || only.some(o => id.startsWith(o));

const assetPath = (id, key) => path.join(ASSETS, `${id}-${key}.png`);
const TRIM = path.join(ASSETS, "trim"); fs.mkdirSync(TRIM, { recursive: true });
/** Recortes: quita el margen transparente para que la capa mida lo que mide el objeto. */
async function trimAll() {
  for (const f of fs.readdirSync(ASSETS).filter(f => f.endsWith(".png"))) {
    const src = path.join(ASSETS, f), dst = path.join(TRIM, f);
    if (fs.existsSync(dst) && fs.statSync(dst).mtimeMs > fs.statSync(src).mtimeMs) continue;
    const meta = await sharp(src).metadata();
    if (!meta.hasAlpha) { fs.copyFileSync(src, dst); continue; }
    const t = await sharp(src).trim({ threshold: 8 }).toBuffer({ resolveWithObject: true });
    const pad = Math.round(Math.max(t.info.width, t.info.height) * 0.02);
    await sharp(t.data).extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(dst);
  }
}
const finalPath = (id, key) => path.join(TRIM, `${id}-${key}.png`);

async function ensureAssets(id, assets) {
  const jobs = Object.entries(assets).filter(([k]) => force.has(`${id}-${k}`) || !fs.existsSync(assetPath(id, k)));
  if (!jobs.length || !args.gen) return;
  await Promise.all(jobs.map(async ([k, body]) => {
    const t = Date.now();
    try { const r = await gen(assetPath(id, k), body); console.log(`  ✓ ${id}-${k} (${r.model}, ${Math.round((Date.now() - t) / 1000)}s)`); }
    catch (e) { console.log(`  ✗ ${id}-${k}: ${e.message}`); }
  }));
}

/** Cambia nombres de imagen ("cutout", "plane"…) por su ruta. */
function resolve(obj, id, keys) {
  if (Array.isArray(obj)) return obj.map(v => resolve(v, id, keys));
  if (obj && typeof obj === "object") return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, (typeof v === "string" && keys.includes(v) && ["src", "img", "cutout", "photo"].includes(k)) ? finalPath(id, v) : resolve(v, id, keys)]));
  return obj;
}

async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); }

const rendered = [];
const _ = null;
const singles = SINGLES.filter(s => pick(s.id)), carousels = CAROUSELS.filter(c => pick(c.id));
await pool([...singles.map(s => ({ id: s.id, assets: s.assets })), ...carousels.map(c => ({ id: c.id, assets: c.assets }))], 4, j => ensureAssets(j.id, j.assets));

await trimAll();
for (const s of singles) {
  const keys = Object.keys(s.assets);
  const p = resolve({ ...Object.fromEntries(keys.map(k => [k, k])), ...s.p }, s.id, keys);
  const spec = { id: s.id, layers: R[s.recipe](p) };
  fs.writeFileSync(path.join(OUT, `${s.id}.layers.json`), JSON.stringify(spec, null, 1));
  render(spec, path.join(OUT, `${s.id}.png`), { guides: !!args.guides });
  rendered.push(path.join(OUT, `${s.id}.png`));
}
for (const c of carousels) {
  const keys = Object.keys(c.assets);
  c.slides.forEach((make, i) => {
    const layers = resolve(make(), c.id, keys);
    const sid = `${c.id}-${String(i + 1).padStart(2, "0")}`;
    fs.writeFileSync(path.join(OUT, `${sid}.layers.json`), JSON.stringify({ id: sid, layers }, null, 1));
    render({ layers }, path.join(OUT, `${sid}.png`), { guides: !!args.guides });
    rendered.push(path.join(OUT, `${sid}.png`));
  });
}

// Hoja de contacto para revisar de un vistazo.
if (rendered.length) {
  const w = 360, h = 450, cols = Math.min(4, rendered.length), rows = Math.ceil(rendered.length / cols);
  const tiles = await Promise.all(rendered.map(async (f, i) => ({ input: await sharp(f).resize(w, h).toBuffer(), left: (i % cols) * (w + 12), top: Math.floor(i / cols) * (h + 12) })));
  const name = args.sheet ?? (only ? only.join("_") : "all");
  await sharp({ create: { width: cols * (w + 12) - 12, height: rows * (h + 12) - 12, channels: 3, background: "#222" } }).composite(tiles).png().toFile(path.join(OUT, `_sheet-${name}.png`));
  console.log(`render: ${rendered.length} láminas → out/_sheet-${name}.png`);
}
