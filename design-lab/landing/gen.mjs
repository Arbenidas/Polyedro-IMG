// Generador de activos visuales originales para la landing page de Polyedro IMG.
// Usa el cliente de img-openai configurado en .env y exporta WebP + AVIF optimizados
// en apps/web/public/landing/ (1x y 2x para fondos decorativos).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { gen } from "../tools/img.mjs";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "../..");
const sharpPkg = fs.readdirSync(path.join(root, "node_modules/.pnpm")).find(d => d.startsWith("sharp@"));
const sharp = require(path.join(root, "node_modules/.pnpm", sharpPkg, "node_modules/sharp"));

const RAW_DIR = path.join(root, "design-lab/out/landing-raw");
const OUT_DIR = path.join(root, "apps/web/public/landing");
fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const force = process.argv.includes("--force");
const onlyArg = process.argv.find(a => a.startsWith("--only="));
const only = onlyArg ? onlyArg.slice("--only=".length).split(",") : null;

const ASSETS = [
  {
    id: "hero-atelier",
    kind: "backdrop",
    aspectRatio: 1.5,
    palette: ["#F1E9D8", "#E3392A", "#2257D4", "#F6C21C", "#15130F"],
    style: "Architectural overhead editorial studio photography with warm natural morning sunlight from the left, crisp tactile materials, clean matte cotton paper.",
    prompt: "Overhead top-down editorial photograph of an art director and risograph printmaker worktable covered in smooth warm cream cotton paper (#F1E9D8). CRITICAL COMPOSITION: the entire left 68% and center of the frame is completely empty, smooth, uncluttered warm cream paper (#F1E9D8) for typography. Arranged neatly ONLY along the far right 25% edge and bottom-right corner: three small glass jars of vibrant printmaking ink in vermilion red (#E3392A), cobalt blue (#2257D4) and golden yellow (#F6C21C), brass tailor scissors, a wooden drafting ruler, blank colorful paper offcuts, and two strips of masking tape. Soft natural window light, crisp contact shadows.",
  },
  {
    id: "dark-ink-desk",
    kind: "backdrop",
    aspectRatio: 1.5,
    palette: ["#171512", "#23201B", "#E3392A", "#2257D4", "#F6C21C"],
    style: "Moody gallery-lit overhead studio photograph of a dark charcoal slate printmaking workbench, authentic tactile studio props along the outer edges only.",
    prompt: "Top-down overhead photograph of a deep matte charcoal-black printmaker slate workbench (#171512). CRITICAL COMPOSITION: the central 78% of the frame is calm, smooth, completely empty matte dark charcoal surface (#171512). Strictly along the far outer top-right and far bottom-left edges sit blank colorful risograph ink test strips in vermilion red (#E3392A), cobalt blue (#2257D4), golden yellow (#F6C21C) and pastel pink (#F3A7BA), a steel ink spatula with a small dab of red ink, and strips of cream masking tape. Subtle warm directional studio light.",
  },
  {
    id: "layers-workbench",
    kind: "backdrop",
    aspectRatio: 1.5,
    palette: ["#F1E9D8", "#1D7A48", "#2257D4", "#D9B98A", "#15130F"],
    style: "Clean overhead editorial studio photograph on warm cream cotton paper, natural diffused studio lighting, tactile paper collage materials.",
    prompt: "Top-down overhead photograph of an editorial graphic designer table covered in smooth warm cream paper (#F1E9D8). CRITICAL COMPOSITION: the central 78% is completely empty, smooth warm cream paper (#F1E9D8). Peeking in ONLY from the far bottom-left corner is a small triangle of forest-green cutting mat (#1D7A48) with plain ruled lines and zero numbers, and at the far top-right corner sit layered blank torn paper scraps in cobalt blue (#2257D4) and kraft brown (#D9B98A) with brass compass dividers and masking tape.",
  },
  {
    id: "closing-poster-desk",
    kind: "backdrop",
    aspectRatio: 1.5,
    palette: ["#F1E9D8", "#E3392A", "#2257D4", "#F6C21C", "#F3A7BA"],
    style: "Warm sunlit editorial overhead studio photograph with soft afternoon window shadows, tactile uncoated printmaking papers.",
    prompt: "Top-down editorial photograph of a sunny printmaking studio table covered in warm cream paper (#F1E9D8). CRITICAL COMPOSITION: the left 65% and upper center are completely open, empty, smooth warm cream paper (#F1E9D8). Along the far right edge and bottom-right corner only sit overlapped blank colorful geometric print sheets in vermilion red (#E3392A), cobalt blue (#2257D4), golden yellow (#F6C21C) and soft pink (#F3A7BA), a wooden printmaking barren tool, masking tape, and soft dappled afternoon plant shadow.",
  },
  {
    id: "cutout-brayer",
    kind: "cutout",
    aspectRatio: 1,
    transparent: true,
    palette: ["#E3392A", "#D9B98A", "#15130F"],
    style: "Crisp studio product photography with natural directional lighting and authentic physical materials.",
    prompt: "A single handcrafted printmaker rubber ink brayer roller with a turned natural beechwood handle and black metal fork, its rubber roller freshly coated in rich glossy vermilion red ink (#E3392A), tilted at a 30-degree three-quarter angle seen slightly from above.",
  },
  {
    id: "cutout-loupe",
    kind: "cutout",
    aspectRatio: 1,
    transparent: true,
    palette: ["#15130F", "#D9B98A", "#F1E9D8"],
    style: "Crisp macro studio product photography of a classic precision optical tool.",
    prompt: "A vintage matte-black enameled brass folding printer linen-tester magnifying loupe standing open at a three-quarter angle, clear optical glass lens with subtle warm studio highlight, solid tactile metal construction.",
  },
  {
    id: "cutout-swatches",
    kind: "cutout",
    aspectRatio: 1,
    transparent: true,
    palette: ["#E3392A", "#F6C21C", "#2257D4", "#1D7A48", "#F3A7BA"],
    style: "Crisp overhead studio product photography of thick uncoated cotton paper cards.",
    prompt: "A physical fan deck of five thick blank uncoated paper color swatch cards fanned out in a neat arc — vermilion red (#E3392A), golden yellow (#F6C21C), cobalt blue (#2257D4), forest green (#1D7A48), and soft pink (#F3A7BA) — held together at the bottom corner by a small brass screw rivet, completely blank cards with no labels or numbers.",
  },
  {
    id: "filter-subject",
    kind: "subject",
    aspectRatio: 1,
    transparent: true,
    palette: ["#15130F", "#F6C21C", "#2257D4", "#F1E9D8"],
    style: "Crisp editorial studio portrait photography with sculptural key lighting and clean tonal separation.",
    prompt: "Waist-up editorial studio portrait of a creative young Hispanic art director woman with warm expression holding a classic silver medium-format film camera at chest level, wearing a structured ochre-mustard workwear jacket over a dark crewneck tee, crisp directional studio lighting with strong clean highlights and shadows, head and elbows fully inside the frame with generous empty margin.",
  },
];

