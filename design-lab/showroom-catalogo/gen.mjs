// node design-lab/showroom-catalogo/gen.mjs [inputs|derived|all] [--force] [--only=id,id]
// 1) inputs: la foto que sube el vendedor (entrada simulada, como la tomaría con su móvil).
// 2) derived: a partir de ESA foto, la escena de campaña y el recorte sin fondo, conservando
//    el producto (operación `edit` de img-openai, con la foto como referencia).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { creative, gen } from "../tools/img.mjs";
import { PRODUCTS, PIECES } from "./catalog.mjs";
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));
const DIR = import.meta.dirname, RAW = path.join(DIR, "raw"), PUB = path.resolve(DIR, "../../apps/web/public/showrooms/showroom-catalogo/img");
for (const d of ["input", "scene", "cut", "extra", "clean", "natural", "pose2", "pose3"]) { fs.mkdirSync(path.join(RAW, d), { recursive: true }); fs.mkdirSync(path.join(PUB, d), { recursive: true }); }
const stage = process.argv[2] ?? "all", force = process.argv.includes("--force");
const only = (process.argv.find(a => a.startsWith("--only=")) ?? "").slice(7).split(",").filter(Boolean);
const pick = list => only.length ? list.filter(p => only.includes(p.id)) : list;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const KEEP = "The product in the attached photo is the seller's real item: keep it EXACTLY identical — same shape, cut, proportions, material, color and shade, stitching, buttons, ports, patches and embroidered details. Do not redesign, recolor or replace it.";

async function retry(label, fn) {
  for (let a = 1; a <= 4; a++) {
    const t = Date.now();
    try { await fn(); console.log(`✓ ${label} (${Math.round((Date.now() - t) / 1000)}s)`); return true; }
    catch (e) { console.log(`… ${label} intento ${a}: ${e.message.slice(0, 140)}`); if (/422|content_policy|400/.test(e.message)) return false; await sleep(8000 * a); }
  }
  return false;
}
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async (_, k) => { await sleep(k * 1500); while (i < items.length) await fn(items[i++]); })); }
const dataUrl = async file => "data:image/jpeg;base64," + (await sharp(file).resize({ width: 1024, height: 1536, fit: "inside" }).flatten({ background: "#ffffff" }).jpeg({ quality: 90 }).toBuffer()).toString("base64");
const toJpg = (src, dst, w = 1080) => sharp(src).resize({ width: w, withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toFile(dst);
const toCut = async (src, dst) => sharp(await sharp(src).trim({ threshold: 8 }).toBuffer()).resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 92 }).toFile(dst);

if (stage === "inputs" || stage === "all") {
  await pool(pick(PRODUCTS), 4, async p => {
    const raw = path.join(RAW, "input", `${p.id}.png`);
    if (!force && fs.existsSync(raw)) return;
    if (await retry(`foto ${p.id}`, () => creative(raw, { prompt: p.foto, aspectRatio: 0.67, quality: "high", style: "Honest documentary product snapshot, true-to-life colors, no styling, no props beyond what is described." })))
      await toJpg(raw, path.join(PUB, "input", `${p.id}.jpg`), 720);
  });
}

// 1b) clean: la MISMA foto del vendedor, retocada (fondo limpio, luz pareja, sin arrugas).
if (stage === "clean" || stage === "all") {
  await pool(pick(PRODUCTS), 4, async p => {
    const input = path.join(RAW, "input", `${p.id}.png`), raw = path.join(RAW, "clean", `${p.id}.png`);
    if (!fs.existsSync(input) || (!force && fs.existsSync(raw))) return;
    const worn = /wearing/.test(p.foto);
    const ok = await retry(`retoque ${p.id}`, async () => gen(raw, { operation: "edit", image: await dataUrl(input),
      prompt: `Professional e-commerce retouch of this exact photo. Keep the same framing, the same ${worn ? "person, pose and expression" : "product position and angle"}, and the product filling the frame. Replace the messy background with a seamless, clean, softly lit studio backdrop in a light neutral tone close to the original, with a soft natural shadow; even, flattering diffused light; correct white balance and true-to-life color; remove wrinkles, lint, dust, reflections and clutter. Crisp detail, high-end catalog finish. Do not add props or decoration. ${KEEP}` }));
    if (ok) await toJpg(raw, path.join(PUB, "clean", `${p.id}.jpg`), 1080);
  });
}

