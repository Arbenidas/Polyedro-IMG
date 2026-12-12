// node design-lab/estilos-portadas/gen.mjs --type=personal|technical|product [--force] [--only=styleId,…]
// Portadas de ejemplo de cada estilo del Studio para cada tipo de publicación, para que la
// persona vea el estilo con contenido como el suyo antes de elegir:
// - personal y technical: img-openai «full-slide» con la imagen de referencia del estilo.
// - product: img-product modo «ad» con la referencia del estilo, la foto limpia de un producto del catálogo y su logo.
// Salida: apps/web/public/styles/<type>/<styleId>.jpg (720×900, 4:5, sin recortar la lámina).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { BRANDS, PRODUCTS } from "../showroom-catalogo/catalog.mjs";
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));
const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) ?? "").split("=")[1] ?? "";
const TYPE = arg("type"), force = process.argv.includes("--force"), only = arg("only").split(",").filter(Boolean);
if (!["personal", "technical", "product"].includes(TYPE)) throw new Error("Usa --type=personal|technical|product");
const DIR = import.meta.dirname, RAW = path.join(DIR, "raw", TYPE), CAT = path.resolve(DIR, "../showroom-catalogo/raw");
const STYLES = path.resolve(DIR, "../../apps/web/public/styles"), OUT = path.join(STYLES, TYPE);
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });

