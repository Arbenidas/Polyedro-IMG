/*
 * Portadas editoriales con imagen, por capas:
 *   0. fondo generado (foto o estudio), bloqueado pero reemplazable;
 *   1. objeto recortado, movible, por delante del titular para dar profundidad;
 *   2. sombras de lectura sobre la foto;
 *   3. texto editable.
 */
import type { SocialCanvasScene } from "@polyedro/contracts";
import type { CarouselSlide } from "./carousel.model";
import { Board, H, W, fitTitle } from "./carousel-board";
import { CAROUSEL_STYLES, type CarouselStyle, type Face } from "./carousel-styles";

export type CoverArt = { kind: "photo"; plate: string } | { kind: "object"; plate: string; cutout: string };
type Hero = Extract<CarouselSlide, { recipe: "hero" }>;

const INTER = (weight: number, extra: Partial<Face> = {}): Face => ({ family: "Inter", weight, lineHeight: 1.08, ...extra });
const ANTON: Face = { family: "Anton", weight: 400, spacing: -10, lineHeight: 0.96, upper: true };

/** Una referencia de imagen puede ser un data URL, un recurso local o una ruta de almacenamiento. */
function imageRef(ref: string) {
  if (ref.startsWith("data:")) return { dataUrl: ref };
  if (ref.startsWith("local:")) return { localAssetId: ref.slice("local:".length) };
  return { assetPath: ref };
}

function image(board: Board, role: string, ref: string, x: number, y: number, width: number, height: number, extra: { locked?: boolean; fit?: "cover" | "contain"; name?: string; shadow?: { color: string; blur: number; offsetX: number; offsetY: number } } = {}) {
  board.push({ type: "image", role, ...imageRef(ref), x, y, width, height, imageFit: extra.fit ?? "cover", locked: extra.locked ?? false, name: extra.name, ...(extra.shadow ? { shadow: extra.shadow } : {}) });
}

/** Parte el título en la expresión que va enorme y lo que la acompaña arriba y abajo. */
export function splitTitle(title: string, highlight?: string): { lead: string; big: string; tail: string } {
  const clean = title.trim();
  const phrase = highlight?.trim();
  if (phrase) {
    const index = clean.toLocaleLowerCase("es").indexOf(phrase.toLocaleLowerCase("es"));
    if (index >= 0) return { lead: clean.slice(0, index).trim(), big: clean.slice(index, index + phrase.length), tail: clean.slice(index + phrase.length).trim() };
  }
  const words = clean.split(/\s+/);
  if (words.length <= 2) return { lead: "", big: clean, tail: "" };
  return { lead: words.slice(0, -1).join(" "), big: words[words.length - 1]!, tail: "" };
}

