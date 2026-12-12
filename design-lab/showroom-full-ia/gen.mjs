// node design-lab/showroom-full-ia/gen.mjs [--only=cafe,dormir] [--slides=cover,steps] [--force]
// Showroom FULL IA: GPT Image dibuja la lámina completa (texto incluido) con la operación
// `full-slide` de img-openai. Copy = content/*.json del showroom v2; dirección = reglas del
// proyecto (RESEARCH.md + DESIGN_HARMONY_RULES + REGLAS-COMPOSICION.md) + una piel por tema.
// La portada se genera primero y se pasa como referencia al resto (serie coherente).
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
  const r = await fetch(FN, { method: "POST", headers: { ...base, Authorization: `Bearer ${auth ? token : env.SUPABASE_PUBLISHABLE_KEY}` }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(`${r.status} ${j.error?.code}: ${j.error?.message}`);
  return j;
}

const DIR = import.meta.dirname, CONTENT = path.resolve(DIR, "../showroom-v2/content"), RAW = path.join(DIR, "raw");
const PUB = path.resolve(DIR, "../../apps/web/public/showrooms/showroom-full-ia");
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const only = args.only ? String(args.only).split(",") : null;
const onlySlides = args.slides ? String(args.slides).split(",") : null;

import { RULES, SKINS, TOPIC_SKIN, slides } from "./skins.mjs";

const sleepCheck = f => fs.existsSync(f) && !args.force;
async function save(raw, b64) {
  fs.writeFileSync(raw, Buffer.from(b64.split(",")[1], "base64"));
}
async function publish(raw, out) {
  // 1024×1536 (2:3) → recorte central 4:5 → 1080×1350, como hace el editor.
  const img = sharp(raw); const m = await img.metadata();
  const h = Math.round(m.width * 1.25), top = Math.round((m.height - h) / 2);
  await sharp(raw).extract({ left: 0, top, width: m.width, height: h }).resize(1080, 1350).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
}

const manifest = fs.existsSync(path.join(DIR, "manifest.json")) ? JSON.parse(fs.readFileSync(path.join(DIR, "manifest.json"), "utf8")) : {};
const files = fs.readdirSync(CONTENT).filter(f => f.endsWith(".json")).filter(f => !only || only.some(o => f.startsWith(o)));
await Promise.all(files.map(async f => {
  const slug = f.replace(/\.json$/, ""), c = JSON.parse(fs.readFileSync(path.join(CONTENT, f), "utf8"));
  const skinId = Object.entries(TOPIC_SKIN).find(([k]) => slug.startsWith(k))?.[1] ?? "editorial";
  const pal = c.paleta, style = `${SKINS[skinId](pal)}\n\n${RULES}\nTopic palette (derive every color from it): background ${pal.background}, ink ${pal.ink}, muted ${pal.muted}, accent ${pal.accent}, accent 2 ${pal.accent2}, surface ${pal.panel}. Photography mood — applies ONLY to the photographic object itself, never to the slide background or lighting of the page: ${c.imagen.estilo.replace(/shadows?/gi, 'texture')}`;
  const list = slides(c);
  manifest[slug] = { skin: skinId, style, tema: c.tema, kicker: c.kicker, slides: list.map(s => ({ id: s.id, label: s.label, prompt: s.prompt, img: `img/${slug}-${s.id}.jpg` })) };
  const run = async (s, ref) => {
    const idx = list.indexOf(s) + 1;
    if (onlySlides && !onlySlides.includes(s.id)) return;
    const raw = path.join(RAW, `${slug}-${s.id}.png`);
    if (!sleepCheck(raw)) {
      const t = Date.now();
      try {
        const body = { operation: "full-slide", prompt: `${s.prompt} Series folio for THIS slide: "${String(idx).padStart(2, '0')} / 06" (slide ${idx} of 6 — do not copy the folio of the reference).`, style, palette: Object.values(pal).filter(v => /^#[0-9a-f]{6}$/i.test(v)), quality: "high" };
        if (ref) Object.assign(body, { referenceImage: ref, referenceKind: "cover" });
        const j = await call(body);
        await save(raw, j.image);
        console.log(`✓ ${slug}-${s.id} (${skinId}, ${Math.round((Date.now() - t) / 1000)}s)`);
      } catch (e) { console.log(`✗ ${slug}-${s.id}: ${e.message}`); return; }
    }
    await publish(raw, path.join(PUB, "img", `${slug}-${s.id}.jpg`));
  };
  await run(list[0]);
  const coverRaw = path.join(RAW, `${slug}-cover.png`);
  const ref = fs.existsSync(coverRaw) ? "data:image/jpeg;base64," + (await sharp(coverRaw).resize({ width: 768 }).jpeg({ quality: 80 }).toBuffer()).toString("base64") : null;
  await Promise.all(list.slice(1).map(s => run(s, ref)));
}));
fs.writeFileSync(path.join(DIR, "manifest.json"), JSON.stringify(manifest, null, 2));
fs.writeFileSync(path.join(PUB, "data.js"), "window.FULLIA = " + JSON.stringify(manifest) + ";\n");
console.log("manifest ·", Object.keys(manifest).length, "temas");
