/*
 * Primitivas de dibujo del carrusel: una lámina es una lista de capas del
 * lienzo (texto, rectángulos, SVG). Todo lo que se lee es texto real y
 * editable; los íconos y las líneas son SVG sueltos que se pueden mover.
 */
import type { SocialCanvasElement, SocialTextRun } from "@polyedro/contracts";
import { measureBlock, measureLine, type TextStyle } from "../editor/text-metrics";
import type { CardLook, CarouselStyle, Face } from "./carousel-styles";

export const W = 1080;
export const H = 1350;
/** Fabric envuelve con su propia medida: medimos un poco más estrecho para no llevarnos una línea de sorpresa. */
const WRAP = 0.96;

type Layer = Omit<SocialCanvasElement, "id">;

export function textStyle(face: Face, size: number): TextStyle {
  return { fontFamily: face.family, fontWeight: face.weight, fontSize: size, lineHeight: face.lineHeight ?? 1.15, charSpacing: face.spacing ?? 0 };
}

export const cased = (face: Face, value: string) => (face.upper ? value.toLocaleUpperCase("es") : value);

/** Rangos de una expresión dentro del texto, en el índice de Fabric (sin saltos de línea). */
function runsFor(text: string, phrase: string | undefined, style: SocialTextRun["style"]): SocialTextRun[] {
  if (!phrase?.trim()) return [];
  const flat = text.replace(/\n/g, " ");
  const index = flat.toLocaleLowerCase("es").indexOf(phrase.trim().toLocaleLowerCase("es"));
  if (index < 0) return [];
  const start = text.slice(0, index).replace(/\n/g, "").length;
  const end = start + text.slice(index, index + phrase.trim().length).replace(/\n/g, "").length;
  return [{ start, end, style }];
}

/** Reparte las palabras en `count` líneas con el ancho más parejo posible. */
function balance(words: string[], count: number, style: TextStyle): string[] {
  if (count <= 1) return [words.join(" ")];
  let best: { lines: string[]; worst: number } | null = null;
  const walk = (from: number, left: number, acc: string[]) => {
    if (left === 1) {
      const lines = [...acc, words.slice(from).join(" ")];
      const worst = Math.max(...lines.map(line => measureLine(line, style)));
      if (!best || worst < best.worst) best = { lines, worst };
      return;
    }
    for (let end = from + 1; end <= words.length - left + 1; end++) walk(end, left - 1, [...acc, words.slice(from, end).join(" ")]);
  };
  walk(0, count, []);
  return best!.lines;
}

export type FittedTitle = { text: string; size: number; lines: number };

/** El titular más grande que cabe en `maxLines` sin partir palabras, con las líneas equilibradas. */
export function fitTitle(value: string, width: number, face: Face, sizes: number[], maxLines: number): FittedTitle {
  const text = cased(face, value.trim());
  const words = text.split(/\s+/).filter(Boolean);
  for (const size of sizes) {
    const style = textStyle(face, size);
    if (words.some(word => measureLine(word, style) > width * WRAP)) continue;
    const count = measureBlock(text, width * WRAP, style).lines.length;
    if (count <= maxLines) {
      const lines = words.length <= 12 ? balance(words, count, style) : measureBlock(text, width * WRAP, style).lines;
      return { text: lines.join("\n"), size, lines: lines.length };
    }
  }
  const size = sizes[sizes.length - 1]!;
  const lines = measureBlock(text, width * WRAP, textStyle(face, size)).lines;
  return { text: lines.join("\n"), size, lines: lines.length };
}

export type TextOptions = {
  align?: "left" | "center" | "right";
  highlight?: string;
  highlightKind?: "marker" | "color";
  highlightColor?: string;
  rotation?: number;
  locked?: boolean;
  name?: string;
  /** Reparte las líneas con anchos parejos: sin palabra huérfana al final. */
  balance?: boolean;
};

