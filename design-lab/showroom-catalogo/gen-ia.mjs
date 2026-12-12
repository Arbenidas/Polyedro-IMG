// node design-lab/showroom-catalogo/gen-ia.mjs [--force] [--only=slug]
// Versión SOLO IA del catálogo: GPT compone la lámina entera (tipografía incluida) con
// img-product en modo "ad", usando como referencias la foto retocada del vendedor, su logo
// real y, en carruseles, la portada ya generada (para que la serie sea coherente).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { BRANDS, PRODUCTS, PIECES } from "./catalog.mjs";
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));
const DIR = import.meta.dirname, RAW = path.join(DIR, "raw"), PUB = path.resolve(DIR, "../../apps/web/public/showrooms/showroom-catalogo-ia");
fs.mkdirSync(path.join(RAW, "ia"), { recursive: true }); fs.mkdirSync(path.join(PUB, "img"), { recursive: true });
const force = process.argv.includes("--force"), only = (process.argv.find(a => a.startsWith("--only=")) ?? "").slice(7).split(",").filter(Boolean);

const env = Object.fromEntries(fs.readFileSync(new URL("../../.env", import.meta.url), "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const base = { "Content-Type": "application/json", apikey: env.SUPABASE_PUBLISHABLE_KEY, Origin: "http://localhost:3002" };
let tokenP = null;
async function call(fn, body, auth = true) {
  const token = auth ? await (tokenP ??= call("img-openai", { operation: "session" }, false).then(j => j.access_token)) : env.SUPABASE_PUBLISHABLE_KEY;
  const r = await fetch(`${env.SUPABASE_URL}/functions/v1/${fn}`, { method: "POST", headers: { ...base, Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(`${r.status} ${j.error?.code}: ${j.error?.message}`); return j;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const P = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
const money = v => "$" + (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(".", ","));
const url = async (file, w = 1024) => "data:image/jpeg;base64," + (await sharp(file).resize({ width: w, height: 1536, fit: "inside" }).flatten({ background: "#ffffff" }).jpeg({ quality: 88 }).toBuffer()).toString("base64");
const clean = id => path.join(RAW, "clean", `${id}.png`), nat = id => path.join(RAW, "natural", `${id}.png`), pose3 = id => path.join(RAW, "pose3", `${id}.png`), pose2 = id => fs.existsSync(path.join(RAW, "pose2", `${id}.png`)) ? path.join(RAW, "pose2", `${id}.png`) : nat(id), scene = id => path.join(RAW, "scene", `${id}.png`), logo = b => path.join(RAW, "logo", `${b}.png`);
async function grid(files, cols = 2) {
  const rows = Math.ceil(files.length / cols), tw = Math.floor(1024 / cols), th = Math.floor(1536 / rows);
  const tiles = await Promise.all(files.map(f => sharp(f).resize(tw, th, { fit: "cover" }).toBuffer()));
  return "data:image/jpeg;base64," + (await sharp({ create: { width: 1024, height: 1536, channels: 3, background: "#ffffff" } }).composite(tiles.map((b, i) => ({ input: b, left: (i % cols) * tw, top: Math.floor(i / cols) * th }))).jpeg({ quality: 86 }).toBuffer()).toString("base64");
}

function brandLine(b) {
  const B = BRANDS[b];
  return { palette: Object.values(B.colors), fonts: `headlines in ${B.fonts.display}, body text in ${B.fonts.body}; tone ${B.voice}`, B };
}
const SAFE = `FRAMING (important, the image will be trimmed top and bottom to 4:5): the logo tab starts about one tenth of the image height below the top edge, and the bottom card ends about one tenth of the image height above the bottom edge — leave a clear band of plain photo above the logo and below the card. Nothing else touches the top or bottom edge. No extra badges, stickers or percentages other than those listed.`;
const SPLIT = photo => `LAYOUT (the photo is the main attraction, NO gradients, NO fades, NO dark or white veils): ${photo} fills the WHOLE slide edge to edge, full bleed, and stays clearly visible on at least three quarters of the slide. The brand logo sits top-left on a small flat solid tab in the brand background color. All the text goes inside ONE compact flat solid card in the brand background color, with rounded corners, floating at the bottom inset from the edges and covering only the bottom quarter, with strong contrast and tidy spacing. Never split the slide into a photo half and a text half.`;
const real = p => `the seller's photo exactly as it is — the ${/wearing/.test(p.foto) ? "person wearing the product" : "product"} in its REAL NATURAL SETTING (the room, rack, table, sofa or window sill of the photo), like a good casual photo taken by the seller, not a studio backdrop and not a new scene`;
const UI = `UI STYLE: calls to action look like a premium brand's interface — a flat solid block with a small corner radius, NO gradients, NO glow, NO drop shadow, NO 3D, NO glossy pill; the label left-aligned in the body font with a smaller secondary line under it, and a small square module on the right with a simple thin line icon. Price stickers and tags are flat solid shapes too.`;
const btn = (c, fb) => { c ??= { label: fb }; return `a full-width call-to-action block with the label ${q(c.label)}${c.sub ? ` and the secondary line ${q(c.sub)}` : ""}`; };
const swipeTxt = piece => `an editorial swipe indicator (not a button): small spaced uppercase text ${q(piece.swipe ?? "Desliza")} followed by a thin line ending in an arrow`;
const footer = B => `small footer line "${B.handle} · ${B.contacto}"`;
const q = s => `"${s}"`;
const sizes = p => p.tallas ? `size chips ${p.tallas.map(q).join(" ")} under the label "Tallas"` : "";
const colors = p => p.colores ? `color dots with names ${p.colores.slice(0, 3).map(([n]) => q(n)).join(" ")}` : "";
const specs = p => p.specs ? `three spec tiles: ${p.specs.slice(0, 3).map(([k, v]) => `${q(k)} ${q(v)}`).join(", ")}` : "";
const price = p => `price tag ${q(money(p.price))}${p.oldPrice ? `, crossed-out old price ${q("Antes " + money(p.oldPrice))} and a round discount badge ${q("-" + Math.round((1 - p.price / p.oldPrice) * 100) + "%")}` : ""}${p.cuotas ? `, small line ${q("o " + p.cuotas + " sin interés")}` : ""}`;

/** Láminas de cada pieza: { file, refs:[{file|data, role}], prompt } */
function plan(piece) {
  const b = piece.brand ?? P[piece.products[0]].brand, { B } = brandLine(b), prods = piece.products.map(id => P[id]);
  const L = { file: logo(b), role: `the seller's logo "${B.name}"` };
  const head = `Top-left: the brand logo exactly as in the logo image. `;
  const out = [];
  if (piece.kind === "carrusel") {
    const n = 2 + prods.length + (piece.bundle ? 1 : 0), folio = i => `small folio ${q(String(i + 1).padStart(2, "0") + " / " + String(n).padStart(2, "0"))} bottom-right`;
    const cid = piece.cover ?? prods[0].id, casual = fs.existsSync(pose3(cid));
    const cover = piece.slug === "volta-setup" ? path.join(RAW, "extra", "volta-kit.png") : casual ? pose3(cid) : scene(cid);
    if (casual) out.push({ key: 0, safe: true, refs: [{ file: cover, role: "casual photo of the model wearing the collection, in the seller's real room" }, { grid: prods.map(p => nat(p.id)), role: "grid of the seller's products in this collection" }, L],
      prompt: `Instagram carousel COVER for the collection ${q(piece.coverTitle?.replace(/\n/g, " ") ?? piece.title)} of the brand ${B.name}. ${SPLIT("the casual photo of the model exactly as it is — same person, pose and real room, like a casual phone photo taken by a friend; NOT a sunset, NOT outdoors, NOT a campaign scene")} Inside the card: small uppercase label ${q("Nueva colección")}; the big headline ${q(piece.coverTitle?.replace(/\n/g, " ") ?? piece.title)}; subtitle ${q(piece.subtitle)}; on the right side of the card a 2×2 grid of EXACTLY ${prods.length} small white square thumbnails, one product from the grid image in each, with NO text, names or prices; at the bottom of the card a thin rule, the handle ${q(B.handle)} and ${swipeTxt(piece)}` });
    else out.push({ key: 0, refs: [{ file: cover, role: "campaign photo of the products (use as the cover photograph)" }, { grid: prods.map(p => nat(p.id)), role: "grid of the seller's products in this collection" }, L],
      prompt: `Instagram carousel COVER for the collection ${q(piece.coverTitle?.replace(/\n/g, " ") ?? piece.title)} of the brand ${B.name}. ${head}The campaign photograph fills the upper two thirds. Overlapping the bottom edge of the photo, a neat row of EXACTLY ${prods.length} small white rounded cards (one per product, none missing), each showing one product from the grid image, true to the seller's photos, with NO text, names or prices on the cards. Lower band in the brand background color with the big headline ${q(piece.coverTitle?.replace(/\n/g, " ") ?? piece.title)}, subtitle ${q(piece.subtitle)}, ${swipeTxt(piece)}, ${footer(B)}, ${folio(0)}` });
    prods.forEach((p, k) => out.push({ key: k + 1, safe: true, refs: [{ file: nat(p.id), role: `the seller's photo of "${p.name}" (retouched, in its real setting)` }, L],
      prompt: `Instagram carousel product slide for ${B.name}. The seller's product photo is the HERO. ${SPLIT(real(p))}${piece.panel ? ` The card is ${piece.panel}.` : ""} Inside the card: small uppercase label ${q(piece.title)}${p.fit ? `; a small flat ribbon ${q("Fit " + p.fit)}` : ""}; product name ${q(p.name)} as the headline with the ${price(p)} large in the brand color on the right of the card (any discount badge sits on the photo top-right corner); one short line ${q(p.desc.split(". ")[0])}; one row with ${[sizes(p), colors(p), p.tallas ? "" : specs(p)].filter(Boolean).join(" and ")} as small chips, and ${folio(k + 1)}` }));
    if (piece.bundle) out.push({ key: prods.length + 1, series: true, refs: [{ grid: prods.map(p => nat(p.id)), role: "grid of the four products in the kit" }, L],
      prompt: `Instagram carousel bundle slide for ${B.name}. ${head}Headline ${q("Llévate los 4 y ahorra")}. A 2×2 grid of rounded dark cards, each with one product from the grid image (exactly as photographed) plus its name and price: ${prods.map(p => `${q(p.name)} ${q(money(p.price))}`).join(", ")}. Below: crossed-out ${q("Por separado " + money(piece.bundle.before))}, huge price ${q(money(piece.bundle.price))} and a flat rectangular tag ${q("Ahorras " + money(Math.round((piece.bundle.before - piece.bundle.price) * 100) / 100))}. ${footer(B)}, ${folio(prods.length + 1)}` });
    out.push({ key: n - 1, series: true, refs: [{ grid: prods.map(p => pose2(p.id)), role: "grid of the seller's products, in their real settings" }, L],
      prompt: `Instagram carousel closing slide for ${B.name}. ${head}Headline ${q((piece.closing ?? "¿Cuál te llevas?").replace(/\n/g, " "))}. A 2×2 mosaic of the four product photos from the grid image (exactly as photographed), each with a small price pill: ${prods.map(p => q(money(p.price))).join(", ")}. ${btn(piece.cta, "Escríbenos por WhatsApp")}, its icon a chat bubble. ${footer(B)}, ${folio(n - 1)}` });
  } else if (piece.kind === "lanzamiento") {
    const p = prods[0], folio = i => `small folio ${q(String(i + 1).padStart(2, "0") + " / 05")} bottom-right`;
    const variants = [path.join(RAW, "cut", "norte-phone5.png"), path.join(RAW, "extra", "phone-grafito.png"), path.join(RAW, "extra", "phone-coral.png")];
    out.push({ key: 0, refs: [{ file: clean(p.id), role: "the seller's phone photo" }, L], prompt: `Product launch cover for ${q(p.name)} by ${B.name}. ${head}Top-right ${q("Ya disponible")}. The phone exactly as in the photo, large, floating at a slight angle over a soft blue halo on a light background. Big headline ${q(p.name)}, line ${q(p.desc)}, ${q("Desde")} ${q(money(p.price))}. ${footer(B)}, ${folio(0)}` });
    out.push({ key: 1, series: true, refs: [{ file: clean(p.id), role: "the seller's phone photo" }, L], prompt: `Launch carousel spec slide for ${q(p.name)}. ${head}Headline ${q("Todo lo que necesitas, sin extras")}. Left: four spec rows with simple line icons: ${p.specs.map(([k, v]) => `${q(k)} ${q(v)}`).join(", ")}. Right: the phone exactly as in the photo, tall. ${footer(B)}, ${folio(1)}` });
    out.push({ key: 2, series: true, refs: [{ grid: variants, role: "the three color versions of the phone (blue, graphite, coral)", cols: 3 }, L], prompt: `Launch carousel colors slide. ${head}Headline ${q("Elige tu color")}. Three tall soft panels side by side, each with one phone from the image (same angle) and a color dot with its name: ${p.variantes.map(([n]) => q(n)).join(", ")}. ${footer(B)}, ${folio(2)}` });
    out.push({ key: 3, series: true, refs: [{ file: scene(p.id), role: "campaign photo of a hand holding the phone" }, L], prompt: `Launch carousel lifestyle slide. The campaign photo fills the whole slide; logo top-left in white, label ${q("En tu día")} top-right in white. Bottom over a dark gradient: headline ${q("Dos días de batería. Cero ansiedad.")} in white, line ${q("5.000 mAh y carga rápida de 0 a 50 % en 25 minutos.")}. ${footer(B)} in white, ${folio(3)}` });
    out.push({ key: 4, series: true, refs: [{ file: clean(p.id), role: "the seller's phone photo" }, L], prompt: `Launch carousel price slide. ${head}Headline ${q(p.name + " ya es tuyo")}. Huge price ${q(money(p.price))}, line ${q("o " + p.cuotas + " sin interés")}, two benefit rows with icons ${q("Hasta 12 cuotas sin interés")} ${q("Retiro en tienda")}, ${btn(piece.cta, "Resérvalo hoy")}. The phone exactly as in the photo on the right, tilted. ${footer(B)}, ${folio(4)}` });
    // Fotos naturales (escritorio, estante, mantel, café, mostrador) y la lámina anterior como
    // referencia de maquetación: se conserva la colocación del texto, cambia solo el fondo.
    const nat5 = ["phone-mesa", "phone-estante", "phone-trio", "phone-mano", "phone-mostrador"].map(n => path.join(RAW, "extra", `${n}.png`));
    out.forEach((s, i) => {
      const lay = path.join(RAW, "layout", `norte-phone5-${i + 1}.png`);
      if (!fs.existsSync(lay) || !fs.existsSync(nat5[i])) return;
      s.safe = true; s.series = false;
      s.refs = [{ file: nat5[i], role: "natural photo of the phone in a real place (the new background)" }, { file: lay, role: "layout reference: the text, its placement, hierarchy, typography, icons and buttons to keep" }, L];
      s.prompt = `Rebuild this launch slide for ${q(p.name)} by ${B.name}. The headline is exactly ${q(["Norte Phone 5", "Todo lo que necesitas, sin extras", "Elige tu color", "Dos días de batería. Cero ansiedad.", p.name + " ya es tuyo"][i])}. Keep from the layout reference ALL the other text with the exact same words, its placement, hierarchy, typography, icons, price tag and buttons. But the background must be the natural photo: it fills the WHOLE slide edge to edge as the real setting, with the phone${i === 2 ? "s" : ""} exactly as in the photo. NO floating phone, NO halos, NO studio or plain backdrop, NO gradients, NO veils. The text blocks sit on flat solid light cards with rounded corners so they read cleanly over the photo, placed over the calmer areas of the photo without covering the phone${i === 2 ? "s" : ""}. The logo sits on a small flat tab. ${footer(B)}, ${folio(i)}.`;
    });
  } else {
    const p = prods[0];
    if (piece.layout === "lifestyle") out.push({ key: 0, refs: [{ file: scene(p.id), role: "campaign photo with the product in use" }, { file: nat(p.id), role: "the seller's product photo (retouched, in its real setting)" }, L],
      prompt: `Single Instagram product post for ${B.name}. The campaign photo fills the slide; logo top-left in white, label ${q(B.tagline)} top-right. A white rounded inset card on the right showing the product exactly as in the seller's photo, so the product is clearly visible. Bottom over a dark gradient: big name ${q(p.name)} in white, line ${q(p.desc)}, a price pill ${q(money(p.price))} in the brand color, ${specs(p)} as small glass chips. ${footer(B)} in white.` });
    else out.push({ key: 0, safe: true, refs: [{ file: nat(p.id), role: "the seller's product photo (retouched, in its real setting)" }, L],
      prompt: `Single Instagram product post for ${B.name}. The seller's product photo is the HERO. ${SPLIT(real(p))} Inside the card: small uppercase label ${q(piece.layout === "oferta" ? "Oferta de la semana" : piece.layout === "specs" ? "Ficha técnica" : "Nuevo")}; name ${q(p.name)} as the headline with the ${price(p)} large in the brand color on the right of the card (any discount badge sits on the photo top-right corner); one short line ${q(p.desc.split(". ")[0])}; ${specs(p)} as one row of small chips${piece.layout === "oferta" || piece.layout === "specs" ? `; at the bottom of the card ${btn(piece.cta, piece.layout === "oferta" ? "Comprar ahora" : "Comprar")}` : ""}.` });
  }
  // Logos redondos propios (p. ej. Zona Urbanas 03): solo el círculo, sin pestaña ni recuadro.
  const ROUND = b === "zonaurbanas" ? "The logo is ONLY the round badge from the logo image (the black circle with its purple ring), placed directly on the photo top-left, with NO tab, NO square, NO box and NO background shape behind it, and nothing from the white corners of the logo image." : null;
  const fixLogo = t => ROUND ? t.replace("The brand logo sits top-left on a small flat solid tab in the brand background color.", ROUND).replace("The logo sits on a small flat tab.", ROUND).replace(head, ROUND + " ") : t;
  return out.map(s => ({ ...s, prompt: `${fixLogo(s.prompt)} ${UI}${s.safe ? " " + SAFE : ""}`, brand: b, file: path.join(RAW, "ia", `${piece.slug}-${s.key + 1}.png`), pub: path.join(PUB, "img", `${piece.slug}-${s.key + 1}.jpg`) }));
}

async function render(s, coverFile) {
  if (!force && fs.existsSync(s.file)) return true;
  const { palette, fonts } = brandLine(s.brand);
  const refs = [...s.refs, ...(s.series && coverFile && fs.existsSync(coverFile) ? [{ file: coverFile, role: "the cover of this same carousel (series reference: layout system, palette, typography only)" }] : [])].slice(0, 4);
  const images = await Promise.all(refs.map(r => r.grid ? grid(r.grid, r.cols ?? 2) : url(r.file)));
  for (let a = 1; a <= 4; a++) {
    const t = Date.now();
    try {
      const j = await call("img-product", { mode: "ad", prompt: s.prompt.slice(0, 2990), images, refRoles: refs.map(r => r.role), palette, fonts, quality: "high" });
      fs.writeFileSync(s.file, Buffer.from(j.image.split(",")[1], "base64"));
      if (s.safe) fs.writeFileSync(s.file + ".safe", ""); else fs.rmSync(s.file + ".safe", { force: true });
      console.log(`✓ ${path.basename(s.file)} (${Math.round((Date.now() - t) / 1000)}s)`); return true;
    } catch (e) { console.log(`… ${path.basename(s.file)} intento ${a}: ${e.message.slice(0, 160)}`); if (/422|400/.test(e.message)) return false; await sleep(9000 * a); }
  }
  return false;
}
// 2:3 → 4:5 sin cortar nada: la lámina entera a 900×1350 y el fondo se prolonga por los lados
// (borde estirado y desenfocado), para no perder logo, botón ni pie.
async function publish(s) {
  if (!fs.existsSync(s.file)) return;
  // Generada con margen de seguridad: recorte limpio a 4:5 (sin bandas laterales).
  if (fs.existsSync(s.file + ".safe")) {
    // Recorte suave arriba/abajo (dentro del margen pedido) y relleno lateral estrecho con la
    // misma foto ampliada y desenfocada: no se corta ni logo ni ficha.
    const core = await sharp(s.file).extract({ left: 0, top: 64, width: 1024, height: 1408 }).resize({ height: 1350 }).toBuffer();
    const { width: cw } = await sharp(core).metadata();
    const back = await sharp(s.file).resize(1080, 1350, { fit: "cover" }).blur(28).modulate({ brightness: 0.92 }).toBuffer();
    return void await sharp(back).composite([{ input: core, left: Math.round((1080 - cw) / 2), top: 0 }]).jpeg({ quality: 86, mozjpeg: true }).toFile(s.pub);
  }
  const core = await sharp(s.file).resize(900, 1350).toBuffer();
  const side = async left => sharp(await sharp(core).extract({ left: left ? 0 : 899, top: 0, width: 1, height: 1350 }).resize(90, 1350, { kernel: "nearest" }).toBuffer()).blur(6).toBuffer();
  await sharp({ create: { width: 1080, height: 1350, channels: 3, background: "#ffffff" } })
    .composite([{ input: await side(true), left: 0, top: 0 }, { input: await side(false), left: 990, top: 0 }, { input: core, left: 90, top: 0 }])
    .jpeg({ quality: 86, mozjpeg: true }).toFile(s.pub);
}

const pieces = PIECES.filter(p => !only.length || only.includes(p.slug));
await Promise.all(pieces.map(async (piece, k) => {
  await sleep(k * 2500);
  const slides = plan(piece), [first, ...rest] = slides;
  if (await render(first)) await publish(first);
  for (let i = 0; i < rest.length; i += 2) await Promise.all(rest.slice(i, i + 2).map(async s => { if (await render(s, first.file)) await publish(s); }));
}));
const MAN = PIECES.map(p => ({ slug: p.slug, slides: plan(p).map(s => ({ img: `img/${path.basename(s.pub)}`, ok: fs.existsSync(s.pub), prompt: s.prompt, refs: s.refs.map(r => r.role).concat(s.series ? ["portada de la serie"] : []) })) }));
fs.writeFileSync(path.join(PUB, "data.js"), `window.CATALOGO_IA = ${JSON.stringify(MAN)};\n`);
fs.writeFileSync(path.join(PUB, "manifest.json"), JSON.stringify(PIECES.map(p => ({ slug: p.slug, slides: plan(p).map(s => ({ img: `img/${path.basename(s.pub)}`, prompt: s.prompt, refs: s.refs.map(r => r.role) })) })), null, 1));
console.log("listo");
