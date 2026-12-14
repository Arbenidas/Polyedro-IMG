// node design-lab/landing/gen-como-funciona.mjs [--only=id,id] [--force]
// Assets coherentes para «Cómo funciona» de la landing: UNA marca (Brasa, café de tueste lento),
// UNA idea («Café de especialidad en casa sin equipo caro»), sus fotos y piezas en bruto (acto 2)
// y las publicaciones hechas CON esas mismas piezas (acto 3), igual que en Polyedro:
// las publicaciones usan la operación full-slide con contentImages = las fotos del cliente.
// Salida: apps/web/public/landing/como/*.webp
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { gen } from "../tools/img.mjs";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "../..");
const sharpPkg = fs.readdirSync(path.join(root, "node_modules/.pnpm")).find(d => d.startsWith("sharp@"));
const sharp = require(path.join(root, "node_modules/.pnpm", sharpPkg, "node_modules/sharp"));

const RAW = path.join(root, "design-lab/out/como-funciona-raw");
const OUT = path.join(root, "apps/web/public/landing/como");
fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

const force = process.argv.includes("--force");
const only = process.argv.find(a => a.startsWith("--only="))?.slice(7).split(",");
const want = id => !only || only.includes(id);

const PALETTE = ["#F4EDE0", "#C4522E", "#1E1A16", "#6B3E26"];
const PHOTO = "Real editorial photograph, natural soft window light, warm cream and terracotta color grading, shallow depth of field, authentic and unretouched, no text.";
const STYLE = "Warm editorial coffee magazine on uncoated cream paper (#F4EDE0) with subtle risograph grain. High-contrast serif display headlines in deep ink (#1E1A16), italic serif accents and small rules in terracotta (#C4522E), small monospace labels. Generous margins, Swiss 8pt grid, calm and premium. Photos are cut out cleanly or framed with thin rules. Consistent across every post of the brand «Brasa · café de tueste lento».";

const raw = id => path.join(RAW, `${id}.png`);
const dataUrl = id => `data:image/png;base64,${fs.readFileSync(raw(id)).toString("base64")}`;

async function make(id, body) {
  if (!want(id) || (fs.existsSync(raw(id)) && !force)) return;
  const t = Date.now();
  await gen(raw(id), { quality: "high", ...body });
  console.log(`✓ ${id} (${Math.round((Date.now() - t) / 1000)}s)`);
}

// ── Acto 2 · assets en bruto ──────────────────────────────────────────────
await Promise.all([
  make("producto", {
    operation: "creative", aspectRatio: 1, transparent: true, palette: PALETTE,
    prompt: `${PHOTO} Product cutout: a matte kraft-paper stand-up coffee bag with a rounded terracotta (#C4522E) label that shows only a simple cream coffee-bean emblem, folded top with a small brass clip. Front view, slightly turned, crisp studio product photo.`,
  }),
  make("escena", {
    operation: "creative", aspectRatio: 0.8, palette: PALETTE,
    prompt: `${PHOTO} Overhead shot of hands pouring hot water from a matte black gooseneck kettle into a cream ceramic pour-over dripper on a glass carafe, on a cream linen tablecloth, a terracotta mug and a few coffee beans beside it, gentle steam.`,
  }),
  make("ilustracion", {
    operation: "creative", aspectRatio: 1, transparent: true, palette: PALETTE,
    prompt: "Editorial risograph-style illustration in a single terracotta ink (#C4522E) with slight grain and misregistration: a pour-over coffee dripper on a carafe next to a gooseneck kettle, confident hand-drawn line work with flat fills, minimal, isolated.",
  }),
  make("sticker", {
    operation: "creative", aspectRatio: 1, transparent: true, palette: PALETTE,
    prompt: "Die-cut vinyl sticker with a thick white border: a plump roasted coffee bean with a tiny smiling face and a small steam curl, flat terracotta (#C4522E) and deep brown (#6B3E26) colors, glossy highlight, playful but clean.",
  }),
]);

