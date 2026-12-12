// node design-lab/showroom-catalogo/build.mjs → apps/web/public/showrooms/showroom-catalogo/data.js
import fs from "node:fs";
import path from "node:path";
import { BRANDS, PRODUCTS, PIECES } from "./catalog.mjs";
const PUB = path.resolve(import.meta.dirname, "../../apps/web/public/showrooms/showroom-catalogo");
const has = f => fs.existsSync(path.join(PUB, f));
const images = Object.fromEntries(PRODUCTS.map(p => [p.id, {
  input: `img/input/${p.id}.jpg`, clean: `img/clean/${p.id}.jpg`, natural: `img/natural/${p.id}.jpg`, ...(has(`img/pose2/${p.id}.jpg`) ? { pose2: `img/pose2/${p.id}.jpg` } : {}), ...(has(`img/pose3/${p.id}.jpg`) ? { pose3: `img/pose3/${p.id}.jpg` } : {}), scene: `img/scene/${p.id}.jpg`, cut: `img/cut/${p.id}.webp`,
  ...(p.id === "norte-phone5" && has("img/extra/phone-mesa-c.jpg") ? { life: ["mesa", "estante", "trio", "mano", "mostrador"].map(n => `img/extra/phone-${n}-c.jpg`) } : {}),
  ...(p.variantes ? { variants: p.variantes.slice(1).map(([n]) => `img/extra/phone-${n.toLowerCase().replace(/\s+/g, "-")}.webp`) } : {}),
}]));
// Versión por fecha de modificación: el navegador no se queda con fotos viejas tras regenerarlas.
for (const o of Object.values(images)) for (const [k, v] of Object.entries(o)) {
  const ver = f => has(f) ? `${f}?v=${Math.round(fs.statSync(path.join(PUB, f)).mtimeMs / 1000).toString(36)}` : f;
  o[k] = Array.isArray(v) ? v.map(ver) : ver(v);
}
const missing = Object.values(images).flatMap(o => [o.input, o.clean, o.natural, o.scene, o.cut, ...(o.variants ?? [])]).filter(f => !has(f.split('?')[0]));
const EXTRA = {
  "zu-camisas": { closing: "¿Cuál te\nllevas?", closingKey: "llevas", closingCut: "zu-forever" },
  "zu-tenis": { closing: "Elige tu\npar", closingKey: "par", closingCut: "zu-dc" },
  "nativa-lino": { closing: "Fresco todo\nel verano", closingKey: "verano", closingCut: "nativa-camisa-lino" },
  "denim-fits": { closing: "¿Cuál es\ntu fit?", closingKey: "fit", closingCut: "denim-recto" },
  "onda-audio": { closing: "Elige tu\nsonido", closingKey: "sonido", closingCut: "onda-buds" },
  "lua-rutina": { closing: "Tu piel,\nsin complicarte", closingKey: "sin complicarte", closingCut: "lua-serum" },
  "barro-mesa": { closing: "Pon la mesa\na mano", closingKey: "a mano", closingCut: "barro-taza" },
  "volta-setup": { coverImage: "img/extra/volta-kit.jpg", closing: "Tu setup,\nlisto hoy", closingKey: "listo hoy", closingCut: "volta-hub", kicker: "Kit de escritorio" },
};
const pieces = PIECES.map(p => ({ ...p, ...(EXTRA[p.slug] ?? {}) }));
const data = { brands: BRANDS, products: Object.fromEntries(PRODUCTS.map(p => [p.id, p])), images, pieces };
fs.writeFileSync(path.join(PUB, "data.js"), `// Generado por design-lab/showroom-catalogo/build.mjs\nwindow.CATALOGO = ${JSON.stringify(data, null, 1)};\n`);
console.log(`data.js · ${pieces.length} piezas · ${PRODUCTS.length} productos · faltan ${missing.length} imágenes`, missing.slice(0, 8));
