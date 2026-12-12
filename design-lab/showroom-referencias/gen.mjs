// node design-lab/showroom-referencias/gen.mjs [--only=setup,webs] [--force]
// Showroom de referencias: el usuario sube una imagen de referencia y Polyedro IMG genera un
// carrusel solo IA con ese look, sobre otro tema. Mismo flujo que el modo "full IA" del editor:
// portada con la referencia del usuario (referenceKind "style"), resto con la portada como
// referencia de estilo + layout y visual propios por lámina (regla de relevancia).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { SETS, HANDLE } from "./content.mjs";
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
const PUB = path.join(ROOT, "apps/web/public/showrooms/showroom-referencias");
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(path.join(PUB, "img"), { recursive: true });
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const only = args.only ? String(args.only).split(",") : null;

const RULES = `COMPOSITION RULES: every text sits on a calm, clear area or on its own surface with strong contrast; one dominant entry point; headline at least 3x the body size; max 3 text levels; generous margins; no text in the outer 9% top and bottom bands. RELEVANCE: the visual shows something clearly related to what THIS slide says. Write ONLY the Spanish text given here, spelled exactly with correct accents; no extra words, badges, percentages, real company logos or invented data. Series footer on every slide: "${HANDLE}" small on one side and the folio on the other.`;
const VARY = `Same series as the reference image: keep its visual SYSTEM (materials, light, type treatment, colours, decorative vocabulary, finish) but use a DIFFERENT layout and DIFFERENT objects; do not reuse the reference's composition or hero object.`;
const q = s => `"${String(s).replace(/"/g, "'")}"`;
function prompt(c, s, i) {
  const last = i === c.slides.length - 1;
  const txt = [s.kicker && `small kicker ${q(s.kicker)}`, s.n && `numeral ${q(s.n)}`, `headline ${q(s.title)}`, s.url && `a search bar with the URL ${q(s.url)}`, `body line ${q(s.body)}`, s.callouts && `callouts ${s.callouts.map(q).join(" and ")}`, s.button && `a button-like element ${q(s.button)}`, i === 0 && !s.button && `a small swipe cue ${q("Desliza →")}`].filter(Boolean).join("; ");
  return `${i === 0 ? "COVER slide." : last ? "CLOSING slide." : `CONTENT slide ${i} of ${c.slides.length - 2}.`} ${s.shot} TEXT: ${txt}.${i ? " " + VARY : ""}`;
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

await Promise.all(SETS.filter(c => !only || only.includes(c.id)).map(async c => {
  const style = `REFERENCE LOOK: ${c.look}\n\n${RULES}`, total = c.slides.length;
  const run = async (i, ref) => {
    const raw = path.join(RAW, `${c.id}-${i + 1}.png`);
    if (!fs.existsSync(raw) || args.force) {
      const t = Date.now();
      try {
        const j = await call({ operation: "full-slide", prompt: prompt(c, c.slides[i], i), style: style.slice(0, 2800), palette: c.palette, slideIndex: i, slideCount: total, referenceImage: ref, referenceKind: "style", quality: "high" });
        fs.writeFileSync(raw, Buffer.from(j.image.split(",")[1], "base64"));
        console.log(`✓ ${c.id}-${i + 1} (${Math.round((Date.now() - t) / 1000)}s)`);
      } catch (e) { console.log(`✗ ${c.id}-${i + 1}: ${e.message}`); return; }
    }
    await publish(raw, path.join(PUB, "img", `${c.id}-${i + 1}.jpg`));
  };
  await run(0, await dataUrl(path.join(PUB, "ref", `${c.ref}.jpg`)));
  const cover = path.join(RAW, `${c.id}-1.png`);
  if (fs.existsSync(cover)) { const ref = await dataUrl(cover); await Promise.all(c.slides.slice(1).map((_, k) => run(k + 1, ref))); }
}));
const manifest = SETS.map(c => ({ id: c.id, label: c.label, topic: c.topic, title: c.slides[0].title, ref: `ref/${c.ref}.jpg`, slides: c.slides.map((_, i) => `img/${c.id}-${i + 1}.jpg`) }));
fs.writeFileSync(path.join(PUB, "data.js"), "window.REFS = " + JSON.stringify(manifest, null, 1) + ";\n");
console.log("listo ·", manifest.length, "carruseles");
