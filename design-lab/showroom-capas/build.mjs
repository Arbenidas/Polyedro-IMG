// node design-lab/showroom-capas/build.mjs → apps/web/public/showrooms/showroom-capas/data.js
// Junta el contenido GPT del showroom tech con la piel de cada tema y su recorte IA.
// Logos oficiales (Devicon, SVG) por tema; los temas sin marca conservan su recorte IA.
const LOGOS = { "angular-signals": ["angular-original"], "flutter-arquitectura": ["flutter-original", "dart-original"], "java-virtual-threads": ["java-original"],
  "proyectos-nuevos-2026": ["go-original", "vitejs-original", "astro-original"], "rest-graphql-grpc": ["graphql-plain"], "git-flujo-ramas": ["git-original"],
  "docker-capas": ["docker-original"], "event-loop-js": ["javascript-original"] };
import fs from "node:fs";
import path from "node:path";
const DIR = import.meta.dirname, SRC = path.resolve(DIR, "../showroom-tech/content"), PUB = path.resolve(DIR, "../../apps/web/public/showrooms/showroom-capas");
const SKIN_OF = {
  "angular-signals": "ide", "flutter-arquitectura": "swiss", "java-virtual-threads": "ide", "http-url-viaje": "blueprint",
  "agente-ia-rag": "clay", "proyectos-nuevos-2026": "swiss", "http-status-chuleta": "swiss", "rest-graphql-grpc": "blueprint",
  "git-flujo-ramas": "whiteboard", "docker-capas": "clay", "event-loop-js": "whiteboard", "dato-primer-bug": "archive",
};
const order = Object.keys(SKIN_OF);
const piezas = fs.readdirSync(SRC).filter(f => f.endsWith(".json")).map(f => JSON.parse(fs.readFileSync(path.join(SRC, f), "utf8")))
  .sort((a, b) => order.indexOf(a._slug) - order.indexOf(b._slug))
  .map(c => ({ ...c, _skin: SKIN_OF[c._slug] ?? "ide", _logos: (LOGOS[c._slug] ?? []).map(n => `logos/${n}.svg`), _img: fs.existsSync(path.join(PUB, "img", `${c._slug}.webp`)) ? `img/${c._slug}.webp` : null }));
fs.writeFileSync(path.join(PUB, "data.js"), "window.PIEZAS_TECH = " + JSON.stringify(piezas) + ";\n");
console.log("data.js ·", piezas.length, "piezas");
