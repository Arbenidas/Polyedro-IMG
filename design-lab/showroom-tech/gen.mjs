// node design-lab/showroom-tech/gen.mjs [--only=slug,slug] [--slides=1,3] [--force]
// Showroom TECH full IA: GPT Image (img-openai · full-slide) dibuja cada lámina completa con
// código, diagramas de arquitectura/flujo y árboles de carpetas. Carruseles: la portada va
// primero y sirve de referencia para el resto. Individuales: una lámina autosuficiente.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { call } from "./api.mjs";
const require = createRequire(import.meta.url);
const sharp = require(path.resolve(import.meta.dirname, "../../node_modules/.pnpm/sharp@0.35.4_@types+node@22.18.0/node_modules/sharp"));

const DIR = import.meta.dirname, CONTENT = path.join(DIR, "content"), RAW = path.join(DIR, "raw");
const PUB = path.resolve(DIR, "../../apps/web/public/showrooms/showroom-tech");
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));

const RULES = `DESIGN RULES (non-negotiable): one dominant entry point per slide; headline at least 3x body size; max 3 text levels; generous margins on a strict grid; at least 30% calm negative space; 60-30-10 color with ONE accent reserved for the key word, the highlighted code line or the critical arrow; WCAG contrast >= 4.5:1 for every text; diagrams are clean precise vector drawings (consistent stroke weight, aligned boxes, arrowheads that clearly touch their targets, no crossing lines); code is set in a real monospaced font with correct indentation, line numbers and restrained syntax colors derived from the palette. Zero generic AI aesthetics: no neon glow, no glowing circuits, no holograms, no robots, no glowing brains, no blue-purple gradients. It must look designed by a top human editorial/tech-publication studio.
CANVAS: the image is 2:3 but will be TRIMMED to 4:5 — the top 9% and bottom 9% bands are cut away and must contain ONLY background texture; start the header at 12% and end the footer (its bottom edge, folio included) at 82% of the height — never lower; the folio must be fully visible. LIGHTING: the page background is evenly lit and the same tone edge to edge (no vignette, smoke or dark corners).
TEXT: render every quoted string EXACTLY, character by character (Spanish accents, code symbols like { } ( ) => ; < > and indentation). Do not add any extra words, extra code snippets, extra UI windows, fake code or lorem ipsum: show code ONLY on slides that quote code lines, and only those lines.`;

const SKINS = {
  ide: p => `CODE EDITOR EDITORIAL: warm off-white paper page ${p.background} with fine grain; headline in a bold tight grotesque (like Inter Tight Bold) in ink ${p.ink}, the key word in accent ${p.accent}; code always shown inside a realistic editor window card: rounded 20px corners, background ${p.codeBg || "#1E1E22"}, three small window dots, a file tab with the file name, line numbers in muted grey, soft long shadow on the paper; highlighted code line marked with a translucent accent band and a thin callout line to a handwritten-style note; small mono kicker with a tiny accent square. Header: "Polyedro · Dev" left, topic tag right, thin rule. Footer: "@polyedro.dev" and the folio in small mono.`,
  blueprint: p => `TECHNICAL BLUEPRINT: deep blueprint paper in ${p.background} with a fine light grid and slight paper fibre; all drawings in crisp off-white technical line work (1.5px strokes), boxes with small corner ticks, dimension lines, numbered circular callouts in accent ${p.accent}; text in a condensed technical sans uppercase for labels and a clean grotesque for headlines in near-white; a small title block in the bottom-right corner like an engineering drawing (with "POLYEDRO · DEV" and the folio). Header: thin rule with kicker label.`,
  whiteboard: p => `NOTEBOOK / WHITEBOARD SKETCH: a clean dot-grid notebook page ${p.background} seen flat; diagrams hand-drawn with confident marker strokes in ink ${p.ink} and accent ${p.accent} (slightly imperfect but tidy boxes, curved arrows, circled numbers), labels in a neat handwritten marker font, headline in a bold grotesque; 1-2 yellow sticky notes ${p.accent2} with tape for key notes; a real marker pen lying at an edge with a soft shadow. Header: "Polyedro · Dev" and kicker. Footer: "@polyedro.dev" and folio.`,
  swiss: p => `SWISS TECH: crisp white page with almost no texture; full-width thin black rule header with "Polyedro" left and widely letter-spaced topic label right with a short thick accent segment; monumental tight grotesque headline in black with ONE word in accent ${p.accent}; diagrams as precise minimal vector drawings: black 2px strokes, square nodes, numbered labels in mono, accent only on the critical path; generous white space, strict 12-column grid. Footer: thin rule, "@POLYEDRO.DEV" left and folio right with the number in accent.`,
  clay: p => `ISOMETRIC CLAY: soft matte light background ${p.background} with a subtle paper grain; architecture drawn as tidy isometric 3D blocks in matte clay (servers as rounded slabs, databases as cylinders, users as simple rounded figures, queues as stacked tiles) in the palette ${p.panel}, ${p.accent}, ${p.accent2}, soft studio light and contact shadows; an AI model / LLM is drawn as a clay block with a simple speech-bubble or sparkle glyph — NEVER a brain icon; arrows as thick rounded ribbons in ink ${p.ink} with small label pills; headline in a friendly bold rounded grotesque in ink, key word in accent. Header: small logo pill "Polyedro · Dev". Footer: "@polyedro.dev" and folio.`,
  archive: p => `ARCHIVAL EDITORIAL: aged cream archival paper ${p.background} with fine print grain, like a museum exhibit card; a documentary-style photographic object of the era (vintage logbook page, period hardware) placed with soft natural light and a paper clip; headline in a high-contrast editorial serif in ink ${p.ink} with the key word in italic accent ${p.accent}; small typewriter-style captions with dates; one thin accent rule. Header: "Polyedro · Historia" left, catalogue number right. Footer: "@polyedro.dev".`,
};
const SKIN_OF = {
  "angular-signals": "ide", "flutter-arquitectura": "swiss", "java-virtual-threads": "ide", "http-url-viaje": "blueprint",
  "agente-ia-rag": "clay", "proyectos-nuevos-2026": "swiss", "http-status-chuleta": "swiss", "rest-graphql-grpc": "blueprint",
  "git-flujo-ramas": "whiteboard", "docker-capas": "clay", "event-loop-js": "whiteboard", "dato-primer-bug": "archive",
};

