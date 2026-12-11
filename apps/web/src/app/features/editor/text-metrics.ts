// Medir el texto en vez de estimarlo.
//
// La composición calculaba el tamaño de un bloque con dos fórmulas: `fit()`
// derivaba el cuerpo de un área partida por el número de caracteres, y
// `estimateSceneTextHeight` contaba caracteres por línea multiplicando por un
// 0.52 fijo. Ninguna de las dos conoce la fuente, así que ninguna sabe dónde
// envuelve una línea. De ahí salían las dos mitades del mismo fallo: la lámina
// con medio lienzo vacío y el párrafo que desborda su caja y `repairScene`
// encoge hasta los 13 px.
//
// El navegador ya sabe medir. Aquí el canvas 2D se usa SOLO para medir —el
// dibujo sigue siendo de Fabric—, igual que `diagram-layout-engine` usa
// Graphviz solo para calcular. En node (los tests, los scripts de `scripts/`)
// no hay canvas: queda una tabla de anchos por clase de glifo. Es una
// aproximación, pero determinista y mucho más fina que una constante única.

export type TextStyle = {
  fontFamily?: string;
  fontSize: number;
  fontWeight?: string | number;
  lineHeight?: number;
  /** Fabric lo expresa en milésimas de em, y puede ser negativo. */
  charSpacing?: number;
};

/** Ancho de UNA línea ya resuelta, sin envolver. */
export type GlyphMeasurer = (text: string, style: TextStyle) => number;

/** Fabric apila cada línea con su propio factor por encima de `lineHeight`.
 *  Sin él la altura sale corta y el audit deja pasar el desbordamiento de una
 *  línea, que es justo el que nadie ve hasta que exporta. */
export const LINE_BOX = 1.16;

const DEFAULT_LINE_HEIGHT = 1.1;

/** Glifos que no miden lo que mide una letra media. La tabla no busca ser
 *  exacta: busca que "Illimit" y "mammuth" dejen de valer lo mismo. */
const NARROW = new Set([..."iíïjlItf.,;:'’\"!¡|()[]{}·`´^"]);
const WIDE = new Set([..."mwMW@%—–…"]);

const RATIO = { narrow: 0.30, wide: 0.90, upper: 0.63, digit: 0.58, space: 0.27, other: 0.53 };

const isMono = (family?: string) => /mono|courier|consol/i.test(family ?? "");
const isBoldish = (weight?: string | number) =>
  weight === "bold" || Number.parseInt(String(weight ?? 400), 10) >= 600;

/** El espaciado entre caracteres va ENTRE glifos, así que suma n-1 veces.
 *  Contarlo n veces inflaba cada titular con `charSpacing` negativo. */
function spacingWidth(text: string, style: TextStyle): number {
  const spacing = style.charSpacing ?? 0;
  if (!spacing) return 0;
  const gaps = Math.max(0, [...text].length - 1);
  return (spacing / 1000) * style.fontSize * gaps;
}

function fontToken(style: TextStyle): string {
  const weight = isBoldish(style.fontWeight) ? String(style.fontWeight ?? 700) : "400";
  const family = style.fontFamily ?? "Space Grotesk";
  return `${weight} ${style.fontSize}px "${family}", sans-serif`;
}

/** La tabla. Se usa fuera del navegador y como red si el canvas no responde. */
export function tableMeasurer(text: string, style: TextStyle): number {
  const mono = isMono(style.fontFamily);
  let units = 0;
  for (const glyph of text) {
    if (mono) { units += 0.5; continue; }
    if (glyph === " ") units += RATIO.space;
    else if (NARROW.has(glyph)) units += RATIO.narrow;
    else if (WIDE.has(glyph)) units += RATIO.wide;
    else if (glyph >= "0" && glyph <= "9") units += RATIO.digit;
    else if (glyph !== glyph.toLowerCase() && glyph === glyph.toUpperCase()) units += RATIO.upper;
    else units += RATIO.other;
  }
  const bold = !mono && isBoldish(style.fontWeight) ? 1.04 : 1;
  return units * style.fontSize * bold + spacingWidth(text, style);
}

let canvasCache: GlyphMeasurer | null | undefined;

function canvasMeasurer(): GlyphMeasurer | null {
  if (canvasCache !== undefined) return canvasCache;
  canvasCache = null;
  if (typeof document === "undefined" || typeof document?.createElement !== "function") return canvasCache;
  let context: CanvasRenderingContext2D | null = null;
  try { context = document.createElement("canvas").getContext("2d"); } catch { return canvasCache; }
  if (!context) return canvasCache;
  canvasCache = (text, style) => {
    context.font = fontToken(style);
    return context.measureText(text).width + spacingWidth(text, style);
  };
  return canvasCache;
}