async function exportAsset(asset, rawPath) {
  if (asset.kind === "backdrop") {
    // 2x (1536×1024) y 1x (960×640) en WebP y AVIF para image-set() y <picture>.
    await sharp(rawPath).resize(1536, 1024, { fit: "cover" }).webp({ quality: 82, effort: 5 }).toFile(path.join(OUT_DIR, `${asset.id}-2x.webp`));
    await sharp(rawPath).resize(960, 640, { fit: "cover" }).webp({ quality: 80, effort: 5 }).toFile(path.join(OUT_DIR, `${asset.id}.webp`));
    await sharp(rawPath).resize(1536, 1024, { fit: "cover" }).avif({ quality: 62, effort: 4 }).toFile(path.join(OUT_DIR, `${asset.id}-2x.avif`));
    await sharp(rawPath).resize(960, 640, { fit: "cover" }).avif({ quality: 58, effort: 4 }).toFile(path.join(OUT_DIR, `${asset.id}.avif`));
  } else if (asset.kind === "cutout") {
    // Recorta margen transparente sobrante y exporta WebP con alfa nítido.
    await sharp(rawPath).trim().resize({ width: 560, height: 560, fit: "inside", withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 92, effort: 5 }).toFile(path.join(OUT_DIR, `${asset.id}.webp`));
  } else {
    // Sujeto para el laboratorio en vivo de filtros de imprenta y despiece de capas.
    await sharp(rawPath).trim().resize({ width: 760, height: 760, fit: "inside", withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 95, effort: 5 }).toFile(path.join(OUT_DIR, `${asset.id}.webp`));
  }
}

const queue = ASSETS.filter(a => !only || only.includes(a.id));
console.log(`Generando ${queue.length} activos para la landing…`);

// Ejecutamos de 3 en 3 para no saturar límite por minuto de OpenAI.
const concurrency = 3;
let index = 0;
async function worker() {
  while (index < queue.length) {
    const asset = queue[index++];
    const rawPath = path.join(RAW_DIR, `${asset.id}.png`);
    const t0 = Date.now();
    if (!fs.existsSync(rawPath) || force) {
      const res = await gen(rawPath, {
        operation: "creative",
        prompt: asset.prompt,
        style: asset.style,
        palette: asset.palette,
        aspectRatio: asset.aspectRatio,
        transparent: Boolean(asset.transparent),
        quality: "high",
      });
      console.log(`✓ generado ${asset.id} (${res.model}, ${Math.round((Date.now() - t0) / 1000)}s)`);
    } else {
      console.log(`• reutilizando raw ${asset.id}`);
    }
    await exportAsset(asset, rawPath);
    console.log(`  → exportado ${asset.id} en public/landing/`);
  }
}

await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, () => worker()));
console.log("Listo: activos de landing generados en apps/web/public/landing/");
