import type { SocialBlendMode, SocialCanvasElement, SocialCanvasScene, SocialImageFilter, SocialShadowPreset, SocialTextRun } from "@polyedro/contracts";
import { iconSvg } from "../carousel/carousel-icons";

/**
 * Traduce la dirección de arte de la IA a capas editables. La IA decide el
 * concepto, la paleta, las fuentes y dónde va cada capa (en % del lienzo);
 * aquí se pasa a píxeles, se mide el texto para que quepa en su caja, se
 * protege la lectura sobre fotos y las imágenes entran como huecos que el
 * editor reemplaza al generarlas.
 */

export type DirectedLayer =
  | { type: "text"; role: string; text: string; x: number; y: number; w: number; h: number; rotate: number; font: "display" | "text" | "accent"; size: number; weight: number; color: string; align: "left" | "center" | "right"; upper: boolean; tracking: number; highlight?: string; highlightColor?: string; panel?: string; textStroke?: { color: string; width: number }; blendMode?: SocialBlendMode; shadowPreset?: SocialShadowPreset }
  | { type: "paper-strip"; text: string; x: number; y: number; w: number; h: number; rotate: number; bg: string; color: string; size: number; font?: "display" | "text" | "accent" }
  | { type: "sticker-text"; text: string; x: number; y: number; w: number; h: number; rotate: number; color: string; strokeColor: string; strokeWidth: number; size: number; font?: "display" | "accent" }
  | { type: "sticky-note"; text: string; x: number; y: number; w: number; h: number; rotate: number; bg: string; color: string; size: number; tape?: boolean }
  | { type: "ui-frame"; x: number; y: number; w: number; h: number; rotate: number; color: string; label?: string }
  | { type: "svg"; name?: string; svg: string; x: number; y: number; w: number; h: number; rotate: number; opacity?: number; blendMode?: SocialBlendMode; shadowPreset?: SocialShadowPreset }
  | { type: "pill"; text: string; x: number; y: number; w: number; h: number; rotate: number; bg: string; color: string; size: number }
  | { type: "card"; x: number; y: number; w: number; h: number; rotate: number; bg: string; border?: string; accentBar?: string; radius: number; shadow?: boolean }
  | { type: "image"; kind: "cutout" | "photo" | "illustration"; prompt: string; x: number; y: number; w: number; h: number; rotate: number; imageFilter?: SocialImageFilter; duotoneColors?: [string, string]; dieCutBorder?: { color: string; width: number }; maskSvg?: string; blendMode?: SocialBlendMode; shadowPreset?: SocialShadowPreset }
  | { type: "shape"; shape: "rect" | "circle" | "line" | "arrow"; x: number; y: number; w: number; h: number; rotate: number; color: string; opacity: number; radius: number; stroke: number; blendMode?: SocialBlendMode }
  | { type: "icon"; icon: string; x: number; y: number; w: number; h: number; rotate: number; color: string };
export type DirectedBackground =
  | { type: "full-ai"; prompt: string }
  | { type: "image"; prompt: string; negativeSpace: "top" | "bottom" | "left" | "right" | "center" }
  | { type: "texture"; texture: "cutting-mat-green" | "paper-cream-grain"; color: string }
  | { type: "color"; color: string; grain?: boolean }
  | { type: "gradient"; color: string; color2: string; angle: number; grain?: boolean };
export type DirectedSlide = { heading?: string; intent: string; finish?: "film-grain" | "folded-poster" | "none"; background: DirectedBackground; layers: DirectedLayer[] };
export type DirectedColors = { background: string; surface: string; ink: string; muted: string; accent: string; accent2: string };
export type DirectedFonts = { display: string; text: string; accent: string };
export type DirectedPiece = {
  approach?: "editorial" | "full-ai";
  title: string; hook: string; caption: string; cta: string; concept: string; colors: DirectedColors; fonts: DirectedFonts; imageStyle: string;
  slides: DirectedSlide[]; sources: Array<{ title: string; url: string }>; model: string;
};
/** Estilo común de la pieza, para generar sus imágenes después. */
export type DirectorDesign = { approach?: "editorial" | "full-ai"; style?: string; styleReferenceUrl?: string; /** Fotos propias (data URL) que deben salir en las láminas de Arte IA. */ photos?: string[]; /** Estética fija de una inspiración: manda sobre el estilo que escriba el director. */ styleLock?: { style: string; palette?: string[] }; colors: DirectedColors; fonts: DirectedFonts; imageStyle: string; concept: string };

