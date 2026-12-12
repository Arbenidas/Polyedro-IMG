// node design-lab/showroom-estilos/gen.mjs [--only=desk-collage,swiss-grid] [--force]
// Showroom de estilos (solo IA): un carrusel por cada estilo del Studio, generado igual que el
// modo "full IA" del editor (carousel-editor.component.ts):
//   · portada → operación `full-slide` con la imagen de referencia del estilo (referenceKind "style")
//   · resto    → `full-slide` con la portada como referencia de ESTILO (no de composición) y un
//                layout y objetos propios por lámina (SHOTS en content.mjs), para que no se repitan
//   · styleBible = arquetipo de director.ts (VISUAL_ARCHETYPES) + reglas de composición del proyecto
//   · recorte central 2:3 → 4:5 (1080×1350), como el editor.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { CAROUSELS as STUDIO, INTERNAL, HANDLE, SHOTS } from "./content.mjs";
const CAROUSELS = [...STUDIO, ...INTERNAL];
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));

const env = Object.fromEntries(fs.readFileSync(new URL("../../.env", import.meta.url), "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const FN = `${env.SUPABASE_URL}/functions/v1/img-openai`;
const base = { "Content-Type": "application/json", apikey: env.SUPABASE_PUBLISHABLE_KEY, Origin: "http://localhost:3002" };
let tokenP = null;
async function call(body, auth = true) {
  const token = auth ? await (tokenP ??= call({ operation: "session" }, false).then(j => j.access_token)) : null;
  for (let k = 1; ; k++) {
    const r = await fetch(FN, { method: "POST", headers: { ...base, Authorization: `Bearer ${auth ? token : env.SUPABASE_PUBLISHABLE_KEY}` }, body: JSON.stringify(body) });
    const j = await r.json();
    if (r.ok) return j;
    if (k >= 3 || r.status < 429) throw new Error(`${r.status} ${j.error?.code}: ${j.error?.message}`);
    await new Promise(res => setTimeout(res, 8000 * k));
  }
}

const DIR = import.meta.dirname, RAW = path.join(DIR, "raw"), ROOT = path.resolve(DIR, "../..");
const PUB = path.join(ROOT, "apps/web/public/showrooms/showroom-estilos");
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(path.join(PUB, "img"), { recursive: true });
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const only = args.only ? String(args.only).split(",") : null;

// Arquetipos del director (fuente única: la edge function).
const directorSrc = fs.readFileSync(path.join(ROOT, "supabase/functions/img-openai/director.ts"), "utf8");
const ARCH = id => (new RegExp(`"${id}": "((?:[^"\\\\]|\\\\.)*)"`).exec(directorSrc) ?? [])[1]?.replace(/`/g, "");
const LABEL = Object.fromEntries([...fs.readFileSync(path.join(ROOT, "apps/web/src/app/features/studio/studio.service.ts"), "utf8").matchAll(/id: "([a-z-]+)", label: "([^"]+)"/g)].map(m => [m[1], m[2]]));

// Aprendizajes de los showrooms anteriores: texto con buen contraste en zonas despejadas, una
// sola jerarquía clara, nada pegado a los bordes, sin insignias inventadas ni datos extra.
const RULES = `COMPOSITION RULES learned from previous showrooms: the image is the main attraction but every text sits on a calm, clear area or on its own solid shape (paper strip, sticky note, card) with strong contrast — never on a busy part of the image and never over a dark gradient; one dominant entry point; headline at least 3x the body size; max 3 text levels; generous margins; keep the brand handle and the folio inside the safe zone (no text in the outer 9% top and bottom bands, which are cropped to 4:5). RELEVANCE: every visual must show something clearly related to what THIS slide says (the real interface, screen, code, device, document or tool of the topic, or a simple diagram labelled with words from the text); no decorative objects unrelated to the topic. Write ONLY the Spanish text given here, spelled exactly, with correct accents; no extra words, badges, stickers, percentages, logos of real companies or invented data. Series footer on every slide: "${HANDLE}" small on one side and the folio on the other.`;
// Las láminas interiores comparten el SISTEMA de estilo, no la composición de la portada.
const VARY = `This slide belongs to the same series as the reference image: keep its visual SYSTEM (materials, textures, type families, colour palette, decorative vocabulary, finish, footer) but use a CLEARLY DIFFERENT layout and DIFFERENT objects. Do NOT reuse the reference's hero object, its object positions, or its composition.`;
const q = s => `"${String(s).replace(/"/g, "'")}"`;

function slides(c) {
  const n = 2 + c.points.length;
  return [
    { id: 1, prompt: `COVER slide (hook) for a ${c.topic.toLowerCase()} carousel. Small kicker ${q(c.cover.kicker)}. Huge headline ${q(c.cover.title)} with the key words ${q(c.cover.key)} emphasised as the second voice of the style. Short subtitle ${q(c.cover.sub)}. Hero visual: ${c.cover.visual}. A small swipe cue ${q("Desliza →")}.` },
    ...c.points.map((p, k) => ({ id: k + 2, prompt: `CONTENT slide ${k + 1} of ${c.points.length}. ${SHOTS[c.style][k]} A big numeral ${q(p.n)}, the point title ${q(p.t)} as the headline and one short body line ${q(p.d)}. ${VARY}` })),
    { id: n, prompt: `CLOSING slide. ${SHOTS[c.style][c.points.length]} Headline ${q(c.cta.title)}. One line ${q(c.cta.body)}. A clear button-like shape with the text ${q(c.cta.button)}. ${VARY}` },
  ];
}

// El modelo deja el pie (handle + folio) hacia el 92% de la altura: un recorte central 4:5 lo
// cortaría. Se recortan solo 64 px arriba y abajo y los costados se rellenan con la misma
// lámina desenfocada (mismo método que el catálogo solo IA).
async function publish(raw, out) {
  const core = await sharp(raw).extract({ left: 0, top: 64, width: 1024, height: 1408 }).resize({ height: 1350 }).toBuffer();
  const cw = (await sharp(core).metadata()).width, side = await sharp(raw).resize(1080, 1350, { fit: "cover" }).blur(28).modulate({ brightness: 0.92 }).toBuffer();
  await sharp(side).composite([{ input: core, left: Math.round((1080 - cw) / 2), top: 0 }]).jpeg({ quality: 86, mozjpeg: true }).toFile(out);
}
const dataUrl = async (file, w = 768) => "data:image/jpeg;base64," + (await sharp(file).resize({ width: w }).jpeg({ quality: 82 }).toBuffer()).toString("base64");

const manifest = [];
await Promise.all(CAROUSELS.filter(c => !only || only.includes(c.style)).map(async c => {
  const arch = ARCH(c.style);
  if (!arch) throw new Error(`Sin arquetipo para ${c.style}`);
  const style = `${arch}\n\n${RULES}`;
  const list = slides(c), total = list.length;
  const run = async (s, ref, kind) => {
    const raw = path.join(RAW, `${c.style}-${s.id}.png`);
    if (!fs.existsSync(raw) || args.force) {
      const t = Date.now();
      try {
        const j = await call({ operation: "full-slide", prompt: s.prompt, style: style.slice(0, 2800), palette: c.palette, slideIndex: s.id - 1, slideCount: total, ...(ref ? { referenceImage: ref, referenceKind: kind } : {}), quality: "high" });
        fs.writeFileSync(raw, Buffer.from(j.image.split(",")[1], "base64"));
        console.log(`✓ ${c.style}-${s.id} (${Math.round((Date.now() - t) / 1000)}s)`);
      } catch (e) { console.log(`✗ ${c.style}-${s.id}: ${e.message}`); return; }
    }
    await publish(raw, path.join(PUB, "img", `${c.style}-${s.id}.jpg`));
  };
  // Los estilos internos del director no tienen imagen de referencia: portada solo con la descripción.
  const refFile = path.join(ROOT, "apps/web/public/styles", `ref-${c.style}.jpg`);
  await run(list[0], fs.existsSync(refFile) ? await dataUrl(refFile) : undefined, "style");
  const cover = path.join(RAW, `${c.style}-1.png`);
  if (fs.existsSync(cover)) { const ref = await dataUrl(cover); await Promise.all(list.slice(1).map(s => run(s, ref, "style"))); }
}));
for (const c of CAROUSELS) manifest.push({ style: c.style, label: c.label ?? LABEL[c.style] ?? c.style, internal: !!c.internal, topic: c.topic, title: c.cover.title, ref: c.internal ? null : `../../styles/ref-${c.style}.jpg`, slides: slides(c).map(s => `img/${c.style}-${s.id}.jpg`) });
fs.writeFileSync(path.join(PUB, "data.js"), "window.ESTILOS = " + JSON.stringify(manifest, null, 1) + ";\n");
console.log("listo ·", manifest.length, "carruseles");
