// node design-lab/showroom-v2/build.mjs → apps/web/public/showrooms/showroom-v2/data.js
import fs from "node:fs";
import path from "node:path";
const DIR = import.meta.dirname, PUB = path.resolve(DIR, "../../apps/web/public/showrooms/showroom-v2");
const pieces = fs.readdirSync(path.join(DIR, "content")).filter(f => f.endsWith(".json")).sort().map(f => {
  const slug = f.replace(/\.json$/, "");
  const content = JSON.parse(fs.readFileSync(path.join(DIR, "content", f), "utf8"));
  const has = n => fs.existsSync(path.join(PUB, "img", n));
  return { slug, content, images: { hero: has(`${slug}-hero.jpg`) ? `img/${slug}-hero.jpg` : null, objeto: has(`${slug}-objeto.webp`) ? `img/${slug}-objeto.webp` : null } };
});
fs.writeFileSync(path.join(PUB, "data.js"), "window.PIEZAS = " + JSON.stringify(pieces) + ";\n");
console.log(`data.js · ${pieces.length} temas`);