/** Imagen pendiente: el editor la genera y la pone en el hueco `elementId`. */
export type PendingArt = { slideId: string; elementId: string; kind: "cutout" | "photo" | "illustration" | "background" | "full-slide"; slideIndex?: number; prompt: string; width: number; height: number; negativeSpace?: string; rotation?: number; failed?: string };

const W = 1080, H = 1350;

/* ---------- Fuentes ---------- */

/** Fuentes de Google Fonts que la IA puede elegir, con sus pesos reales. Las demás ya vienen en la app. */
const GOOGLE: Record<string, number[]> = {
  "Playfair Display": [400, 700, 900], "Bebas Neue": [400], "DM Serif Display": [400], "Syne": [400, 700, 800], "Archivo Black": [400],
  "Fraunces": [400, 700, 900], "Unbounded": [400, 700, 900], "Sora": [400, 600, 800], "Bricolage Grotesque": [400, 600, 800],
  "Space Mono": [400, 700], "Oswald": [400, 600, 700], "Big Shoulders Display": [400, 700, 900], "Manrope": [400, 600, 800], "Libre Caslon Text": [400, 700],
  "Fredoka": [400, 600, 700], "Great Vibes": [400], "Permanent Marker": [400], "Gochi Hand": [400], "Bodoni Moda": [400, 700, 900],
};
const LOCAL: Record<string, number[]> = { "Anton": [400], "Instrument Serif": [400], "Caveat": [400, 700], "Share Tech Mono": [400], "Merriweather": [400, 700] };

/** El peso disponible más cercano: evita negritas falsas en fuentes de un solo peso. */
export function weightFor(family: string, wanted: number) {
  const weights = GOOGLE[family] ?? LOCAL[family];
  if (!weights) return wanted;
  return weights.reduce((best, w) => Math.abs(w - wanted) < Math.abs(best - wanted) ? w : best, weights[0]!);
}

