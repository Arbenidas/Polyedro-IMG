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

// ── Reglas comunes (resumen accionable de RESEARCH.md + director.ts + REGLAS-COMPOSICION.md) ──
const RULES = `DESIGN RULES (non-negotiable): one dominant entry point per slide (the biggest, highest-contrast element); headline at least 3x the body size; max 3 text levels and 2 type families; 12-column grid with generous side margins; at least 35% calm negative space; 60-30-10 color (60% background, 30% ink/structure, 10% ONE accent used only on the key word, number or CTA); WCAG contrast >= 4.5:1 for all text; the background is never flat — it carries a subtle structure (paper grain, dot grid, halftone fade, soft organic shapes entering from a corner); a fixed series header and footer on every slide, BOTH placed inside the safe zone (the header's top edge at ~17% of the image height, the footer's baseline at ~83%; nothing at all in the outer 15% top and bottom bands except background texture), never touching the canvas edge; at most 3 decorative accents and never on top of text; the visual complements the headline as a fresh physical metaphor, never a literal repeat. CANVAS: the image is 2:3 but will be TRIMMED to 4:5 — the top 9% and bottom 9% bands are cut away and lost, so they must contain ONLY background texture: no logo, header, label, icon, footer, folio or object may enter them; start the header at 12% and end the footer at 88% of the height. LIGHTING: the background is evenly lit and the SAME light tone from edge to edge and corner to corner — absolutely no dark corners, vignette, smoke, fog, burnt or shadowed edges. Zero generic AI aesthetics: no dark neon, no glassmorphism, no glowing brains, no robots, no holograms. It must look designed by a top human editorial studio, printed and tactile.`;

/** Una piel por tema: escenario, voz tipográfica y sistema de serie (en inglés para el modelo). */
const SKINS = {
  editorial: p => `EDITORIAL MAGAZINE: warm off-white textured paper ${p.background} with fine print grain; headlines in a high-contrast editorial serif (like Fraunces SemiBold) in ink ${p.ink}, the KEY WORD set in italic serif in accent ${p.accent}; body in a clean humanist sans in ${p.muted}; small monospaced uppercase kicker with a tiny accent square; a large soft circle in ${p.accent2} sitting behind the photographic cutout object; realistic studio object photography with soft contact shadow. Series footer: "@polyedro" left and folio right in small monospaced caps.`,
  soft: p => `SOFT TECH: very light warm-grey background with a faint dot grid and two big translucent leaf/petal shapes in a pale tint of ${p.accent} entering from one corner (cut by the edge); centered brand header "Polyedro" with a small hexagon logo, a thin vertical divider and a two-line tagline "Ideas claras. / Diseño con intención."; TWO-VOICE headline: heavy geometric sans (like Plus Jakarta Sans ExtraBold) in near-black, with ONE word set in a thin elegant high-contrast display serif (like Italiana) in ${p.accent}; white rounded cards with soft long shadow; hand-brushed check and cross marks for comparisons. Footer: "@polyedro.studio" in italic sans left and a small rounded square arrow button right.`,
  bold: p => `BOLD LOWERCASE: alternate background between cream ${p.background === "#101B32" ? "#F8F4EC" : p.background} and near-black charcoal; giant all-lowercase grotesque headline (like Inter Tight Bold) with very tight leading and negative tracking, ONE word in ${p.accent} and the final period in ${p.accent}; a small italic serif kicker in ${p.accent} followed by three dots (middle one accent); a thick rounded ribbon/swoosh of ${p.accent} running BEHIND the photographic cutout object and off the right edge; two four-point sparkle stars in ${p.accent} in empty corners; avatar header "Polyedro Studio" with a circular logo. Footer folio "01 / 06" with the number in accent.`,
  swiss: p => `SWISS PRINCIPLE: crisp bone-white background with almost no texture; header with "Polyedro" in a serif wordmark left, a full-width thin black rule, and a widely letter-spaced label right with a short thick accent segment under it; widely letter-spaced uppercase kicker (tracking 0.3em) with its last word in ${p.accent}; monumental CONDENSED uppercase grotesque headline (like Oswald SemiBold) in black, ONE word in ${p.accent}; thin rules, annotation callout lines with small dots and numbered labels; a single clean object photo with a soft contact shadow and huge white space. Footer: thin full-width rule, "@POLYEDRO" left, folio right with the number in accent.`,
  poster: p => `FLAT POSTER: full-bleed flat saturated ${p.accent} background with heavy paper fibre grain and a halftone dot pattern fading in from the bottom-right corner; ultra-black heavy display uppercase headline (like Archivo Black) in near-black with ONE word in white; section label in heavy white uppercase; line diagrams drawn in thin black strokes; top bar with a small logo mark left, "@polyedro_studio" centered and a slash mark right; footer with heart, comment and share outline icons left and "Guárdalo para después" with a bookmark icon right.`,
  collage: p => `DESK COLLAGE: real cutting-mat background in deep ${p.background} green tone with a faint white measuring grid; 2–3 overhead photographic cutouts of real physical objects from the topic placed at the edges with studio shadows; headline split into torn/cut paper strips slightly rotated (-4° to +3°) in cream, ${p.accent} and ${p.accent2} with tight bold grotesque type; one yellow sticky note with masking tape and handwritten text; small dashed selection frames and paper stars. Film grain finish. Footer: "@polyedro" and folio in small caps on a paper tag.`,
};
const TOPIC_SKIN = { cafe: "editorial", dormir: "soft", "el-metodo": "bold", huerto: "swiss", moda: "poster", plantas: "collage" };

