// node design-lab/logo/gen-v2.mjs [--only=a,b] [--force]
// Segunda ronda de símbolos para Polyedro, llamando directo a la API de imágenes de OpenAI
// con OPENAI_API_KEY (entorno o .env); si no hay, usa la función img-openai.
// Idea de marca: una idea se convierte en imágenes y luego en publicaciones listas para redes.
// No tiene que ser un poliedro: buscamos un símbolo propio, simple y legible a 32 px.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "../..");
const sharpPkg = fs.readdirSync(path.join(root, "node_modules/.pnpm")).find(d => d.startsWith("sharp@"));
const sharp = require(path.join(root, "node_modules/.pnpm", sharpPkg, "node_modules/sharp"));

const env = Object.fromEntries(fs.readFileSync(path.join(root, ".env"), "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const KEY = process.env.OPENAI_API_KEY || env.OPENAI_API_KEY;
// Sin clave local se usa la función img-openai (misma API de OpenAI, cuenta para el tope diario).
const { gen } = KEY ? {} : await import("../tools/img.mjs");

const RAW = path.join(root, "design-lab/out/logo-raw-v2");
const OUT = path.join(root, "design-lab/logo/propuestas-v2");
fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.find(a => a.startsWith("--only="))?.slice(7).split(",");

const BASE = "Professional brand logo symbol for Polyedro, an AI studio that turns one idea into images and then into ready-to-post social media carousels. Flat vector logo mark, perfectly centered on a transparent background, crisp clean edges, solid flat colors, no text, no letters except where explicitly requested, no mockup, no background shapes. Must stay recognizable at 32 px as an app icon. Modern, confident, timeless, like a top design agency mark.";

const LOGOS = [
  {
    id: "a-chispa-p",
    prompt: `${BASE} A bold lowercase letter "p" monogram in ink black #15130F with rounded geometric construction; the counter (hole) of the p is a small four-pointed spark in vermilion red #E3392A, as if an idea sparks inside the letter. Minimal, two colors.`,
  },
  {
    id: "b-pila-chispa",
    prompt: `${BASE} Three rounded-corner portrait cards (4:5 ratio) fanned slightly like a social media carousel, the back two in ink black #15130F and warm grey, the front card vermilion red #E3392A, and a small four-pointed spark breaking out of the top-right corner of the front card. Simple, iconic, flat.`,
  },
  {
    id: "c-pliegue",
    prompt: `${BASE} A single sheet of paper with a folded corner whose silhouette forms an abstract lowercase "p"; the folded flap is vermilion red #E3392A, the sheet is ink black #15130F. Elegant negative space, Swiss editorial design.`,
  },
  {
    id: "d-burbuja",
    prompt: `${BASE} A rounded speech-bubble shape (idea) that morphs on its right side into a stack of two portrait image frames (publication), drawn as one continuous bold ink black #15130F shape with a vermilion red #E3392A dot as the spark of the idea. Friendly but premium.`,
  },
  {
    id: "e-vidrio",
    prompt: `${BASE} Exception to flat colors: a frosted glass app-icon symbol. A rounded lowercase "p" made of thick translucent frosted glass with soft refraction and a subtle inner glow, sitting on a vermilion red #E3392A to warm orange glow behind it; crisp highlight edges. Modern glassmorphism icon, clean, no clutter.`,
  },
  {
    id: "f-semilla",
    prompt: `${BASE} An abstract mark: a small solid circle (the idea) on the left growing into a bold rounded square frame on the right (the publication), connected by a smooth curved stroke so the whole forms a stylized lowercase "p". Ink black #15130F with the circle in vermilion red #E3392A. Geometric, balanced, Pentagram-style.`,
  },
  // Ronda 2: combinación de b-pila-chispa (pila de láminas + chispa) y c-pliegue (p de papel con esquina doblada).
  {
    id: "g-combo-pila-p",
    prompt: `${BASE} A bold geometric lowercase "p" built like a sheet of paper: square-cut ink black #15130F stem and round bowl with a circular counter, its top-right corner folded down as a vermilion red #E3392A triangle. Behind the p, two portrait cards with rounded corners peek out, fanned to the left like a social media carousel stack (one warm grey #B8B2A7, one ink black). A small four-pointed vermilion spark floats just above the folded corner. Flat, iconic, balanced.`,
  },
  {
    id: "h-combo-lamina-p",
    prompt: `${BASE} Three fanned rounded-corner portrait cards like a carousel: back card ink black #15130F, middle card warm grey #B8B2A7, front card vermilion red #E3392A. The front red card has a bold lowercase "p" cut out of it as negative space (cream showing through), and its top-right corner is folded over. A small four-pointed spark sits above the stack. Simple, flat, iconic.`,
  },
  {
    id: "i-combo-pliegue-chispa",
    prompt: `${BASE} A bold geometric lowercase "p" in ink black #15130F with a round counter; its top-right corner is folded like the corner of a printed page, and the folded flap is a vermilion red #E3392A four-pointed spark instead of a triangle. Two thin offset outlines of the p behind it suggest stacked pages of a carousel. Minimal, two colors, Swiss design.`,
  },
  {
    id: "j-combo-pila-pliegue",
    prompt: `${BASE} A stack of three rounded portrait cards slightly fanned (ink black #15130F at back, warm grey #B8B2A7 middle, vermilion red #E3392A front). The front red card's top-right corner folds down revealing a cream triangle, and the card silhouette together with a cream circle in its upper half reads as an abstract lowercase "p". A small four-pointed red spark above the fold. Flat, clean, premium.`,
  },
];

async function generate(prompt, out) {
  if (!KEY) return gen(out, { operation: "creative", prompt, aspectRatio: 1, transparent: true, quality: "high" });
  const r = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ model: env.OPENAI_IMAGE_MODEL || "gpt-image-1", prompt, size: "1024x1024", quality: "high", background: "transparent", output_format: "png", n: 1 }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`${r.status} ${j.error?.message}`);
  fs.writeFileSync(out, Buffer.from(j.data[0].b64_json, "base64"));
}

await Promise.all(LOGOS.filter(l => !only || only.includes(l.id)).map(async logo => {
  const raw = path.join(RAW, `${logo.id}.png`);
  try {
    if (!fs.existsSync(raw) || force) {
      const t = Date.now();
      await generate(logo.prompt, raw);
      console.log(`✓ ${logo.id} (${Math.round((Date.now() - t) / 1000)}s)`);
    }
    await sharp(raw).trim().resize(1024, 1024, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(path.join(OUT, `${logo.id}.png`));
    const mark = await sharp(raw).trim().resize(520, 520, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    await sharp({ create: { width: 800, height: 800, channels: 4, background: "#F1E9D8" } })
      .composite([{ input: mark, gravity: "center" }]).webp({ quality: 90 }).toFile(path.join(OUT, `${logo.id}-preview.webp`));
  } catch (e) {
    console.error(`✗ ${logo.id}: ${e.message}`);
  }
}));
console.log("Listo:", OUT);