let override: GlyphMeasurer | undefined;

/** Fija el medidor. Sin argumento vuelve al canvas —o a la tabla si no hay—.
 *
 *  Las fuentes de marca se cargan con `@fontsource`, así que hasta que
 *  `document.fonts.ready` resuelve el canvas mide con la fuente de respaldo y
 *  devuelve anchos de otra tipografía. Quien componga antes de esa promesa
 *  medirá de más o de menos: `primeTextMetrics()` existe para eso. */
export function setTextMeasurer(measurer?: GlyphMeasurer): void {
  override = measurer;
  canvasCache = undefined;
}

/** Espera a que las fuentes estén cargadas y descarta la caché del canvas.
 *  Llamar una vez al arrancar el editor; sin esto la primera composición mide
 *  con la fuente del sistema. */
export async function primeTextMetrics(): Promise<void> {
  canvasCache = undefined;
  const fonts = (globalThis as { document?: { fonts?: { ready?: Promise<unknown> } } }).document?.fonts;
  if (fonts?.ready) await fonts.ready;
}

export function measureLine(text: string, style: TextStyle): number {
  if (!text) return 0;
  return (override ?? canvasMeasurer() ?? tableMeasurer)(text, style);
}

/** Una palabra más ancha que su caja se parte. Si no, la línea desborda en
 *  silencio y ninguna medida posterior lo ve: la caja «cabe» porque el
 *  recuento de líneas nunca creció. */
function splitOverlongWord(word: string, limit: number, style: TextStyle): string[] {
  if (measureLine(word, style) <= limit) return [word];
  const parts: string[] = [];
  let current = "";
  for (const glyph of word) {
    const candidate = current + glyph;
    if (current && measureLine(candidate, style) > limit) {
      parts.push(current);
      current = glyph;
    } else {
      current = candidate;
    }
  }
  if (current) parts.push(current);
  return parts;
}

/** Las líneas tal y como van a caer dentro de `maxWidth`. Los saltos
 *  explícitos del copy se respetan; el resto se envuelve por palabra, que es
 *  lo que hace el `Textbox` de Fabric. */
export function wrapLines(content: string, maxWidth: number, style: TextStyle): string[] {
  const limit = Math.max(1, maxWidth);
  const lines: string[] = [];
  for (const paragraph of (content ?? "").split("\n")) {
    if (!paragraph.trim()) { lines.push(""); continue; }
    const words = paragraph.trim().split(/\s+/)
      .flatMap((word) => splitOverlongWord(word, limit, style));
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (!line || measureLine(candidate, style) <= limit) { line = candidate; continue; }
      lines.push(line);
      line = word;
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [""];
}

export type TextBlock = { lines: string[]; width: number; height: number };

/** Lo que ocupa de verdad un bloque dentro de su ancho. */
export function measureBlock(content: string, maxWidth: number, style: TextStyle): TextBlock {
  const lines = wrapLines(content, maxWidth, style);
  const width = lines.reduce((widest, line) => Math.max(widest, measureLine(line, style)), 0);
  const lineHeight = Math.max(0.8, style.lineHeight ?? DEFAULT_LINE_HEIGHT);
  return {
    lines,
    width: Math.ceil(width),
    height: Math.ceil(lines.length * style.fontSize * lineHeight * LINE_BOX),
  };
}

/** El cuerpo más grande que cabe de verdad en la caja.
 *
 *  Sustituye a la fórmula de área: aquella devolvía un tamaño plausible y era
 *  el `repair` quien descubría después que no cabía. Aquí la búsqueda binaria
 *  pregunta por la altura real del texto envuelto, así que el tamaño que sale
 *  ya cabe. Si no cabe ni con el mínimo devuelve el mínimo, y entonces el
 *  problema es de composición —hay demasiado copy para esa caja— y le toca
 *  denunciarlo al audit, no achicar la letra hasta lo ilegible. */
export function fitFontSize(
  content: string,
  boxWidth: number,
  boxHeight: number,
  min: number,
  max: number,
  style: Omit<TextStyle, "fontSize"> = {},
): number {
  const width = Math.max(1, boxWidth);
  const height = Math.max(1, boxHeight);
  const low0 = Math.max(1, Math.round(min));
  const high0 = Math.max(low0, Math.round(max));
  const fits = (size: number) => measureBlock(content, width, { ...style, fontSize: size }).height <= height;

  if (!content?.trim()) return high0;
  if (fits(high0)) return high0;
  if (!fits(low0)) return low0;

  let low = low0;
  let high = high0;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (fits(mid)) low = mid;
    else high = mid;
  }
  return low;
}
