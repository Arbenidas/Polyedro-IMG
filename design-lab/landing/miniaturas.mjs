// Copias ligeras (560 px de ancho) de las láminas que muestra la portada.
// Uso: node design-lab/landing/miniaturas.mjs  → escribe apps/web/public/landing/m/ y reescribe las rutas.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "../..");
const pnpm = path.join(root, "node_modules/.pnpm");
const sharpDir = fs.readdirSync(pnpm).find(d => d.startsWith("sharp@"));
const sharp = createRequire(import.meta.url)(path.join(pnpm, sharpDir, "node_modules/sharp"));

const pub = path.join(root, "apps/web/public");
const outDir = path.join(pub, "landing/m");
fs.mkdirSync(outDir, { recursive: true });
const files = ["landing-data.ts", "landing-page.component.html"].map(f => path.join(root, "apps/web/src/app/features/landing", f));
const re = /\/(?:inspiracion|showrooms)\/[\w\-/]+\.(?:webp|jpg|png)/g;

const map = new Map();
for (const f of files) for (const m of fs.readFileSync(f, "utf8").matchAll(re)) {
  const src = m[0];
  if (map.has(src) || !fs.existsSync(path.join(pub, src))) continue;
  map.set(src, "/landing/m/" + path.basename(src).replace(/\.\w+$/, ".webp"));
}
let antes = 0, despues = 0;
for (const [src, dst] of map) {
  const input = path.join(pub, src), output = path.join(pub, dst);
  await sharp(input).resize({ width: 560, withoutEnlargement: true }).webp({ quality: 74 }).toFile(output);
  antes += fs.statSync(input).size; despues += fs.statSync(output).size;
}
for (const f of files) {
  let s = fs.readFileSync(f, "utf8");
  for (const [src, dst] of map) s = s.split(`"${src}"`).join(`"${dst}"`);
  fs.writeFileSync(f, s);
}
console.log(`${map.size} láminas: ${Math.round(antes / 1024)} KB → ${Math.round(despues / 1024)} KB`);