export class Board {
  readonly elements: SocialCanvasElement[] = [];
  /** Una receta marca que algo no cabe en su hueco (una fila, un nodo): la lámina se recompone más apretada. */
  crowded = false;
  constructor(readonly style: CarouselStyle) {}

  get left() { return this.style.margin; }
  get right() { return W - this.style.margin; }
  get width() { return W - this.style.margin * 2; }
  /** Donde termina el contenido: debajo va el pie (deslizar, folio, marca). */
  get bottom() { return H - this.style.margin - 70; }

  push(layer: Layer): SocialCanvasElement {
    const element = { id: crypto.randomUUID(), ...layer } as SocialCanvasElement;
    this.elements.push(element);
    return element;
  }

  rect(role: string, x: number, y: number, width: number, height: number, look: Partial<CardLook> & { fill: string }, extra: Partial<Layer> = {}) {
    return this.push({
      type: "rect", role, x, y, width, height, fill: look.fill, radius: Math.min(look.radius ?? 0, Math.min(width, height) / 2),
      ...(look.stroke && look.strokeWidth ? { stroke: look.stroke, strokeWidth: look.strokeWidth } : {}),
      ...(look.shadow ? { shadow: look.shadow } : {}),
      ...extra,
    });
  }

  svg(role: string, svg: string, x: number, y: number, width: number, height: number, extra: Partial<Layer> = {}) {
    return this.push({ type: "svg", role, svg, x, y, width, height, locked: false, ...extra });
  }

  /** Mide sin dibujar. */
  measure(value: string, width: number, face: Face, size: number) {
    return measureBlock(cased(face, value), width * WRAP, textStyle(face, size));
  }

  /** Dibuja un bloque de texto y devuelve su alto. */
  text(role: string, value: string, x: number, y: number, width: number, face: Face, size: number, fill: string, options: TextOptions = {}): number {
    let text = cased(face, value);
    if (!text.trim()) return 0;
    const style = textStyle(face, size);
    if (options.balance && !text.includes("\n")) {
      const count = measureBlock(text, width * WRAP, style).lines.length;
      const words = text.split(/\s+/).filter(Boolean);
      if (count > 1 && count <= 4 && words.length <= 24) text = balance(words, count, style).join("\n");
    }
    const height = measureBlock(text, width * WRAP, style).height;
    const kind = options.highlightKind ?? "color";
    const runs = runsFor(text, options.highlight, kind === "marker" ? { textBackgroundColor: options.highlightColor ?? "#FFE81A" } : { fill: options.highlightColor ?? fill });
    this.push({
      type: "text", role, text, x, y, width, height, fontSize: size, fontFamily: face.family, fontWeight: face.weight, fill,
      lineHeight: style.lineHeight, charSpacing: face.spacing ?? 0, textAlign: options.align ?? "left",
      ...(face.italic ? { fontStyle: "italic" as const } : {}),
      ...(runs.length ? { textStyles: runs } : {}),
      ...(options.rotation ? { rotation: options.rotation } : {}),
      ...(options.name ? { name: options.name } : {}),
    });
    return height;
  }