// 1c) natural: la foto del vendedor con SU fondo real (cuarto, mesa, sillón), solo mejor
//     iluminada y pulida. Si alguien lleva la prenda, otra pose/expresión/peinado natural
//     (natural = pose A para la ficha, pose2 = pose B para el cierre) para que la serie no
//     repita la misma foto.
const POSES = {
  "nativa-polo": ["relaxed three-quarter stance, one hand in the trouser pocket, head slightly tilted, warm closed-mouth smile, looking just off camera", "half-turned towards a window, adjusting the collar with one hand, candid laugh, hair a bit tousled", "sitting casually on the arm of the sofa in the same room, forearms on his knees, relaxed genuine smile at the camera, like a casual photo taken by a friend with a phone"],
  "denim-baggy": ["weight on one leg, one hand tucking her hair behind the ear, the other thumb in the front pocket, soft natural smile, head slightly tilted, hair over one shoulder", "walking towards the camera mid-step, hands relaxed, candid grin, hair moving, looking slightly to the side", "leaning with one shoulder against the white wall next to the clothes rack, arms loosely crossed, hair falling over the front of one shoulder, playful closed-mouth smile, like a casual photo taken by a friend with a phone"],
};
if (stage === "natural" || stage === "all") {
  const jobs = [];
  for (const p of pick(PRODUCTS)) {
    const input = path.join(RAW, "input", `${p.id}.png`), worn = /wearing/.test(p.foto);
    const look = "Keep the real setting of the photo — the same kind of place, surface and background (room, rack, table, sofa, window sill), it may be subtly tidier and more pleasing — and keep it natural, like a great photo taken by the seller, not a studio shot. Better soft daylight, true-to-life color and white balance, crisp detail, gentle depth of field, remove dust, lint, stray clutter and harsh reflections. No added text, props or decoration.";
    const poses = worn ? (POSES[p.id] ?? ["a different natural relaxed pose and expression", "another different candid pose and expression"]) : [null];
    poses.forEach((pose, k) => jobs.push({ p, input, raw: path.join(RAW, ["natural", "pose2", "pose3"][k], `${p.id}.png`), pub: path.join(PUB, ["natural", "pose2", "pose3"][k], `${p.id}.jpg`),
      prompt: pose ? `Retouch and re-shoot this seller photo: the SAME person (same face, skin, hairstyle length and color) wearing the SAME clothes, in the SAME room, but with a new natural pose: ${pose}. Different from the original pose, believable and candid, full garment visible. ${look} ${KEEP}`
        : p.natural ? `Re-photograph this exact item from the seller's photo (the seller cut out the background) in a real place: ${p.natural}. Natural, believable, like a good photo taken by the shop owner with a phone, soft daylight, true-to-life color, crisp detail, no studio backdrop, no text. ${KEEP}`
        : `Retouch this exact seller photo, same product position, angle and framing. ${look} ${KEEP}` }));
    if (p.cover) jobs.push({ p, input, raw: path.join(RAW, "pose3", `${p.id}.png`), pub: path.join(PUB, "pose3", `${p.id}.jpg`), prompt: `${p.cover}. Natural soft daylight, true-to-life color, believable and candid, no studio backdrop, no text. ${KEEP}` });
  }
  await pool(jobs.filter(j => fs.existsSync(j.input) && (force || !fs.existsSync(j.raw))), 4, async j => {
    if (await retry(`natural ${path.basename(path.dirname(j.raw))}/${j.p.id}`, async () => gen(j.raw, { operation: "edit", image: await dataUrl(j.input), prompt: j.prompt }))) await toJpg(j.raw, j.pub, 1080);
  });
}