const requested = new Set<string>();
/** Carga (una vez) las fuentes de Google que use la pieza y espera a que estén listas para medir. */
export async function ensureFonts(families: Iterable<string>) {
  const list = [...new Set(families)].filter(Boolean);
  for (const family of list) {
    if (!GOOGLE[family] || requested.has(family)) continue;
    requested.add(family);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}:wght@${GOOGLE[family]!.join(";")}&display=swap`;
    document.head.appendChild(link);
    await new Promise(resolve => { link.onload = resolve; link.onerror = resolve; setTimeout(resolve, 4000); });
  }
  if (!document.fonts) return;
  await Promise.all(list.flatMap(family => (GOOGLE[family] ?? LOCAL[family] ?? [400, 700]).map(w => document.fonts.load(`${w} 64px "${family}"`).catch(() => undefined))));
}

/** Familias usadas en una pieza ya guardada, para cargarlas al abrir el editor. */
export function sceneFamilies(scenes: Array<SocialCanvasScene | undefined>) {
  return scenes.flatMap(scene => scene?.elements.flatMap(e => [e.fontFamily ?? "", ...(e.textStyles ?? []).map(r => r.style.fontFamily ?? "")]) ?? []).filter(Boolean);
}

/* ---------- Texto ---------- */

let measurer: CanvasRenderingContext2D | null = null;
const ctx = () => measurer ??= document.createElement("canvas").getContext("2d")!;

function lines(text: string, font: string, width: number, spacing: number) {
  const c = ctx(); c.font = font;
  const measure = (s: string) => c.measureText(s).width + spacing * s.length;
  const out: string[] = [];
  let widest = 0;
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure(next) > width) { out.push(line); widest = Math.max(widest, measure(line)); line = word; } else line = next;
    }
    out.push(line); widest = Math.max(widest, measure(line));
  }
  return { count: out.length, widest };
}

/** Tamaño que cabe en la caja empezando por el que pidió la IA; si ni al 55 % cabe, la caja crece hacia abajo. */
function fitText(text: string, family: string, weight: number, width: number, height: number, wanted: number, tracking: number, lineHeight: number) {
  const floor = Math.max(18, Math.round(wanted * 0.55));
  for (let size = Math.round(wanted); size >= floor; size -= Math.max(1, Math.round(size * 0.04))) {
    const { count, widest } = lines(text, `${weight} ${size}px "${family}"`, width, size * tracking / 1000);
    if (count * size * lineHeight <= height && widest <= width + 1) return { size, height: Math.ceil(count * size * lineHeight) };
  }
  const { count } = lines(text, `${weight} ${floor}px "${family}"`, width, floor * tracking / 1000);
  return { size: floor, height: Math.ceil(count * floor * lineHeight) };
}

function highlightRuns(text: string, highlight: string | undefined, fill: string | undefined): SocialTextRun[] | undefined {
  if (!highlight || !fill) return undefined;
  const chars = Array.from(text.toLowerCase()), target = Array.from(highlight.toLowerCase());
  for (let i = 0; i + target.length <= chars.length; i++) if (target.every((c, k) => chars[i + k] === c)) return [{ start: i, end: i + target.length, style: { fill } }];
  return undefined;
}

const id = () => crypto.randomUUID();
const px = (value: number, total: number) => Math.round(value / 100 * total);

/* ---------- SVG de apoyo (degradados, grano, flechas) ---------- */

function gradientSvg(a: string, b: string, angle: number) {
  const rad = (angle - 90) * Math.PI / 180, x = Math.cos(rad) / 2, y = Math.sin(rad) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="g" x1="${0.5 - x}" y1="${0.5 - y}" x2="${0.5 + x}" y2="${0.5 + y}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/></svg>`;
}
const GRAIN = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0"/></filter><rect width="${W}" height="${H}" filter="url(#n)"/></svg>`;

function arrowSvg(dx: number, dy: number, color: string, stroke: number) {
  const pad = stroke * 3, w = Math.abs(dx) + pad * 2, h = Math.abs(dy) + pad * 2;
  const x1 = dx >= 0 ? pad : w - pad, y1 = dy >= 0 ? pad : h - pad, x2 = x1 + dx, y2 = y1 + dy;
  const angle = Math.atan2(dy, dx), head = stroke * 3.2;
  const p = (a: number) => `${x2 - head * Math.cos(angle - a)},${y2 - head * Math.sin(angle - a)}`;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" fill="none"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><polyline points="${p(0.45)} ${x2},${y2} ${p(-0.45)}"/></g></svg>`, w, h, pad };
}

function uiFrameSvg(w: number, h: number, color: string) {
  const s = 10, half = s / 2;
  const x0 = half, y0 = half, x1 = Math.max(s + 2, w - half), y1 = Math.max(s + 2, h - half);
  const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
  const pts = [[x0, y0], [xm, y0], [x1, y0], [x1, ym], [x1, y1], [xm, y1], [x0, y1], [x0, ym]];
  const handles = pts.map(([hx, hy]) => `<rect x="${hx! - half}" y="${hy! - half}" width="${s}" height="${s}" fill="#FFFFFF" stroke="${color}" stroke-width="2"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="none" stroke="${color}" stroke-width="2"/>${handles}</svg>`;
}

/* ---------- Composición ---------- */

export async function composeDirectedSlide(slide: DirectedSlide, index: number, total: number, piece: Pick<DirectedPiece, "colors" | "fonts">, slideId: string, pending: PendingArt[]): Promise<SocialCanvasScene> {
  const { colors, fonts } = piece;
  const els: SocialCanvasElement[] = [];
  const bg = slide.background;
  const overPhoto = bg.type === "image";
  let background = colors.background;

  if (bg.type === "full-ai") {
    const slot: SocialCanvasElement = { id: id(), type: "rect", role: "image-slot", name: `Lámina ${String(index + 1).padStart(2, "0")} IA · generando…`, x: 0, y: 0, width: W, height: H, fill: colors.surface, opacity: 1 };
    els.push(slot);
    pending.push({ slideId, elementId: slot.id, kind: "full-slide", slideIndex: index, prompt: bg.prompt, width: W, height: H });
    return { version: 1, width: W, height: H, background: colors.background, elements: els };
  }
  if (bg.type === "color") background = bg.color;
  if (bg.type === "texture") {
    background = bg.color;
    const texturePath = bg.texture === "cutting-mat-green" ? "/textures/cutting-mat-green.jpg" : "/textures/paper-cream-grain.jpg";
    els.push({ id: id(), type: "image", role: "template", name: bg.texture === "cutting-mat-green" ? "Fondo tapete de corte" : "Fondo papel crema", x: 0, y: 0, width: W, height: H, assetPath: texturePath, imageFit: "cover", locked: true });
  }
  if (bg.type === "gradient") {
    background = bg.color;
    els.push({ id: id(), type: "svg", role: "custom", name: "Fondo degradado", x: 0, y: 0, width: W, height: H, svg: gradientSvg(bg.color, bg.color2, bg.angle) });
  }
  if (bg.type === "image") {
    const slot: SocialCanvasElement = { id: id(), type: "rect", role: "image-slot", name: "Fondo · generando…", x: 0, y: 0, width: W, height: H, fill: colors.surface, opacity: 1 };
    els.push(slot);
    pending.push({ slideId, elementId: slot.id, kind: "background", prompt: bg.prompt, width: W, height: H, negativeSpace: bg.negativeSpace });
  }
  if ((bg.type === "color" || bg.type === "gradient") && bg.grain) els.push({ id: id(), type: "svg", role: "finish", name: "Textura de grano", x: 0, y: 0, width: W, height: H, svg: GRAIN, opacity: 0.22, locked: true });

  for (const layer of slide.layers) {
    const x = px(layer.x, W), y = px(layer.y, H), w = Math.max(8, px(layer.w, W)), h = Math.max(4, px(layer.h, H));
    const rotation = layer.rotate || undefined;
    switch (layer.type) {
      case "text": {
        const family = fonts[layer.font] ?? fonts.text;
        const weight = weightFor(family, layer.weight);
        const text = layer.upper ? layer.text.toUpperCase() : layer.text;
        const lineHeight = layer.size >= 90 ? 0.96 : layer.size >= 48 ? 1.06 : 1.3;
        const width = Math.min(w, W - x - 24);
        const fitted = fitText(text, family, weight, width, h, layer.size, layer.tracking, lineHeight);
        if (layer.panel) {
          const pad = Math.round(Math.max(18, fitted.size * 0.35));
          els.push({ id: id(), type: "rect", role: "custom", name: "Panel de texto", x: x - pad, y: y - pad * 0.7, width: width + pad * 2, height: fitted.height + pad * 1.4, fill: layer.panel, radius: Math.round(pad * 0.6), rotation, opacity: 0.94 });
        }
        const runs = highlightRuns(text, layer.highlight, layer.highlightColor);
        els.push({
          id: id(), type: "text", role: "custom", name: textName(layer.role), text, x, y, width, height: fitted.height, rotation,
          fontSize: fitted.size, fontWeight: weight, fontFamily: family, fill: layer.color, lineHeight, textAlign: layer.align,
          ...(layer.tracking ? { charSpacing: layer.tracking } : {}), ...(runs ? { textStyles: runs } : {}),
          ...(layer.textStroke ? { textStroke: layer.textStroke } : {}),
          ...(layer.blendMode ? { blendMode: layer.blendMode } : {}),
          ...(layer.shadowPreset ? { shadowPreset: layer.shadowPreset } : overPhoto && !layer.panel ? { shadow: { color: "rgba(0,0,0,.45)", blur: Math.round(fitted.size * 0.25), offsetX: 0, offsetY: 2 } } : {}),
        });
        break;
      }
      case "paper-strip": {
        const family = fonts[layer.font ?? "display"] ?? fonts.display;
        const weight = weightFor(family, 800);
        const padX = Math.max(20, Math.round(layer.size * 0.32));
        const padY = Math.max(12, Math.round(layer.size * 0.18));
        const fitted = fitText(layer.text, family, weight, Math.max(80, w - padX * 2), Math.max(48, h - padY * 2), layer.size, -35, 1.02);
        const stripH = Math.max(h, fitted.height + padY * 2);
        const stripId = id();
        els.push({
          id: stripId, type: "rect", role: "custom", name: `Tira · ${layer.text.slice(0, 18)}`, x, y, width: w, height: stripH, fill: layer.bg, radius: 2, rotation,
          shadowPreset: "sticky-note",
        });
        els.push({
          id: id(), type: "text", role: "custom", anchor: stripId, name: "Texto tira", text: layer.text,
          x: x + padX, y: y + Math.round((stripH - fitted.height) / 2), width: Math.max(40, w - padX * 2), height: fitted.height,
          rotation, fontSize: fitted.size, fontWeight: weight, fontFamily: family, fill: layer.color, lineHeight: 1.02, textAlign: "center", charSpacing: -35,
        });
        break;
      }
      case "sticker-text": {
        const family = fonts[layer.font ?? "display"] ?? fonts.display;
        const weight = weightFor(family, 900);
        const fitted = fitText(layer.text, family, weight, Math.max(120, w), Math.max(60, h), layer.size, -30, 0.96);
        els.push({
          id: id(), type: "text", role: "custom", name: `Sticker · ${layer.text.slice(0, 18)}`, text: layer.text,
          x, y, width: w, height: fitted.height, rotation,
          fontSize: fitted.size, fontWeight: weight, fontFamily: family, fill: layer.color, lineHeight: 0.96, textAlign: "center", charSpacing: -30,
          textStroke: { color: layer.strokeColor, width: layer.strokeWidth },
          shadowPreset: "studio-cutout",
        });
        break;
      }
      case "sticky-note": {
        const family = "Caveat";
        const pad = Math.max(18, Math.round(w * 0.1));
        const fitted = fitText(layer.text, family, 700, Math.max(60, w - pad * 2), Math.max(48, h - pad * 2), layer.size, 0, 1.15);
        const noteH = Math.max(h, fitted.height + pad * 2);
        const noteId = id();
        els.push({
          id: noteId, type: "rect", role: "custom", name: `Post-it · ${layer.text.slice(0, 16)}`, x, y, width: w, height: noteH, fill: layer.bg, radius: 3, rotation,
          shadowPreset: "sticky-note",
        });
        if (layer.tape !== false) {
          const tapeW = Math.round(w * 0.42), tapeH = Math.round(tapeW * 0.28);
          els.push({
            id: id(), type: "image", role: "custom", anchor: noteId, name: "Cinta adhesiva",
            x: x + Math.round((w - tapeW) / 2), y: y - Math.round(tapeH * 0.45), width: tapeW, height: tapeH,
            rotation: (rotation ?? 0) - 2, assetPath: "/textures/masking-tape.jpg", imageFit: "cover", blendMode: "multiply", opacity: 0.78,
          });
        }
        els.push({
          id: id(), type: "text", role: "custom", anchor: noteId, name: "Texto post-it", text: layer.text,
          x: x + pad, y: y + Math.round((noteH - fitted.height) / 2), width: Math.max(40, w - pad * 2), height: fitted.height,
          rotation, fontSize: fitted.size, fontWeight: 700, fontFamily: family, fill: layer.color, lineHeight: 1.15, textAlign: "center",
        });
        break;
      }
      case "ui-frame": {
        const frameId = id();
        els.push({
          id: frameId, type: "svg", role: "custom", name: layer.label ? `Marco UI · ${layer.label}` : "Marco selección UI",
          x, y, width: w, height: h, rotation, svg: uiFrameSvg(w, h, layer.color),
        });
        if (layer.label) {
          els.push({
            id: id(), type: "text", role: "custom", anchor: frameId, name: "Etiqueta UI", text: layer.label,
            x: x + 4, y: Math.max(4, y - 26), width: Math.max(120, w), height: 22, rotation,
            fontSize: 18, fontWeight: 600, fontFamily: "Share Tech Mono", fill: layer.color, lineHeight: 1.1, textAlign: "left",
          });
        }
        break;
      }
      case "svg": {
        els.push({
          id: id(), type: "svg", role: "custom", name: layer.name || "Gráfico SVG",
          x, y, width: w, height: h, rotation, svg: layer.svg, opacity: layer.opacity ?? 1,
          ...(layer.blendMode ? { blendMode: layer.blendMode } : {}),
          ...(layer.shadowPreset ? { shadowPreset: layer.shadowPreset } : {}),
        });
        break;
      }
      case "image": {
        const slot: SocialCanvasElement = {
          id: id(), type: "rect", role: "image-slot", name: `${layer.kind === "cutout" ? "Objeto" : "Imagen"} · generando…`,
          x, y, width: w, height: h, fill: colors.accent2, opacity: layer.kind === "cutout" ? 0.16 : 0.3,
          radius: layer.kind === "cutout" ? Math.round(Math.min(w, h) / 2) : 0, rotation,
          ...(layer.imageFilter ? { imageFilter: layer.imageFilter } : {}),
          ...(layer.duotoneColors ? { duotoneColors: layer.duotoneColors } : {}),
          ...(layer.dieCutBorder ? { dieCutBorder: layer.dieCutBorder } : {}),
          ...(layer.maskSvg ? { clipSvg: layer.maskSvg } : {}),
          ...(layer.blendMode ? { blendMode: layer.blendMode } : {}),
          ...(layer.shadowPreset ? { shadowPreset: layer.shadowPreset } : {}),
        };
        els.push(slot);
        pending.push({ slideId, elementId: slot.id, kind: layer.kind, prompt: layer.prompt, width: w, height: h, rotation });
        break;
      }
      case "shape": {
        if (layer.shape === "arrow" || layer.shape === "line") {
          const dx = px(layer.w, W), dy = px(layer.h, H);
          if (layer.shape === "arrow") {
            const a = arrowSvg(dx, dy, layer.color, layer.stroke);
            els.push({ id: id(), type: "svg", role: "custom", name: "Flecha", x: Math.min(x, x + dx) - a.pad, y: Math.min(y, y + dy) - a.pad, width: a.w, height: a.h, svg: a.svg, opacity: layer.opacity, ...(layer.blendMode ? { blendMode: layer.blendMode } : {}) });
          } else els.push({ id: id(), type: "line", role: "custom", name: "Línea", x, y, width: dx, height: dy, stroke: layer.color, strokeWidth: layer.stroke, opacity: layer.opacity, ...(layer.blendMode ? { blendMode: layer.blendMode } : {}) });
        } else {
          els.push({ id: id(), type: layer.shape === "circle" ? (Math.abs(w - h) < 4 ? "circle" : "ellipse") : "rect", role: "custom", name: layer.shape === "circle" ? "Círculo" : "Forma", x, y, width: w, height: layer.shape === "circle" && Math.abs(w - h) < 4 ? w : h, fill: layer.color, opacity: layer.opacity, radius: layer.radius, rotation, ...(layer.blendMode ? { blendMode: layer.blendMode } : {}) });
        }
        break;
      }
      case "pill": {
        const family = fonts.text || "Space Grotesk Variable";
        const padX = Math.max(22, Math.round(layer.size * 0.85));
        const padY = Math.max(12, Math.round(layer.size * 0.45));
        const fitted = fitText(layer.text, family, 700, Math.max(80, w - padX * 2), Math.max(36, h - padY * 2), layer.size, 20, 1.15);
        const pillH = Math.max(h, fitted.height + padY * 2);
        els.push({
          id: id(), type: "rect", role: "custom", name: `Sticker · ${layer.text.slice(0, 18)}`, x, y, width: w, height: pillH, fill: layer.bg, radius: Math.round(pillH / 2), rotation,
          shadow: { color: "rgba(0,0,0,0.16)", blur: 18, offsetX: 0, offsetY: 8 },
        });
        els.push({
          id: id(), type: "text", role: "custom", name: "Texto sticker", text: layer.text,
          x: x + padX, y: y + Math.round((pillH - fitted.height) / 2), width: Math.max(40, w - padX * 2), height: fitted.height,
          rotation, fontSize: fitted.size, fontWeight: 700, fontFamily: family, fill: layer.color, lineHeight: 1.15, textAlign: "center",
        });
        break;
      }
      case "card": {
        els.push({
          id: id(), type: "rect", role: "custom", name: "Tarjeta editorial", x, y, width: w, height: h, fill: layer.bg, radius: layer.radius, rotation,
          ...(layer.border ? { stroke: layer.border, strokeWidth: 2 } : {}),
          ...(layer.shadow !== false ? { shadow: { color: "rgba(0,0,0,0.14)", blur: 26, offsetX: 0, offsetY: 12 } } : {}),
        });
        if (layer.accentBar) {
          els.push({
            id: id(), type: "rect", role: "custom", name: "Acento de tarjeta", x: x + 20, y: y + 14, width: Math.max(48, Math.min(120, Math.round(w * 0.28))), height: 6, fill: layer.accentBar, radius: 3, rotation,
          });
        }
        break;
      }
      case "icon": {
        const size = Math.min(w, h);
        els.push({ id: id(), type: "svg", role: "custom", name: `Ícono ${layer.icon}`, x, y, width: size, height: size, rotation, svg: iconSvg(layer.icon, { stroke: layer.color, strokeWidth: 1.8 }, size) });
        break;
      }
    }
  }
  if (total > 1) {
    const light = overPhoto || contrastWith(background) < 4.5;
    els.push({ id: id(), type: "text", role: "folio", name: "Folio", text: `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`, x: W - 260, y: H - 64, width: 200, height: 28, fontSize: 22, fontWeight: 600, fontFamily: fonts.text, fill: light ? "#FFFFFF" : colors.ink, textAlign: "right", opacity: 0.7, charSpacing: 80 });
  }
  if (slide.finish === "folded-poster") {
    els.push({ id: id(), type: "image", role: "finish", name: "Acabado póster doblado", x: 0, y: 0, width: W, height: H, assetPath: "/textures/folded-poster.jpg", imageFit: "cover", blendMode: "multiply", opacity: 0.42, locked: true });
  } else if (slide.finish === "film-grain") {
    els.push({ id: id(), type: "svg", role: "finish", name: "Acabado grano analógico", x: 0, y: 0, width: W, height: H, svg: GRAIN, blendMode: "overlay", opacity: 0.24, locked: true });
  }
  return { version: 1, width: W, height: H, background, elements: els };

  function contrastWith(color: string) {
    const lum = (c: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
    const [a, b] = [lum(colors.ink), lum(color)].sort((m, n) => n - m);
    return (a! + 0.05) / (b! + 0.05);
  }
}

function textName(role: string) {
  return ({ hook: "Gancho", title: "Titular", body: "Texto", label: "Etiqueta", number: "Cifra", quote: "Cita", caption: "Nota" } as Record<string, string>)[role] ?? "Texto";
}
