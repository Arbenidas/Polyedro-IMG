// node design-lab/styles-covers/gen.mjs [--only=desk-photo] [--force]
// Portadas del selector de estilos del Studio (apps/web/public/styles/ref-<id>.jpg, 600×800).
// Además de miniatura, la portada es la referencia visual que el modo IA completa usa para
// la primera lámina, así que se genera con el arquetipo del director (y, en los estilos que
// nacieron de una referencia del usuario, con esa referencia como guía de estilo).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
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
fs.mkdirSync(RAW, { recursive: true });
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const only = args.only ? String(args.only).split(",") : null;
const directorSrc = fs.readFileSync(path.join(ROOT, "supabase/functions/img-openai/director.ts"), "utf8");
const ARCH = id => (new RegExp(`"${id}": "((?:[^"\\\\]|\\\\.)*)"`).exec(directorSrc) ?? [])[1]?.replace(/`/g, "");
const REFS = path.join(ROOT, "apps/web/public/showrooms/showroom-referencias/ref");

const COVERS = [
  { id: "desk-photo", ref: "setup", poster: "headline 'REAL SETUP' in clean white grotesque on the bright curtains, a different tidy dark desk with a monitor showing a plain gradient (no artwork), lamp, plant, felt mat" },
  { id: "web-card", ref: "webs", poster: "huge serif title 'web card' , top labels 'POLYEDRO · STYLE · SAVE', a pill search bar 'https://polyedro.studio', a clean generic website screenshot in a white monitor, two lilac callouts 'Find it fast' and 'Save for later'" },
  { id: "paper-folder", ref: "carpeta", poster: "the cream folder on the desk with 'read this.' in big black serif printed on it, 'paper folder' in red serif italic, star doodle, paper clip, a small alarm clock cutout" },
  { id: "composition-guide", ref: "composicion", poster: "a 2×2 grid of bright flat-lay photos of a ceramic cup and a croissant with white dashed composition lines (center, diagonal, triangle, frame) and small black labels; big black headline 'PHOTO GUIDE' in a white area at the top" },
  { id: "sticker-desk", ref: "stickers", poster: "overhead sunny wooden desk with a laptop, a notebook and an iced coffee outlined with thick white sticker borders, hand-lettered headline 'STICKER desk' in pastel yellow and white with a wavy underline" },
  { id: "editorial-paper", poster: "headline 'EDITORIAL PAPER' in tight black grotesque with the word PAPER on an orange strip, a real fountain pen and a folded magazine page photographed with natural shadow, a yellow rotated sticker 'issue 01'" },
  { id: "photo-editorial", poster: "cinematic photo of a person by a big window at golden hour with lots of calm wall above, monumental white headline 'QUIET LIGHT' in the calm area" },
  { id: "swiss-editorial", poster: "pure white poster, orange top bar, black grotesque headline 'CHECK LIST' flush left, three rows with thin rules and clean checkboxes (two ticked in orange)" },
  { id: "data-editorial", poster: "bone paper, small monospaced label 'DATA STORY', a monumental black number '01' with an orange accent bar, a thin divider and a simple proportion bar" },
  { id: "anatomy-grid", poster: "technical cream grid paper, a central elevated white card with a short text highlighted in four pastel colours and numbered labels around it connected with thin lines, headline 'ANATOMY' in black grotesque" },
  { id: "clay-editorial", poster: "matte warm clay 3D sculpture of a smiling sun and stacked blocks on a cream background, headline 'CLAY 3D' in warm dark grotesque with 3D in terracotta" },
];
const dataUrl = async (file, w = 768) => "data:image/jpeg;base64," + (await sharp(file).resize({ width: w }).jpeg({ quality: 82 }).toBuffer()).toString("base64");
await Promise.all(COVERS.filter(c => !only || only.includes(c.id)).map(async c => {
  const raw = path.join(RAW, `${c.id}.png`);
  if (!fs.existsSync(raw) || args.force) {
    const body = { operation: "full-slide", quality: "high", style: ARCH(c.id),
      prompt: `STYLE SAMPLE POSTER for a style picker thumbnail: a striking, iconic example of this visual style that makes the style instantly recognisable. ${c.poster}. No folio, no handle, no footer, no extra text beyond the poster text given. Keep everything important inside the central 3:4 area.` };
    if (c.ref) Object.assign(body, { referenceImage: await dataUrl(path.join(REFS, `${c.ref}.jpg`)), referenceKind: "style" });
    try { const j = await call(body); fs.writeFileSync(raw, Buffer.from(j.image.split(",")[1], "base64")); console.log("✓", c.id); }
    catch (e) { console.log("✗", c.id, e.message); return; }
  }
  // 1024×1536 → recorte central 3:4 → 600×800, como las portadas existentes.
  const m = await sharp(raw).metadata(), h = Math.round(m.width * 4 / 3);
  await sharp(raw).extract({ left: 0, top: Math.round((m.height - h) / 2), width: m.width, height: h }).resize(600, 800).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(ROOT, "apps/web/public/styles", `ref-${c.id}.jpg`));
}));