// 1d) phone: fotos naturales del Norte Phone 5 (como las tomaría el vendedor en casa o en la
//     tienda) para el lanzamiento: nada de fondos de estudio ni renders.
if (stage === "phone") {
  const P5 = path.join(RAW, "input", "norte-phone5.png"), casual = "A casual, natural photo taken with a phone by the seller: real everyday place, soft daylight, true-to-life color, slight natural imperfection, no studio backdrop, no render look, no text.";
  const trio = path.join(RAW, "extra", "phone-trio-in.jpg");
  if (!fs.existsSync(trio)) { const t = await Promise.all(["cut/norte-phone5.png", "extra/phone-grafito.png", "extra/phone-coral.png"].map(f => sharp(path.join(RAW, f)).resize(340, 1024, { fit: "contain", background: "#ffffff" }).flatten({ background: "#ffffff" }).toBuffer()));
    await sharp({ create: { width: 1024, height: 1024, channels: 3, background: "#ffffff" } }).composite(t.map((b, i) => ({ input: b, left: i * 342, top: 0 }))).jpeg().toFile(trio); }
  const jobs = [
    ["phone-mesa", P5, "The same phone lying on a light wooden desk at home, seen from slightly above, next to the edge of an open laptop, a ceramic coffee cup and a small plant; morning window light."],
    ["phone-estante", P5, "The same phone standing upright, leaning against a short stack of books on a light wooden shelf in a living room, back camera facing the viewer; soft daylight from a window."],
    ["phone-trio", trio, "The three phones from the image (blue, graphite and coral, exactly these colors and design) lying side by side face down on a natural linen tablecloth on a wooden table at home, seen from above, soft daylight."],
    ["phone-mano", P5, "A hand holding the same phone at chest height inside a cozy café with warm wooden tables and plants softly out of focus behind, back camera facing the viewer."],
    ["phone-mostrador", P5, "The same phone lying on a light stone shop counter next to a small paper shopping bag and a set of keys, soft store daylight."],
  ];
  // Versiones con encuadre para maquetar (teléfono más pequeño, a un lado, con superficie tranquila
  // libre para las tarjetas de texto), en orden vertical 2:3 y pensadas para recortar a 4:5.
  const R45 = "Vertical frame; keep everything important inside the central 80% of the height.";
  jobs.push(
    ["phone-mesa-c", P5, `The same phone lying on a light wooden desk at home, seen from above, placed in the RIGHT half of the frame and occupying about 40% of the frame height; the LEFT half is calm empty wooden desk surface; the edge of a laptop and a coffee cup peek in at the top corners only. Morning window light. ${R45}`],
    ["phone-estante-c", P5, `The same phone standing upright leaning against a short stack of books on a light wooden shelf in a living room, placed in the RIGHT half of the frame, back camera facing the viewer, the phone about 55% of the frame height; the LEFT half shows a calm softly blurred white wall and part of a sofa. Soft daylight. ${R45}`],
    ["phone-trio-c", trio, `The three phones from the image (blue, graphite and coral, exactly these colors and design) lying side by side face down in the CENTER band of the frame on a natural linen tablecloth on a wooden table, seen from above, the phones about 40% of the frame height, with calm empty tablecloth above and below them. Soft daylight. ${R45}`],
    ["phone-mano-c", P5, `A hand holding the same phone, back camera facing the viewer, in the UPPER-CENTER part of the frame, the phone about 45% of the frame height, inside a cozy café with warm wooden tables and plants softly out of focus; the lower third of the frame is calm blurred café background. ${R45}`],
    ["phone-mostrador-c", P5, `The same phone lying on a light stone shop counter, placed in the upper RIGHT of the frame and occupying about 40% of the frame height, a small paper shopping bag and a set of keys near the top-right corner; the LEFT half and the bottom are calm empty stone counter. Soft store daylight. ${R45}`],
  );
  await pool(jobs.filter(([n]) => force || !fs.existsSync(path.join(RAW, "extra", `${n}.png`))), 3, async ([n, src, scene]) => {
    const raw = path.join(RAW, "extra", `${n}.png`);
    if (await retry(`phone ${n}`, async () => gen(raw, { operation: "edit", image: await dataUrl(src), prompt: `${scene} ${casual} ${KEEP}` }))) await toJpg(raw, path.join(PUB, "extra", `${n}.jpg`), 1080);
  });
}

