import type { SocialCanvasElement, SocialCanvasScene, SocialTextRun } from "@polyedro/contracts";

/**
 * Convierte la dirección de arte que escribió la IA en capas editables.
 * La IA decide el layout, el texto, los colores, las fuentes y qué imágenes
 * van en cada lámina; aquí se calcula la geometría y se mide el texto para que
 * cada titular quepa en su caja. Las imágenes entran como huecos
 * (`role: "image-slot"`) que el editor reemplaza al generarlas.
 */

export type DirectorLayout = "full-bleed" | "split-top" | "split-side" | "cutout-hero" | "big-stat" | "list" | "quote" | "cta";
export type DirectorImage = { kind: "photo" | "illustration" | "cutout"; prompt: string };
export type DirectorSlide = {
  layout: DirectorLayout; kicker: string; title: string; highlight?: string; body: string;
  items: Array<{ title: string; text: string }>; stat?: { value: string; label: string }; action: string;
  image?: DirectorImage; support: DirectorImage[];
};
export type DirectorDesign = { background: string; ink: string; accent: string; accent2: string; headingFont: string; bodyFont: string; imageStyle: string };
export type DirectorPiece = { title: string; hook: string; caption: string; cta: string; sources: Array<{ title: string; url: string }>; design: DirectorDesign; slides: DirectorSlide[]; model: string };

/** Imagen pendiente: el editor la genera y la pone en el hueco `elementId`. */
export type PendingArt = { slideId: string; elementId: string; kind: DirectorImage["kind"]; prompt: string; width: number; height: number; failed?: string };

const W = 1080, H = 1350, M = 88;

let measurer: CanvasRenderingContext2D | null = null;
function ctx() { return measurer ??= document.createElement("canvas").getContext("2d")!; }

function wrap(text: string, font: string, width: number): string[] {
  const c = ctx(); c.font = font;
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && c.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

/** El mayor tamaño (entre min y max) con el que el texto cabe en la caja, sin partir palabras. */
function fit(text: string, family: string, weight: number, width: number, height: number, max: number, min: number, lineHeight: number) {
  for (let size = max; size >= min; size -= 2) {
    const font = `${weight} ${size}px "${family}"`;
    const lines = wrap(text, font, width);
    const widest = Math.max(...lines.map(l => ctx().measureText(l).width));
    if (lines.length * size * lineHeight <= height && widest <= width) return { size, height: Math.ceil(lines.length * size * lineHeight) };
  }
  const lines = wrap(text, `${weight} ${min}px "${family}"`, width);
  return { size: min, height: Math.ceil(lines.length * min * lineHeight) };
}

const id = () => crypto.randomUUID();
function readable(on: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(on.slice(i, i + 2), 16));
  return (0.299 * r! + 0.587 * g! + 0.114 * b!) > 150 ? "#141414" : "#FFFFFF";
}

function highlightRuns(text: string, highlight: string | undefined, fill: string): SocialTextRun[] | undefined {
  if (!highlight) return undefined;
  const chars = Array.from(text), target = Array.from(highlight.toLowerCase());
  const lower = chars.map(c => c.toLowerCase());
  for (let i = 0; i + target.length <= lower.length; i++) {
    if (target.every((c, k) => lower[i + k] === c)) return [{ start: i, end: i + target.length, style: { fill } }];
  }
  return undefined;
}

type Text = { text: string; x: number; y: number; width: number; height: number; family: string; weight: number; max: number; min: number; fill: string; lineHeight?: number; name: string; align?: "left" | "center" | "right"; highlight?: string; accent?: string; spacing?: number; upper?: boolean };
function text(t: Text): SocialCanvasElement {
  const value = t.upper ? t.text.toUpperCase() : t.text;
  const lineHeight = t.lineHeight ?? 1.05;
  const fitted = fit(value, t.family, t.weight, t.width, t.height, t.max, t.min, lineHeight);
  const runs = highlightRuns(value, t.highlight, t.accent ?? t.fill);
  return {
    id: id(), type: "text", role: "custom", name: t.name, text: value, x: t.x, y: t.y, width: t.width, height: fitted.height,
    fontSize: fitted.size, fontWeight: t.weight, fontFamily: t.family, fill: t.fill, lineHeight, textAlign: t.align ?? "left",
    ...(t.spacing ? { charSpacing: t.spacing } : {}), ...(runs ? { textStyles: runs } : {}),
  };
}
const measured = (e: SocialCanvasElement) => e.y + e.height;