// La persona sosteniendo EXACTAMENTE la misma bolsa (edición sobre la foto del producto)
if (fs.existsSync(raw("producto"))) {
  await make("retrato", {
    operation: "edit", image: dataUrl("producto"),
    prompt: `${PHOTO} Waist-up portrait of a smiling barista and café owner in her 30s with curly dark hair, terracotta linen apron over a cream shirt, holding THIS exact coffee bag (same kraft paper, same terracotta label and emblem) at chest height, standing in a bright minimal café with cream walls and a blurred espresso bar behind. Portrait framing, subject centered.`,
  });
}

// ── Acto 3 · publicaciones generadas con esas mismas piezas ──────────────
const ready = ids => ids.every(id => fs.existsSync(raw(id)));
const posts = [];
if (ready(["retrato"])) posts.push(make("post-carrusel", {
  operation: "full-slide", style: STYLE, palette: PALETTE, slideIndex: 0, slideCount: 6,
  contentImages: [dataUrl("retrato")],
  prompt: `Cover slide of an Instagram carousel. Small monospace label «BRASA · GUÍA EN CASA». Huge serif headline «Café de especialidad en casa» with the word «en casa» in terracotta italic, subtitle «sin equipo caro». The attached barista photo cut out at the bottom right, overlapping a terracotta circle. Small «Desliza →» at the bottom left.`,
}));
if (ready(["escena"])) posts.push(make("post-historia", {
  operation: "full-slide", style: STYLE, palette: PALETTE,
  contentImages: [dataUrl("escena")],
  prompt: `Vertical story-style composition: keep EVERYTHING inside the central 56% of the width (the sides will be cropped to 9:16), stacked top to bottom. Small monospace label «PASO 2 · LA PROPORCIÓN». Giant serif «1:16» in ink with the colon in terracotta. Below, «15 g de café · 240 ml de agua» in serif. Then the attached overhead brewing photo in a tall rounded frame. Thin rules between blocks.`,
}));
if (ready(["producto", "ilustracion"])) posts.push(make("post-cuadrado", {
  operation: "full-slide", style: STYLE, palette: PALETTE,
  contentImages: [dataUrl("producto"), dataUrl("ilustracion")],
  prompt: `Square-friendly layout centered in the canvas (top and bottom 10% will be cropped to 1:1). Small monospace label «MITO VS. REALIDAD». Serif headline «No necesitas una cafetera de 800 €». On the left the attached terracotta illustration of the dripper and kettle; on the right the attached coffee bag product photo cut out. A short caption «Un gotero, una báscula y buen café: listo.» with a terracotta check mark.`,
}));
await Promise.all(posts);

// ── Exportar a la web ────────────────────────────────────────────────────
const out = name => path.join(OUT, `${name}.webp`);
const exp = async (id, fn) => { if (fs.existsSync(raw(id))) { await fn(sharp(raw(id))); console.log(`→ ${id}.webp`); } };
await exp("producto", s => s.trim().resize(480, 600, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 86 }).toFile(out("producto")));
await exp("ilustracion", s => s.trim().resize(480, 600, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 86 }).toFile(out("ilustracion")));
await exp("sticker", s => s.trim().resize(480, 600, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 86 }).toFile(out("sticker")));
await exp("escena", s => s.resize(480, 600, { fit: "cover" }).webp({ quality: 82 }).toFile(out("escena")));
await exp("retrato", s => s.resize(480, 600, { fit: "cover", position: "top" }).webp({ quality: 82 }).toFile(out("retrato")));
await exp("post-carrusel", s => s.resize(720, 900, { fit: "cover" }).webp({ quality: 84 }).toFile(out("post-carrusel")));
await exp("post-historia", s => s.resize(540, 960, { fit: "cover" }).webp({ quality: 84 }).toFile(out("post-historia")));
// Cuadrado: se recorta por debajo de la barra de marca para no cortarla a medias.
await exp("post-cuadrado", async s => {
  const { width: w, height: h } = await s.metadata();
  const top = Math.round(h * 0.115), side = Math.min(w, h - top);
  await s.extract({ left: Math.round((w - side) / 2), top, width: side, height: side }).resize(720, 720).webp({ quality: 84 }).toFile(out("post-cuadrado"));
});
console.log("Listo:", OUT);