const q = s => `"${String(s ?? "").replace(/"/g, "'")}"`;
const head = l => `${l.titulo ? `Headline ${q(l.titulo)}${l.palabra_clave ? ` with the key word ${q(l.palabra_clave)} in the accent color` : ""}.` : ""}${l.subtitulo ? ` Subtitle ${q(l.subtitulo)}.` : ""}`;
const byId = l => Object.fromEntries((l.nodos ?? []).map(n => [n.id, n.label]));
function slidePrompt(l, c) {
  const ids = byId(l);
  const nodes = (l.nodos ?? []).map((n, i) => `box ${i + 1} labelled ${q(n.label)}${n.detalle ? ` with small caption ${q(n.detalle)}` : ""}`).join("; ");
  const arrows = (l.flechas ?? []).map(f => `arrow from ${q(ids[f.de] ?? f.de)} to ${q(ids[f.a] ?? f.a)}${f.label ? ` labelled ${q(f.label)}` : ""}`).join("; ");
  switch (l.tipo) {
    case "portada": return `COVER slide. Kicker ${q(c.kicker)}. ${head(l)} Hero visual: a striking but simple technical illustration that teases the topic (${c.tema}) — e.g. a fragment of a diagram or a code window peeking in from the edge — large, lower half, never covering the headline. The hero is purely graphic: it carries NO labels, NO extra words and NO invented claims; if code appears it is blurred/abstract, not readable.`;
    case "codigo": return `CODE slide. ${head(l)} A large code editor window (file tab ${q(l.codigo?.archivo)}, language ${l.codigo?.lenguaje}) showing EXACTLY these numbered lines, one per row, preserving indentation:\n${(l.codigo?.lineas ?? []).map((x, i) => `${i + 1}  ${x}`).join("\n")}\nHighlight line(s) ${(l.codigo?.resalta ?? []).join(", ")} with the accent band and connect them with a thin callout line to the note ${q(l.codigo?.nota)}. Nothing else on the slide.`;
    case "arquitectura": return `ARCHITECTURE DIAGRAM slide. ${head(l)} A clear architecture diagram: ${nodes}. Connections: ${arrows}. Layout in tidy layers/rows, generous spacing, legible labels; the main path in the accent color.`;
    case "flujo": return `FLOW DIAGRAM slide. ${head(l)} A step-by-step flow with numbered stages in reading order: ${nodes}. Connections: ${arrows}. Each stage numbered with a small circled number; the critical step highlighted in the accent color.`;
    case "estructura": return `PROJECT STRUCTURE slide. ${head(l)} A card showing this folder tree EXACTLY, with small folder and file icons and thin guide lines, preserving indentation:\n${(l.arbol ?? []).join("\n")}\n${l.items?.length ? `Beside it, 2-3 small annotations: ${l.items.map(i => `${q(i.t)} — ${q(i.d)}`).join("; ")}.` : ""}`;
    case "comparativa": return `COMPARISON slide. ${head(l)} Two side-by-side columns marked with big neutral letters "A" and "B": column A titled ${q(l.a)} with rows ${(l.a_items ?? []).map(q).join(", ")}; column B titled ${q(l.b)} with rows ${(l.b_items ?? []).map(q).join(", ")}. A small round "vs" badge between them; give one column the accent highlight.`;
    case "dato": return `DATA slide. Small label ${q(l.etiqueta)}. MONUMENTAL figure ${q(l.valor)} in the accent color as the single entry point. Thin divider. ${head(l)} Tiny source line ${q("Fuente · " + (l.fuente ?? ""))}.`;
    case "chuleta": return `CHEAT SHEET slide. ${head(l)} A tidy grid of ${l.items?.length} cells, each with a bold code/term and a short meaning: ${(l.items ?? []).map(i => `${q(i.t)} → ${q(i.d)}`).join("; ")}. Group by color family using tints of the palette; one cell in the accent color.`;
    case "cierre": return `CLOSING slide. ${head(l)} A small symbolic technical icon above the headline. A pill button in the accent color with a bookmark icon and the text ${q(l.boton || "Guárdalo")}.`;
    default: return `${head(l)} ${nodes ? `Diagram: ${nodes}. ${arrows}.` : ""}`;
  }
}