function slot(slide: string, image: DirectorImage, x: number, y: number, width: number, height: number, fill: string, pending: PendingArt[], name: string): SocialCanvasElement {
  const element: SocialCanvasElement = { id: id(), type: "rect", role: "image-slot", name: `${name} · generando…`, x, y, width, height, fill, opacity: image.kind === "cutout" ? 0.18 : 0.35, radius: image.kind === "cutout" ? 24 : 0 };
  pending.push({ slideId: slide, elementId: element.id, kind: image.kind, prompt: image.prompt, width: Math.round(width), height: Math.round(height) });
  return element;
}

/** Escena de una lámina a partir de la dirección. */
export async function composeDirectorSlide(slide: DirectorSlide, index: number, total: number, d: DirectorDesign, slideId: string, pending: PendingArt[]): Promise<SocialCanvasScene> {
  await Promise.all([d.headingFont, d.bodyFont].map(f => document.fonts?.load(`700 64px "${f}"`).catch(() => undefined)));
  const els: SocialCanvasElement[] = [];
  const heading = d.headingFont, body = d.bodyFont;
  const headWeight = heading === "Anton" || heading === "Instrument Serif" ? 400 : 700;
  const kicker = (fill: string, y = M) => slide.kicker ? els.push(text({ text: slide.kicker, x: M, y, width: W - 2 * M, height: 44, family: body, weight: 700, max: 28, min: 20, fill, name: "Antetítulo", spacing: 120, upper: true })) : 0;
  const folio = (fill: string) => els.push({ id: id(), type: "text", role: "folio", name: "Folio", text: `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`, x: W - M - 200, y: H - M + 20, width: 200, height: 30, fontSize: 24, fontWeight: 600, fontFamily: body, fill, textAlign: "right", opacity: 0.6 });
  const supports = (positions: Array<[number, number]>, size = 250) => slide.support.slice(0, positions.length).forEach((s, i) => els.push(slot(slideId, s, positions[i]![0], positions[i]![1], size, size, d.accent2, pending, `Recurso ${i + 1}`)));
  let background = d.background;

  switch (slide.layout) {
    case "full-bleed": {
      const light = "#FFFFFF";
      els.push(slot(slideId, slide.image!, 0, 0, W, H, d.accent, pending, "Imagen principal"));
      els.push({ id: id(), type: "rect", role: "custom", name: "Velo para leer", x: 0, y: H * 0.42, width: W, height: H * 0.58, fill: "#000000", opacity: 0.5 });
      kicker(d.accent2, H * 0.52);
      const title = text({ text: slide.title, x: M, y: H * 0.57, width: W - 2 * M, height: H * 0.24, family: heading, weight: headWeight, max: 140, min: 64, fill: light, name: "Titular", highlight: slide.highlight, accent: d.accent2 });
      els.push(title);
      if (slide.body) els.push(text({ text: slide.body, x: M, y: measured(title) + 28, width: W - 2 * M, height: H - M - measured(title) - 60, family: body, weight: 500, max: 38, min: 26, fill: light, lineHeight: 1.3, name: "Texto" }));
      folio(light);
      break;
    }
    case "split-top": {
      els.push(slot(slideId, slide.image!, 0, 0, W, H * 0.54, d.accent, pending, "Imagen"));
      kicker(d.accent, H * 0.58);
      const title = text({ text: slide.title, x: M, y: H * 0.58 + (slide.kicker ? 56 : 0), width: W - 2 * M, height: H * 0.2, family: heading, weight: headWeight, max: 104, min: 54, fill: d.ink, name: "Titular", highlight: slide.highlight, accent: d.accent });
      els.push(title);
      if (slide.body) els.push(text({ text: slide.body, x: M, y: measured(title) + 24, width: W - 2 * M, height: H - M - measured(title) - 50, family: body, weight: 400, max: 38, min: 26, fill: d.ink, lineHeight: 1.3, name: "Texto" }));
      folio(d.ink);
      break;
    }
    case "split-side": {
      els.push(slot(slideId, slide.image!, W * 0.5, 0, W * 0.5, H, d.accent, pending, "Imagen"));
      const col = W * 0.5 - M - 36;
      kicker(d.accent, H * 0.22);
      const title = text({ text: slide.title, x: M, y: H * 0.22 + 60, width: col, height: H * 0.36, family: heading, weight: headWeight, max: 96, min: 46, fill: d.ink, name: "Titular", highlight: slide.highlight, accent: d.accent });
      els.push(title);
      if (slide.body) els.push(text({ text: slide.body, x: M, y: measured(title) + 28, width: col, height: H - M - measured(title) - 60, family: body, weight: 400, max: 36, min: 24, fill: d.ink, lineHeight: 1.3, name: "Texto" }));
      els.push({ id: id(), type: "rect", role: "custom", name: "Línea de acento", x: M, y: H * 0.22 - 30, width: 90, height: 10, fill: d.accent });
      folio(d.ink);
      break;
    }
    case "cutout-hero": {
      kicker(d.accent);
      const title = text({ text: slide.title, x: M, y: M + 60, width: W - 2 * M, height: H * 0.42, family: heading, weight: headWeight, max: 170, min: 72, fill: d.ink, name: "Titular", lineHeight: 0.98, highlight: slide.highlight, accent: d.accent });
      els.push(title);
      const top = Math.max(measured(title) - 60, H * 0.4);
      els.push({ id: id(), type: "circle", role: "custom", name: "Forma de fondo", x: W * 0.3, y: top + 40, width: W * 0.62, height: W * 0.62, fill: d.accent2, opacity: 0.9 });
      els.push(slot(slideId, slide.image!, W * 0.26, top, W * 0.7, H - top - 40, d.accent, pending, "Objeto recortado"));
      if (slide.body) els.push(text({ text: slide.body, x: M, y: H - M - 220, width: W * 0.36, height: 200, family: body, weight: 500, max: 34, min: 24, fill: d.ink, lineHeight: 1.3, name: "Texto" }));
      folio(d.ink);
      break;
    }
    case "big-stat": {
      kicker(d.accent);
      const title = text({ text: slide.title, x: M, y: M + 60, width: W - 2 * M, height: 200, family: heading, weight: headWeight, max: 84, min: 48, fill: d.ink, name: "Titular", highlight: slide.highlight, accent: d.accent });
      els.push(title);
      const value = text({ text: slide.stat!.value, x: M, y: measured(title) + 40, width: W - 2 * M, height: H * 0.34, family: heading, weight: headWeight, max: 380, min: 120, fill: d.accent, lineHeight: 0.95, name: "Cifra" });
      els.push(value);
      if (slide.stat!.label) els.push(text({ text: slide.stat!.label, x: M, y: measured(value) + 24, width: slide.image ? W * 0.5 : W - 2 * M, height: 220, family: body, weight: 600, max: 52, min: 30, fill: d.ink, lineHeight: 1.2, name: "Etiqueta" }));
      if (slide.image) els.push(slot(slideId, slide.image, W - M - 380, H - M - 420, 380, 380, d.accent2, pending, "Imagen de apoyo"));
      else supports([[W - M - 260, H - M - 300]], 260);
      folio(d.ink);
      break;
    }
    case "list": {
      kicker(d.accent);
      if (slide.image) els.push(slot(slideId, slide.image, W - M - 250, M + 10, 250, 250, d.accent2, pending, "Imagen de apoyo"));
      const title = text({ text: slide.title, x: M, y: M + 56, width: W - 2 * M - (slide.image || slide.support.length ? 280 : 0), height: 230, family: heading, weight: headWeight, max: 92, min: 50, fill: d.ink, name: "Titular", highlight: slide.highlight, accent: d.accent });
      els.push(title);
      const start = measured(title) + 60, room = H - M - 70 - start;
      const step = Math.min(220, room / Math.max(1, slide.items.length));
      slide.items.forEach((item, i) => {
        const y = start + i * step;
        els.push({ id: id(), type: "rect", role: "custom", name: `Número ${i + 1}`, x: M, y, width: 92, height: 92, fill: i % 2 ? d.accent2 : d.accent, radius: 22 });
        els.push({ id: id(), type: "text", role: "custom", name: `Número ${i + 1} · texto`, text: String(i + 1).padStart(2, "0"), x: M, y: y + 22, width: 92, height: 50, fontSize: 42, fontWeight: 800, fontFamily: body, fill: readable(i % 2 ? d.accent2 : d.accent), textAlign: "center" });
        const head = text({ text: item.title, x: M + 124, y: y + 4, width: W - 2 * M - 124, height: 60, family: body, weight: 700, max: 44, min: 30, fill: d.ink, name: `Paso ${i + 1}` });
        els.push(head);
        if (item.text) els.push(text({ text: item.text, x: M + 124, y: measured(head) + 8, width: W - 2 * M - 124, height: step - (measured(head) - y) - 30, family: body, weight: 400, max: 30, min: 22, fill: d.ink, lineHeight: 1.3, name: `Paso ${i + 1} · detalle` }));
      });
      if (!slide.image) supports([[W - M - 200, M + 40]], 200);
      folio(d.ink);
      break;
    }
    case "quote": {
      background = d.accent;
      const ink = readable(d.accent);
      els.push({ id: id(), type: "text", role: "custom", name: "Comillas", text: "“", x: M - 10, y: M - 40, width: 300, height: 300, fontSize: 340, fontWeight: 400, fontFamily: "Instrument Serif", fill: d.accent2 });
      const title = text({ text: slide.title, x: M, y: H * 0.28, width: W - 2 * M, height: H * 0.42, family: heading, weight: headWeight, max: 104, min: 50, fill: ink, lineHeight: 1.08, name: "Frase" });
      els.push(title);
      if (slide.body) els.push(text({ text: slide.body, x: M, y: measured(title) + 40, width: W - 2 * M, height: 120, family: body, weight: 600, max: 34, min: 24, fill: ink, name: "Atribución" }));
      if (slide.image) els.push(slot(slideId, slide.image, W - M - 300, H - M - 340, 300, 300, d.accent2, pending, "Imagen de apoyo"));
      folio(ink);
      break;
    }
    case "cta": {
      kicker(d.accent);
      const title = text({ text: slide.title, x: M, y: M + 56, width: W - 2 * M, height: 260, family: heading, weight: headWeight, max: 110, min: 56, fill: d.ink, name: "Titular", highlight: slide.highlight, accent: d.accent });
      els.push(title);
      let y = measured(title) + 70;
      for (const [i, item] of slide.items.entries()) {
        els.push({ id: id(), type: "text", role: "custom", name: `Check ${i + 1}`, text: "✓", x: M, y, width: 60, height: 56, fontSize: 46, fontWeight: 800, fontFamily: body, fill: d.accent });
        const point = text({ text: item.text ? `${item.title}: ${item.text}` : item.title, x: M + 76, y: y + 2, width: W - 2 * M - 76, height: 120, family: body, weight: 600, max: 40, min: 26, fill: d.ink, lineHeight: 1.25, name: `Punto ${i + 1}` });
        els.push(point);
        y = measured(point) + 40;
      }
      if (slide.action) {
        const label = slide.action;
        ctx().font = `700 40px "${body}"`;
        const width = Math.min(W - 2 * M, ctx().measureText(label).width + 110);
        const top = Math.min(H - M - 130, Math.max(y + 30, H * 0.72));
        els.push({ id: id(), type: "rect", role: "custom", name: "Botón", x: M, y: top, width, height: 104, fill: d.accent, radius: 52 });
        els.push({ id: id(), type: "text", role: "custom", name: "Botón · texto", text: label, x: M, y: top + 30, width, height: 50, fontSize: 40, fontWeight: 700, fontFamily: body, fill: readable(d.accent), textAlign: "center" });
      }
      if (slide.image) els.push(slot(slideId, slide.image, W - M - 320, H - M - 380, 320, 320, d.accent2, pending, "Imagen de apoyo"));
      else supports([[W - M - 240, H - M - 300]], 240);
      folio(d.ink);
      break;
    }
  }
  if (["full-bleed", "split-top", "split-side", "cutout-hero"].includes(slide.layout)) supports(slide.layout === "split-side" ? [[W * 0.5 - 140, H - M - 300]] : slide.layout === "full-bleed" ? [[W - M - 240, M + 20]] : [[M, H * 0.42]], 240);
  return { version: 1, width: W, height: H, background, elements: els };
}