const env = Object.fromEntries(fs.readFileSync(new URL("../../.env", import.meta.url), "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const base = { "Content-Type": "application/json", apikey: env.SUPABASE_PUBLISHABLE_KEY, Origin: "http://localhost:3002" };
let tokenP = null;
async function call(fn, body, auth = true) {
  const token = auth ? await (tokenP ??= call("img-openai", { operation: "session" }, false).then(j => j.access_token)) : env.SUPABASE_PUBLISHABLE_KEY;
  const r = await fetch(`${env.SUPABASE_URL}/functions/v1/${fn}`, { method: "POST", headers: { ...base, Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(`${r.status} ${j.error?.code}: ${j.error?.message}`); return j;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dataUrl = async (file, w = 1024) => "data:image/jpeg;base64," + (await sharp(file).resize({ width: w, height: 1536, fit: "inside" }).flatten({ background: "#ffffff" }).jpeg({ quality: 88 }).toBuffer()).toString("base64");
const money = v => "$" + (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(".", ","));
const P = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));

// Los estilos y su descripción salen del propio Studio, para no duplicarlos.
const src = fs.readFileSync(path.resolve(DIR, "../../apps/web/src/app/features/studio/studio.service.ts"), "utf8");
const STYLE_LIST = [...src.matchAll(/\{ id: "([a-z-]+)", label: "([^"]+)", detail: "([^"]+)", image: "\/styles\/ref-/g)].map(m => ({ id: m[1], label: m[2], detail: m[3] }));

/** Contenido de ejemplo de cada estilo: distinto en cada uno para que la galería no se repita. */
const CONTENT = {
  personal: {
    "desk-collage": ["3 hábitos que me hicieron constante", "Lo que cambió en un año"],
    "zine-process": ["Mi proceso creativo, sin filtros", "De la idea al boceto"],
    "retro-postit": ["Lo que aprendí en mi primer año freelance", "5 notas para mi yo de hace un año"],
    "mixed-media": ["El error que casi me hace renunciar", "Y lo que hice después"],
    "swiss-grid": ["Menos, pero mejor", "Cómo recorté mi agenda a la mitad"],
    "maximalism": ["Lo que nadie te dice de emprender", "Versión sin filtro"],
    "fluid-editorial": ["Mi rutina de mañana", "5 pasos antes de las 8"],
    "naive-imperfect": ["Hecho es mejor que perfecto", "Una lección que tardé en aprender"],
    "desk-photo": ["Mi espacio de trabajo, explicado", "Lo que uso cada día"],
    "web-card": ["Por qué dejé de publicar todos los días", "Y por qué crecí más"],
    "paper-folder": ["Cómo organizo mi semana", "Mi sistema en una carpeta"],
    "composition-guide": ["Cómo hago mis fotos con el móvil", "3 reglas que siempre sigo"],
    "sticker-desk": ["5 libros que cambiaron mi forma de trabajar", "Para leer este año"],
    "editorial-paper": ["Cómo digo que no sin culpa", "Una guía honesta"],
    "photo-editorial": ["Empezar de nuevo a los 30", "Lo que me llevo"],
    "swiss-editorial": ["Mi checklist antes de publicar", "7 puntos que reviso siempre"],
    "data-editorial": ["1 año, 365 publicaciones", "Lo que me enseñaron los números"],
    "anatomy-grid": ["Anatomía de un buen día", "Las partes que no negocio"],
    "clay-editorial": ["Mi método para no procrastinar", "Pequeños pasos, todos los días"],
  },
  technical: {
    "desk-collage": ["Git en 5 comandos", "Lo mínimo para trabajar en equipo"],
    "zine-process": ["Cómo se diseña una API", "Del boceto al contrato"],
    "retro-postit": ["Atajos de VS Code que uso a diario", "Ahorra una hora por semana"],
    "mixed-media": ["Qué es un LLM", "Explicado sin tecnicismos"],
    "swiss-grid": ["SQL vs NoSQL", "Cuándo usar cada una"],
    "maximalism": ["10 errores de seguridad comunes", "Y cómo evitarlos"],
    "fluid-editorial": ["Cómo funciona DNS", "De un nombre a una IP"],
    "naive-imperfect": ["Qué es una API, con dibujos", "Para que lo entienda cualquiera"],
    "desk-photo": ["Mi setup para programar", "Hardware y software"],
    "web-card": ["API REST vs MCP", "Por qué cambia cómo conectamos servicios"],
    "paper-folder": ["Docker en una carpeta", "Imágenes, contenedores y volúmenes"],
    "composition-guide": ["Cómo leer un diagrama de red", "Paso a paso"],
    "sticker-desk": ["Extensiones de Chrome para devs", "Las 6 que más uso"],
    "editorial-paper": ["Supabase vs Firebase", "Cuál conviene para tu proyecto"],
    "photo-editorial": ["Qué es la nube, de verdad", "Servidores de otra persona"],
    "swiss-editorial": ["Checklist antes de subir a producción", "8 pasos"],
    "data-editorial": ["El 70 % del tiempo es depurar", "Datos de 2.000 desarrolladores"],
    "anatomy-grid": ["Anatomía de una URL", "Cada parte, explicada"],
    "clay-editorial": ["Cómo funciona un índice en una base de datos", "Explicado con un libro"],
  },
  product: {
    "photo-editorial": ["lua-serum", "Calm cinematic still life with lots of air above the product"],
    "composition-guide": ["barro-taza", "Bright overhead flat-lay with dotted composition guides and small labels"],
    "desk-photo": ["onda-over", "Real desk setup photo, minimal text"],
    "editorial-paper": ["nativa-camisa-lino", "Cream magazine page with orange accents"],
    "fluid-editorial": ["lua-crema", "Minimal page with a fluid organic mask framing the product photo"],
    "clay-editorial": ["volta-powerbank", "Warm matte clay set around the product"],
    "swiss-grid": ["denim-recto", "Strict Swiss grid, bold type, high impact"],
    "sticker-desk": ["onda-buds", "Overhead desk photo with stickers and hand lettering around the product"],
    "desk-collage": ["nativa-oxford", "Green cutting mat collage with paper cutouts and tape strips"],
    "zine-process": ["barro-jarron", "Warm photo zine with serif type and hand doodles"],
    "retro-postit": ["volta-gan", "Retro object with handwritten post-it notes"],
    "mixed-media": ["denim-cargo", "Black and white halftone cutout with bold color blocks and marker"],
    "maximalism": ["kora-k1", "Torn paper layers, multiply colors and scribbles"],
    "naive-imperfect": ["lua-spf", "Hand-drawn crayon and riso print look"],
    "web-card": ["norte-phone5", "Serif headline, a search bar and an annotated screenshot card"],
    "paper-folder": ["norte-watch", "Paper folder with serif type and scribbles"],
    "swiss-editorial": ["volta-hub", "White page, orange accents and Swiss checkboxes"],
    "data-editorial": ["onda-mini", "Monumental number and a data bar"],
    "anatomy-grid": ["lua-limpiador", "Card with highlights and callout labels pointing at product parts"],
  },
};

const sharedRules = `SAFE AREA: the image will be shown at 4:5 — keep every text and the main subject out of the top 10% and the bottom 10% of the image. All texts in Spanish, spelled exactly, crisp and legible; nothing else written.`;

function personalPrompt(s, [title, sub]) {
  return `Cover slide (first slide) of an Instagram carousel for a PERSONAL BRAND (a creator sharing their own experience, warm and first person). Style: ${s.label} — ${s.detail}. Headline ${JSON.stringify(title)} and the short subtitle ${JSON.stringify(sub)}; a small swipe hint "Desliza →" and a small handle "@tu.marca". Visual: a scene or objects that clearly illustrate the topic (personal, human, everyday life); if a person appears, natural and relatable, never a stock-photo pose. ${sharedRules}`;
}
function technicalPrompt(s, [title, sub]) {
  return `Cover slide (first slide) of an Instagram carousel that TEACHES a technical topic (clear, precise, educational). Style: ${s.label} — ${s.detail}. Headline ${JSON.stringify(title)} and the short subtitle ${JSON.stringify(sub)}; a small swipe hint "Desliza →". Visual: an accurate, simple diagram, comparison, interface or object that explains the topic at a glance (no fake code walls, no random glowing circuits). ${sharedRules}`;
}
function productPrompt(p, look) {
  return [
    `Cover slide (first slide) of an Instagram product carousel, vertical. Visual style: exactly the style of reference image #1 — ${look}: reproduce its background treatment, typography style, graphic accents, layout system and print finish, but with NEW content (never copy its texts, topic or objects).`,
    `THE PRODUCT IS THE HERO: the product of image #2 large and dominant, reproduced exactly, sharp and fully visible, never covered by text. No people.`,
    `TEXT: the headline ${JSON.stringify(p.name)}, the price ${JSON.stringify(money(p.price))} clearly visible, and a small swipe hint "Desliza →". The brand logo of image #3 small at the top-left.`,
    sharedRules,
  ].join(" ");
}

async function render(s) {
  const c = CONTENT[TYPE][s.id]; if (!c) return null;
  const ref = await dataUrl(path.join(STYLES, `ref-${s.id}.jpg`));
  if (TYPE === "product") {
    const p = P[c[0]], B = BRANDS[p.brand];
    const refs = [[ref, "the STYLE reference (look only)"], [await dataUrl(path.join(CAT, "clean", `${p.id}.png`)), `the seller's product "${p.name}"`], [await dataUrl(path.join(CAT, "logo", `${p.brand}.png`)), `the seller's logo "${B.name}"`]];
    return (await call("img-product", { mode: "ad", prompt: productPrompt(p, c[1]).slice(0, 2990), images: refs.map(r => r[0]), refRoles: refs.map(r => r[1]), palette: Object.values(B.colors), quality: "high" })).image;
  }
  const prompt = TYPE === "personal" ? personalPrompt(s, c) : technicalPrompt(s, c);
  return (await call("img-openai", { operation: "full-slide", prompt, style: `${s.label}: ${s.detail}.`, slideIndex: 0, slideCount: 6, referenceImage: ref, referenceKind: "style", quality: "high" })).image;
}

/** 1024×1536 (2:3) → 720×900 (4:5) sin recortar: la lámina entera al centro y los lados con la misma imagen desenfocada. */
async function publish(raw, out) {
  const fg = await sharp(raw).resize({ height: 900 }).toBuffer(), w = (await sharp(fg).metadata()).width;
  const bg = await sharp(raw).resize(720, 900, { fit: "cover" }).blur(28).modulate({ brightness: 0.92 }).toBuffer();
  await sharp(bg).composite([{ input: fg, left: Math.round((720 - w) / 2), top: 0 }]).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
}

const todo = STYLE_LIST.filter(s => !only.length || only.includes(s.id));
let next = 0;
// 5 a la vez: suficiente para ir rápido sin chocar con el límite de OpenAI.
await Promise.all(Array.from({ length: 5 }, async () => {
  while (next < todo.length) {
    const s = todo[next++], raw = path.join(RAW, `${s.id}.png`), out = path.join(OUT, `${s.id}.jpg`);
    if (force || !fs.existsSync(raw)) {
      for (let a = 1; a <= 3; a++) {
        try {
          const t = Date.now(), image = await render(s); if (!image) break;
          fs.writeFileSync(raw, Buffer.from(image.split(",")[1], "base64"));
          console.log(`✓ ${TYPE} · ${s.id} (${Math.round((Date.now() - t) / 1000)}s)`); break;
        } catch (e) { console.log(`… ${TYPE} · ${s.id} intento ${a}: ${e.message.slice(0, 160)}`); if (/422|400/.test(e.message)) break; await sleep(9000 * a); }
      }
    }
    if (fs.existsSync(raw)) await publish(raw, out);
  }
}));
console.log(`listo ${TYPE}: ${fs.readdirSync(OUT).length} portadas`);