async function publish(raw, out) {
  const m = await sharp(raw).metadata();
  const h = Math.round(m.width * 1.25), top = Math.round((m.height - h) / 2);
  await sharp(raw).extract({ left: 0, top, width: m.width, height: h }).resize(1080, 1350).jpeg({ quality: 86, mozjpeg: true }).toFile(out);
}

const manifestPath = path.join(DIR, "manifest.json");
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};
const files = fs.readdirSync(CONTENT).filter(f => f.endsWith(".json")).filter(f => !args.only || String(args.only).split(",").includes(f.replace(/\.json$/, "")));
const onlySlides = args.slides ? String(args.slides).split(",").map(Number) : null;
let slot = 0;
await Promise.all(files.map(async f => {
  await new Promise(r => setTimeout(r, (slot++) * 2500));
  const c = JSON.parse(fs.readFileSync(path.join(CONTENT, f), "utf8")), slug = c._slug;
  const skin = SKIN_OF[slug] ?? "swiss", pal = c.paleta, single = c._formato === "individual";
  const laminas = single ? c.laminas.slice(0, 1) : c.laminas.slice(0, 6);
  const style = `${SKINS[skin](pal)}\n\n${RULES}\nTopic palette: background ${pal.background}, ink ${pal.ink}, muted ${pal.muted}, accent ${pal.accent}, accent 2 ${pal.accent2}, surface ${pal.panel}, code background ${pal.codeBg}.`;
  manifest[slug] = { formato: c._formato, skin, tema: c.tema, kicker: c.kicker, paleta: pal, sources: c._sources, style,
    slides: laminas.map((l, i) => ({ n: i + 1, tipo: l.tipo, titulo: l.titulo, prompt: slidePrompt(l, c), img: `img/${slug}-${i + 1}.jpg` })) };
  const run = async (i, ref) => {
    if (onlySlides && !onlySlides.includes(i + 1)) return;
    const raw = path.join(RAW, `${slug}-${i + 1}.png`);
    if (!fs.existsSync(raw) || args.force) {
      const s = manifest[slug].slides[i], t = Date.now();
      const body = { operation: "full-slide", prompt: single ? `${s.prompt} This is a standalone single post (no folio, no "swipe" hints).` : s.prompt, style, palette: [pal.background, pal.ink, pal.accent, pal.accent2, pal.panel].filter(Boolean), quality: "high",
        ...(single ? {} : { slideIndex: i, slideCount: laminas.length }), ...(ref ? { referenceImage: ref, referenceKind: "cover" } : {}) };
      // La función desplegada puede no tener aún slideIndex: lo repetimos en el prompt.
      if (!single) body.prompt += ` Series folio for THIS slide: "${String(i + 1).padStart(2, "0")} / ${String(laminas.length).padStart(2, "0")}" (never copy the reference folio).`;
      for (let attempt = 0; attempt < 3; attempt++) {
        try { const j = await call(body); fs.writeFileSync(raw, Buffer.from(j.image.split(",")[1], "base64")); console.log(`✓ ${slug}-${i + 1} ${s.tipo} (${skin}, ${Math.round((Date.now() - t) / 1000)}s)`); break; }
        catch (e) { if (attempt === 2 || !/429|5\d\d/.test(e.message)) { console.log(`✗ ${slug}-${i + 1}: ${e.message}`); return; } await new Promise(r => setTimeout(r, 20000 * (attempt + 1))); }
      }
    }
    await publish(raw, path.join(PUB, "img", `${slug}-${i + 1}.jpg`));
  };
  await run(0);
  if (single) return;
  const coverRaw = path.join(RAW, `${slug}-1.png`);
  const ref = fs.existsSync(coverRaw) ? "data:image/jpeg;base64," + (await sharp(coverRaw).resize({ width: 768 }).jpeg({ quality: 80 }).toBuffer()).toString("base64") : null;
  for (let i = 1; i < laminas.length; i += 3) await Promise.all([i, i + 1, i + 2].filter(k => k < laminas.length).map(k => run(k, ref)));
}));
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
fs.writeFileSync(path.join(PUB, "data.js"), "window.TECH = " + JSON.stringify(manifest) + ";\n");
console.log("manifest ·", Object.keys(manifest).length, "piezas");
