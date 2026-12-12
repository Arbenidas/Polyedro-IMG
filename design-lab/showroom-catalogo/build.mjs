// node design-lab/showroom-catalogo/build.mjs → apps/web/public/showroom-catalogo/data.js
import fs from "node:fs";
import path from "node:path";
import { BRANDS, PRODUCTS, PIECES } from "./catalog.mjs";
const PUB = path.resolve(import.meta.dirname, "../../apps/web/public/showroom-catalogo");
const has = f => fs.existsSync(path.join(PUB, f));
const images = Object.fromEntries(PRODUCTS.map(p => [p.id, {
  input: `img/input/${p.id}.jpg`, scene: `img/scene/${p.id}.jpg`, cut: `img/cut/${p.id}.webp`,
  ...(p.variantes ? { variants: p.variantes.slice(1).map(([n]) => `img/extra/phone-${n.toLowerCase().replace(/\s+/g, "-")}.webp`) } : {}),
}]));
const missing = Object.values(images).flatMap(o => [o.input, o.scene, o.cut, ...(o.variants ?? [])]).filter(f => !has(f));
const EXTRA = {
  "nativa-lino": { closing: "Fresco todo\nel verano", closingKey: "verano", closingCut: "nativa-camisa-lino" },
  "denim-fits": { closing: "¿Cuál es\ntu fit?", closingKey: "fit", closingCut: "denim-recto" },
  "volta-setup": { coverImage: "img/extra/volta-kit.jpg", closing: "Tu setup,\nlisto hoy", closingKey: "listo hoy", closingCut: "volta-hub", kicker: "Kit de escritorio" },
};
const pieces = PIECES.map(p => ({ ...p, ...(EXTRA[p.slug] ?? {}) }));
const data = { brands: BRANDS, products: Object.fromEntries(PRODUCTS.map(p => [p.id, p])), images, pieces };
fs.writeFileSync(path.join(PUB, "data.js"), `// Generado por design-lab/showroom-catalogo/build.mjs\nwindow.CATALOGO = ${JSON.stringify(data, null, 1)};\n`);
console.log(`data.js · ${pieces.length} piezas · ${PRODUCTS.length} productos · faltan ${missing.length} imágenes`, missing.slice(0, 8));
