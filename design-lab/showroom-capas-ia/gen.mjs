// node design-lab/showroom-capas-ia/gen.mjs [--only=desk-collage] [--force]
// Showroom "capas con calidad IA": la IA pinta el PLATO de cada lámina (escena, objetos,
// texturas, luz) sin una sola letra y dejando despejada la zona del texto; la tipografía,
// cintas, notas, botones y pie son capas editables (capas-ia.js). Referencia de estilo =
// portada del estilo en el selector del Studio (apps/web/public/styles/ref-<id>.jpg).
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

import { PLAN } from "./plan.mjs";
const DIR = import.meta.dirname, RAW = path.join(DIR, "raw"), ROOT = path.resolve(DIR, "../..");
const PUB = path.join(ROOT, "apps/web/public/showrooms/showroom-capas-ia");
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(path.join(PUB, "img"), { recursive: true });
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const only = args.only ? String(args.only).split(",") : null;
const directorSrc = fs.readFileSync(path.join(ROOT, "supabase/functions/img-openai/director.ts"), "utf8");
const ARCH = id => (new RegExp(`"${id}": "((?:[^"\\\\]|\\\\.)*)"`).exec(directorSrc) ?? [])[1]?.replace(/`/g, "");
const ZONE = { top: "upper half", bottom: "lower half", left: "left half", right: "right half", center: "central area" };
const NOTEXT = "ABSOLUTELY NO TEXT anywhere: no letters, words, numbers, logos, labels, captions, folios or handles; any paper, card, label, note or screen that would carry text is left BLANK. This is a background plate: the typography will be added later as separate layers.";
const dataUrl = async (file, w = 768) => "data:image/jpeg;base64," + (await sharp(file).resize({ width: w }).jpeg({ quality: 82 }).toBuffer()).toString("base64");

await Promise.all(Object.entries(PLAN).filter(([id]) => !only || only.includes(id)).map(async ([id, c]) => {
  const ref = await dataUrl(path.join(ROOT, "apps/web/public/styles", `ref-${id}.jpg`));
  await Promise.all(c.plates.map(async (plate, i) => {
    const raw = path.join(RAW, `${id}-${i + 1}.png`);
    if (!fs.existsSync(raw) || args.force) {
      const t = Date.now();
      try {
        const j = await call({ operation: "full-slide", quality: "high", style: `${ARCH(id)}\n\n${NOTEXT}`, palette: c.palette, referenceImage: ref, referenceKind: "style",
          prompt: `BACKGROUND PLATE for slide ${i + 1} of a carousel in this visual style. ${plate} Keep the ${ZONE[c.zones[i]]} calm, evenly lit and free of objects so large typography can sit there with strong contrast. Keep the outer 10% top and bottom bands simple (they are cropped). ${NOTEXT}` });
        fs.writeFileSync(raw, Buffer.from(j.image.split(",")[1], "base64"));
        console.log(`✓ ${id}-${i + 1} (${Math.round((Date.now() - t) / 1000)}s)`);
      } catch (e) { console.log(`✗ ${id}-${i + 1}: ${e.message}`); return; }
    }
    // 1024×1536 → recorte central 4:5 → 1080×1350 (la tipografía es capa: no hay pie que salvar).
    const m = await sharp(raw).metadata(), h = Math.round(m.width * 1.25);
    await sharp(raw).extract({ left: 0, top: Math.round((m.height - h) / 2), width: m.width, height: h }).resize(1080, 1350).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(PUB, "img", `${id}-${i + 1}.jpg`));
  }));
}));
const data = Object.fromEntries(Object.entries(PLAN).map(([id, c]) => [id, { topic: c.topic, palette: c.palette, zones: c.zones, slides: c.slides, plates: c.plates.map((_, i) => `img/${id}-${i + 1}.jpg`) }]));
fs.writeFileSync(path.join(PUB, "data.js"), "window.CAPASIA = " + JSON.stringify(data, null, 1) + ";\n");
console.log("listo ·", Object.keys(data).length, "estilos");