if (stage === "derived" || stage === "all") {
  const jobs = [];
  for (const p of pick(PRODUCTS)) {
    const input = path.join(RAW, "input", `${p.id}.png`);
    if (!fs.existsSync(input)) { console.log(`· sin foto de entrada: ${p.id}`); continue; }
    jobs.push({ label: `escena ${p.id}`, raw: path.join(RAW, "scene", `${p.id}.png`), pub: path.join(PUB, "scene", `${p.id}.jpg`), body: async () => ({ operation: "edit", image: await dataUrl(input), prompt: `${p.escena}. ${KEEP} Vertical 4:5 framing with calm space above the subject.` }), out: toJpg });
    const worn = /wearing/.test(p.foto);
    jobs.push({ label: `recorte ${p.id}`, raw: path.join(RAW, "cut", `${p.id}.png`), pub: path.join(PUB, "cut", `${p.id}.webp`), body: async () => ({ operation: "edit", image: await dataUrl(input), transparent: true,
      prompt: `${worn ? "Show only the garment from the photo as a clean invisible-mannequin (ghost mannequin) e-commerce packshot, front view, no person" : "Show only the product from the photo as a clean e-commerce packshot, front three-quarter view"}, isolated on a fully transparent background, the whole product inside the frame with generous margin, soft natural studio light. ${KEEP}` }), out: toCut });
  }
  // Variantes de color del teléfono (el vendedor las lista en su ficha).
  const phone = PRODUCTS.find(p => p.id === "norte-phone5");
  if (!only.length || only.includes("norte-phone5")) for (const [name, hex] of phone.variantes.slice(1)) {
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    jobs.push({ label: `variante ${slug}`, raw: path.join(RAW, "extra", `phone-${slug}.png`), pub: path.join(PUB, "extra", `phone-${slug}.webp`), after: "recorte norte-phone5",
      body: async () => ({ operation: "edit", image: await dataUrl(path.join(RAW, "cut", "norte-phone5.png")), transparent: true, prompt: `The exact same smartphone, same angle, shape, camera module and finish, only the back color changed to ${name} (${hex}) matte. Isolated on a fully transparent background with generous margin.` }), out: toCut });
  }
  // Portada del kit volta: las cuatro fotos de entrada en una sola referencia.
  const kit = PIECES.find(p => p.slug === "volta-setup");
  if (!only.length && !process.argv.includes("--nokit")) jobs.push({ label: "kit volta", raw: path.join(RAW, "extra", "volta-kit.png"), pub: path.join(PUB, "extra", "volta-kit.jpg"),
    body: async () => {
      const tiles = await Promise.all(kit.products.map(id => sharp(path.join(RAW, "input", `${id}.png`)).resize(512, 768, { fit: "cover" }).toBuffer()));
      const grid = await sharp({ create: { width: 1024, height: 1536, channels: 3, background: "#ffffff" } }).composite(tiles.map((b, i) => ({ input: b, left: (i % 2) * 512, top: Math.floor(i / 2) * 768 }))).jpeg({ quality: 88 }).toBuffer();
      return { operation: "edit", image: "data:image/jpeg;base64," + grid.toString("base64"), prompt: `The attached image is a grid of four separate product photos from one seller (braided cable, GaN charger, power bank, USB-C hub). Create one product campaign photo with all four exact products arranged neatly on a dark charcoal desk next to a laptop, top-down three-quarter view, moody soft light with lime green accents. ${KEEP} Every one of the four products must keep its exact look.` };
    }, out: toJpg });

  const done = new Set();
  await pool(jobs.sort((a, b) => !!a.after - !!b.after), 4, async j => {
    if (j.after) while (!done.has(j.after) && !fs.existsSync(path.join(RAW, "cut", "norte-phone5.png"))) await sleep(4000);
    if (force || !fs.existsSync(j.raw)) { const ok = await retry(j.label, async () => { await gen(j.raw, await j.body()); }); if (!ok) return; }
    done.add(j.label);
    await j.out(j.raw, j.pub);
  });
}
console.log("listo");