const q = s => `"${String(s).replace(/"/g, "'")}"`;
/** Seis láminas con arco narrativo: portada → pasos → comparativa → dato → mito → cierre. */
function slides(c) {
  return [
    { id: "cover", label: "Portada", prompt: `COVER slide (hook). Top: kicker ${q(c.kicker)}. Huge headline ${q(c.portada.titulo)} with the key word ${q(c.portada.palabra_clave)} treated as the second voice. Short subtitle ${q(c.portada.subtitulo)}. Hero visual: ${c.imagen.objeto}, large, lower right, partially overlapping the background shape, with soft realistic shadow. Lots of air around the headline.` },
    { id: "steps", label: "3 pasos", prompt: `STEPS slide. Kicker ${q("Paso a paso")}. Headline ${q(c.pasos.titulo)}. Three numbered rows separated by thin rules, each with a giant outlined numeral (1, 2, 3) and a bold short title: ${c.pasos.items.map((s, i) => `${i + 1} ${q(s.t)}`).join(", ")}; under each title one short line in small body text: ${c.pasos.items.map(s => q(s.d)).join(", ")}. No photo needed; maybe one tiny accent doodle.` },
    { id: "compare", label: "A vs B", prompt: `COMPARISON slide. Kicker ${q("Comparativa")}. Headline ${q(c.comparativa.titulo)}. Two side-by-side cards: left card titled ${q(c.comparativa.a)} and three short lines ${c.comparativa.a_items.map(q).join(", ")}; right card titled ${q(c.comparativa.b)} and three short lines ${c.comparativa.b_items.map(q).join(", ")}. A small round "vs" badge between the cards. Both options may be valid: mark each card with a neutral big letter "A" and "B" (or a small icon of the concept), NOT with a cross and a check, and give the right card the accent highlight.` },
    { id: "stat", label: "Cifra", prompt: `DATA slide on an inverted (dark) background for rhythm. Small label ${q(c.dato.etiqueta)}. MONUMENTAL number ${q(c.dato.valor)} in the accent color filling the width, as the single entry point. Thin divider. Headline ${q(c.dato.titulo)}. One short body line ${q(c.dato.cuerpo)}. Tiny source line ${q("Fuente · " + c.dato.fuente)}.` },
    { id: "myth", label: "Mito vs realidad", prompt: `MYTH vs REALITY slide. Top half on the light background: small label ${q("✕ Mito")} and the myth ${q("«" + c.mito.mito + "»")} large, in grey, struck through with a thick accent line. Bottom half is a dark block bleeding to the edges; a rotated rubber-stamp label ${q("✓ Realidad")} sits on the seam; inside the dark block the reality in large light type: ${q(c.mito.realidad)}.` },
    { id: "cta", label: "Cierre", prompt: `CLOSING slide. Centered: ${c.imagen.objeto} small and elegant at the top on its background shape. Headline centered ${q(c.cierre.titulo)}. One line ${q(c.cierre.cuerpo)}. A pill button in the accent color with a bookmark icon and the text ${q(c.cierre.boton)}.` },
  ];
}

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