function shade(board: Board, role: string, from: number, to: number, top: boolean) {
  const stops = top
    ? `<stop offset="0" stop-color="#000" stop-opacity="${from}"/><stop offset="0.38" stop-color="#000" stop-opacity="0"/>`
    : `<stop offset="0.58" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${to}"/>`;
  board.svg(role, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient></defs><rect width="${W}" height="${H}" fill="url(#s)"/></svg>`, 0, 0, W, H, { locked: true, name: "Sombra de lectura" });
}

export function imageCover(slide: Hero, art: CoverArt, style: CarouselStyle, brand: string): SocialCanvasScene {
  return art.kind === "photo" ? photoCover(slide, art.plate, style, brand) : objectCover(slide, art.plate, art.cutout, style, brand);
}

/** Portada «foto editorial»: la escena deja el cielo libre para un titular blanco enorme. */
function photoCover(slide: Hero, plate: string, style: CarouselStyle, brand: string): SocialCanvasScene {
  const board = new Board(style);
  image(board, "plate", plate, 0, 0, W, H, { locked: true, name: "Imagen de fondo" });
  shade(board, "plate:shade-top", 0.32, 0, true);
  shade(board, "plate:shade-bottom", 0, 0.62, false);
  const white = "#FFFFFF";
  const soft = { color: "rgba(0,20,50,0.38)", blur: 36, offsetX: 0, offsetY: 6 };
  const meta = INTER(700, { spacing: 120, upper: true });
  board.text("meta:kicker", slide.kicker ?? "", 72, 70, 340, meta, 22, white);
  if (brand) board.text("meta:brand", brand, W / 2 - 200, 70, 400, meta, 22, white, { align: "center" });
  board.text("meta:swipe", "Desliza →", W - 412, 70, 340, meta, 22, white, { align: "right" });

  const { lead, big, tail } = splitTitle(slide.title, slide.highlight);
  const leadFace = INTER(700, { spacing: -30, lineHeight: 1 });
  const bigFace = INTER(800, { spacing: -55, lineHeight: 0.95 });
  let y = 180;
  if (lead) {
    const fitted = fitTitle(lead, W - 140, leadFace, [112, 100, 90, 80, 70], 2);
    y += board.text("title:lead", fitted.text, 0, y, W, leadFace, fitted.size, white, { align: "center" }) + 4;
  }
  const hero = fitTitle(big, W - 100, bigFace, [340, 310, 280, 250, 220, 190, 160, 130, 110], lead || tail ? 2 : 3);
  y += board.text("hero", hero.text, 0, y, W, bigFace, hero.size, "#F2F7FF", { align: "center" });
  if (tail) {
    const fitted = fitTitle(tail, W - 140, leadFace, [96, 86, 76, 68, 60], 2);
    y += 6 + board.text("title:tail", fitted.text, 0, y + 6, W, leadFace, fitted.size, white, { align: "center" });
  }
  for (const element of board.elements) if (element.role?.startsWith("title") || element.role === "hero") element.shadow = soft;
  if (slide.sticker) board.text("sticker", slide.sticker, 80, y + 22, W - 160, INTER(800, { spacing: 60, upper: true }), 28, white, { align: "center" });
  if (slide.subtitle) {
    const face = INTER(500, { spacing: -10, lineHeight: 1.3 });
    const height = board.measure(slide.subtitle, W - 240, face, 32).height;
    board.text("subtitle", slide.subtitle, 120, H - 110 - height, W - 240, face, 32, white, { align: "center", balance: true });
  }
  return { version: 1, width: W, height: H, background: "#1E3A5F", elements: board.elements, direction: style.id as never };
}

/** Color del titular sobre el estudio claro, según el estilo del carrusel. */
const OBJECT_ACCENT: Record<string, string> = { "grid-stickers": "#FF2E93", "bento-dark": "#4F46E5", "neo-brutal": "#E8432E", "swiss-orange": "#FF4F00" };

/** Portada «objeto en primer plano»: el objeto recortado pasa por delante del titular. */
function objectCover(slide: Hero, plate: string, cutout: string, style: CarouselStyle, brand: string): SocialCanvasScene {
  const board = new Board(style);
  image(board, "plate", plate, 0, 0, W, H, { locked: true, name: "Imagen de fondo" });
  const ink = "#14112B";
  const accent = OBJECT_ACCENT[style.id] ?? "#FF4F00";
  board.text("meta:handle", brand || (slide.kicker ?? ""), 0, 84, W, INTER(600, { spacing: -10 }), 30, ink, { align: "center" });

  const { lead, big, tail } = splitTitle(slide.title, slide.highlight);
  const left = 92;
  const column = 520; // columna izquierda: lo que se lee entero (resto del título, sticker, subtítulo)
  let y = 250;
  const leadFace = INTER(800, { spacing: -35, lineHeight: 1 });
  if (lead) {
    const fitted = fitTitle(lead, W - left * 2, leadFace, [96, 86, 76, 68, 60], 2);
    y += board.text("title:lead", fitted.text, left, y, W - left * 2, leadFace, fitted.size, ink);
  }
  // El titular más grande que termina antes del 64 % de la lámina: debajo van el resto del título, el sticker y el subtítulo.
  const heroSizes = [360, 320, 280, 240, 200, 170, 140, 120];
  const maxLines = lead || tail ? 2 : 3;
  const hero = heroSizes.map(size => fitTitle(big, W - left * 2, ANTON, [size], maxLines))
    .find(fitted => fitted.lines <= maxLines && y + board.measure(fitted.text, W - left * 2, ANTON, fitted.size).height <= H * 0.64)
    ?? fitTitle(big, W - left * 2, ANTON, heroSizes, maxLines);
  y += board.text("hero", hero.text, left, y, W - left * 2, ANTON, hero.size, accent);
  const bigBottom = y;
  const cutTop = Math.max(bigBottom - Math.min(260, hero.size * 0.9), 380);
  const size = Math.min(600, H - 70 - cutTop);
  // El objeto puede asomar por el borde derecho, como en una foto recortada; así deja aire a la columna de texto.
  const cutX = W - size + 40;
  const textWidth = Math.min(column - 40, cutX - left - 24);
  let textY = bigBottom + 24;
  if (tail) {
    const fitted = fitTitle(tail, textWidth + 40, leadFace, [72, 64, 56, 50, 44], 2);
    textY += board.text("title:tail", fitted.text, left, textY, textWidth + 40, leadFace, fitted.size, ink) + 36;
  }
  // Capa 1: el objeto, en la mitad derecha y por encima del titular grande.
  image(board, "cutout", cutout, cutX, cutTop, size, size, { fit: "contain", name: "Objeto recortado", shadow: { color: "rgba(40,20,0,0.28)", blur: 40, offsetX: 0, offsetY: 24 } });

  if (slide.sticker) {
    // Sticker oscuro con letra blanca, armado con el kit de la cuadrícula (caja inclinada + texto).
    const stickers = new Board(CAROUSEL_STYLES["grid-stickers"]);
    const box = stickers.sticker("sticker", slide.sticker, left, textY, 44, { fill: ink, rotation: -4, maxWidth: textWidth + 40 });
    for (const element of stickers.elements) { if (element.type === "text") element.fill = "#FFFFFF"; board.elements.push(element); }
    textY += box.height + 48;
  }
  if (slide.subtitle) {
    const face = INTER(500, { spacing: -15, lineHeight: 1.22 });
    const room = H - 90 - textY;
    const fontSize = [34, 30, 27, 24].find(sizeOption => board.measure(slide.subtitle!, textWidth, face, sizeOption).height <= room);
    // Sin sitio para leerlo bien, el subtítulo se queda en la leyenda.
    if (fontSize) board.text("subtitle", slide.subtitle, left, textY, textWidth, face, fontSize, ink, { balance: true });
  }
  board.text("swipe", "Desliza →", W - 492, H - 110, 400, INTER(700, { spacing: -10 }), 30, ink, { align: "right" });
  return { version: 1, width: W, height: H, background: "#F2EFE8", elements: board.elements, direction: style.id as never };
}