  /**
   * Sticker: una caja de color inclinada con texto encima. El texto gira con
   * la caja alrededor de la misma esquina, así que siguen alineados.
   */
  sticker(role: string, value: string, x: number, y: number, size: number, options: { fill?: string; rotation?: number; maxWidth?: number; anchor?: "left" | "center" | "right" } = {}) {
    const s = this.style.sticker;
    const face = s.face;
    const text = cased(face, value);
    const padX = s.kind === "text" ? 0 : Math.round(size * 0.55);
    const padY = s.kind === "text" ? 0 : Math.round(size * 0.32);
    const maxWidth = options.maxWidth ?? this.width;
    // Un sticker se lee de un vistazo: en una línea si cabe con hasta un 25 % menos de letra.
    for (const factor of [1, 0.92, 0.84, 0.76]) {
      const probe = Math.round(size * factor);
      if (measureLine(text, textStyle(face, probe)) <= (maxWidth - padX * 2) * WRAP) { size = probe; break; }
    }
    const measured = measureBlock(text, maxWidth - padX * 2, textStyle(face, size));
    const width = Math.ceil(measured.width / WRAP) + padX * 2 + 4;
    const height = measured.height + padY * 2 - Math.round(size * 0.12);
    const startX = options.anchor === "center" ? x - width / 2 : options.anchor === "right" ? x - width : x;
    const angle = options.rotation ?? 0;
    const rad = (angle * Math.PI) / 180;
    if (s.kind !== "text") {
      this.rect(role + ":box", startX, y, width, height, {
        fill: options.fill ?? s.fills[0]!, radius: s.kind === "pill" ? height / 2 : s.radius,
        ...(s.stroke ? { stroke: s.stroke, strokeWidth: s.strokeWidth } : {}),
        ...(s.shadow ? { shadow: s.shadow } : {}),
      }, { rotation: angle, locked: false, name: "Sticker" });
    }
    const tx = startX + padX * Math.cos(rad) - padY * Math.sin(rad);
    const ty = y + padX * Math.sin(rad) + padY * Math.cos(rad);
    this.text(role, value, tx, ty, width - padX * 2 + 2, face, size, s.ink, { rotation: angle, align: s.kind === "text" ? (options.anchor ?? "left") : "center", balance: true });
    return { width, height, x: startX };
  }

  /** Línea de unión: recta con puntos en los extremos o con punta de flecha. */
  connector(role: string, x1: number, y1: number, x2: number, y2: number, options: { curve?: boolean; color?: string; width?: number; arrow?: boolean; dots?: boolean } = {}) {
    const line = this.style.line;
    const color = options.color ?? line.color;
    const strokeWidth = options.width ?? line.width;
    const dots = options.dots ?? line.dots;
    const arrow = options.arrow ?? line.arrow;
    const pad = 24;
    const minX = Math.min(x1, x2) - pad, minY = Math.min(y1, y2) - pad;
    const w = Math.abs(x2 - x1) + pad * 2, h = Math.abs(y2 - y1) + pad * 2;
    const ax = x1 - minX, ay = y1 - minY, bx = x2 - minX, by = y2 - minY;
    const path = options.curve ? `M ${ax} ${ay} C ${(ax + bx) / 2} ${ay}, ${(ax + bx) / 2} ${by}, ${bx} ${by}` : `M ${ax} ${ay} L ${bx} ${by}`;
    const dash = line.dash ? ` stroke-dasharray="${line.dash.join(" ")}"` : "";
    const r = strokeWidth * 1.7;
    const end = (() => {
      if (dots) return `<circle cx="${ax}" cy="${ay}" r="${r}" fill="${color}"/><circle cx="${bx}" cy="${by}" r="${r}" fill="${color}"/>`;
      if (!arrow) return "";
      const angle = options.curve ? 0 : Math.atan2(by - ay, bx - ax);
      const size = strokeWidth * 3.2;
      const p1 = [bx - size * Math.cos(angle - 0.5), by - size * Math.sin(angle - 0.5)];
      const p2 = [bx - size * Math.cos(angle + 0.5), by - size * Math.sin(angle + 0.5)];
      return `<path d="M ${p1[0]} ${p1[1]} L ${bx} ${by} L ${p2[0]} ${p2[1]}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`;
    })();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${path}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round"${dash}/>${end}</svg>`;
    return this.svg(role, svg, minX, minY, w, h, { locked: true, name: "Conector" });
  }

  card(role: string, x: number, y: number, width: number, height: number, index = 0) {
    const looks = this.style.cards;
    const look = looks[index % looks.length]!;
    if (look.fill === "transparent" && !look.stroke) return;
    return this.rect(role, x, y, width, height, look, { locked: true, name: "Tarjeta" });
  }
}

