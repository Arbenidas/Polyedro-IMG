/*
 * Recetas del carrusel v2: cada lámina del documento se convierte en una
 * escena del lienzo con el estilo elegido. Las recetas solo deciden la
 * composición; colores, caras, tamaños y superficies salen del estilo.
 */
import type { SocialCanvasScene } from "@polyedro/contracts";
import { iconSvg, type CarouselIconId, type IconPaint } from "./carousel-icons";
import type { CarouselArt, CarouselDoc, CarouselSlide, DiagramNode, Pictogram, VersusSide } from "./carousel.model";
import { imageCover, type CoverArt } from "./carousel-cover";
import { CAROUSEL_STYLES, type CarouselStyle } from "./carousel-styles";
import { Board, H, W, fitTitle } from "./carousel-board";

/** Densidad de la composición en curso: >1 agranda el contenido para llenar la lámina, <1 lo aprieta para que quepa. */
let K = 1;
const GAP = { get s() { return 20 * K; }, get m() { return 36 * K; }, get l() { return 56 * K; }, get xl() { return 80 * K; } };
const DENSITIES = [1.5, 1.4, 1.3, 1.2, 1.1, 1, 0.93, 0.86, 0.8, 0.74];
const FOOTER_ROLES = /^(background|folio|brand|swipe)/;

export function composeCarousel(doc: CarouselDoc, styleId = doc.style): SocialCanvasScene[] {
  const style = CAROUSEL_STYLES[styleId] ?? CAROUSEL_STYLES["grid-stickers"];
  const art = coverArt(doc.art);
  return doc.slides.map((slide, index) => index === 0 && slide.recipe === "hero" && art
    ? imageCover(slide, art, style, doc.brand ?? "")
    : composeSlide(slide, index, doc.slides.length, style, doc.brand ?? ""));
}

/** La portada lleva imagen solo cuando ya se generó: mientras tanto se dibuja la vectorial. */
function coverArt(art?: CarouselArt): CoverArt | null {
  if (!art || art.kind === "none" || !art.plate) return null;
  if (art.kind === "object") return art.cutout ? { kind: "object", plate: art.plate, cutout: art.cutout } : null;
  return { kind: "photo", plate: art.plate };
}

/**
 * Compone la lámina con la densidad más alta que cabe: el contenido crece
 * hasta llenar el lienzo y, si no cabe, se aprieta antes de desbordar.
 */
export function composeSlide(slide: CarouselSlide, index: number, total: number, style: CarouselStyle, brand = ""): SocialCanvasScene {
  let last: SocialCanvasScene | undefined;
  for (const density of DENSITIES) {
    K = density;
    const { scene, overflow } = composeAt(slide, index, total, scaled(style, density), brand);
    last = scene;
    if (!overflow) break;
  }
  K = 1;
  return last!;
}

function scaled(style: CarouselStyle, k: number): CarouselStyle {
  const shrink = (sizes: number[]) => (k >= 1 ? sizes : sizes.map(size => Math.round(size * k)));
  const s = style.scale;
  return {
    ...style,
    scale: {
      ...s,
      // El titular de portada es lo último que se encoge: antes se aprieta todo lo demás.
      hero: k >= 0.8 ? s.hero : shrink(s.hero), title: shrink(s.title),
      subtitle: Math.round(s.subtitle * Math.min(k, 1.1)),
      heading: Math.round(s.heading * k), body: Math.round(s.body * k), caption: Math.round(s.caption * k),
      // Las etiquetas ya son lo más pequeño de la lámina: crecen, pero nunca se encogen (contraste y lectura).
      label: Math.round(s.label * Math.min(Math.max(k, 1), 1.2)),
    },
  };
}

function composeAt(slide: CarouselSlide, index: number, total: number, style: CarouselStyle, brand: string) {
  const board = new Board(style);
  background(board);
  switch (slide.recipe) {
    case "hero": hero(board, slide); break;
    case "versus": versusSlide(board, slide); break;
    case "chain": chain(board, slide); break;
    case "hub": hub(board, slide); break;
    case "steps": steps(board, slide); break;
    case "stat": stat(board, slide); break;
    case "myth": myth(board, slide); break;
    case "cta": cta(board, slide); break;
    case "note": note(board, slide); break;
  }
  const contentBottom = Math.max(0, ...board.elements.filter(e => !FOOTER_ROLES.test(e.role ?? "")).map(e => e.y + e.height));
  const overflow = board.crowded || contentBottom > board.bottom + 6;
  footer(board, slide, index, total, brand);
  return { scene: { version: 1 as const, width: W, height: H, background: style.canvas.background, elements: board.elements, direction: style.id as never }, overflow };
}

// ---------------------------------------------------------------------------
// Fondo y pie
// ---------------------------------------------------------------------------

function background(board: Board) {
  const { canvas } = board.style;
  if (canvas.frame) {
    board.rect("background", 0, 0, W, H, { fill: canvas.frame.color }, { locked: true, name: "Fondo" });
    board.rect("background:inner", canvas.frame.width, canvas.frame.width, W - canvas.frame.width * 2, H - canvas.frame.width * 2, { fill: canvas.background }, { locked: true, name: "Fondo" });
  } else {
    board.rect("background", 0, 0, W, H, { fill: canvas.background }, { locked: true, name: "Fondo" });
  }
  if (canvas.texture === "graph" || canvas.texture === "dots") {
    const cell = 54;
    const pattern = canvas.texture === "graph"
      ? `<path d="M ${cell} 0 L 0 0 0 ${cell}" fill="none" stroke="${canvas.textureColor}" stroke-width="2"/>`
      : `<circle cx="${cell / 2}" cy="${cell / 2}" r="2.4" fill="${canvas.textureColor}"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><pattern id="p" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse" x="${(W % cell) / 2}" y="${(H % cell) / 2}">${pattern}</pattern></defs><rect width="${W}" height="${H}" fill="url(#p)"/></svg>`;
    board.svg("background:texture", svg, 0, 0, W, H, { locked: true, name: "Textura" });
  }
  if (canvas.texture === "glow" && canvas.glows?.length) {
    const defs = canvas.glows.map((g, i) => `<radialGradient id="g${i}" cx="${g.cx * W}" cy="${g.cy * H}" r="${g.r * W}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${g.color}" stop-opacity="${g.opacity}"/><stop offset="1" stop-color="${g.color}" stop-opacity="0"/></radialGradient>`).join("");
    const rects = canvas.glows.map((_, i) => `<rect width="${W}" height="${H}" fill="url(#g${i})"/>`).join("");
    board.svg("background:glow", `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${rects}</svg>`, 0, 0, W, H, { locked: true, name: "Resplandor" });
  }
}

function footer(board: Board, slide: CarouselSlide, index: number, total: number, brand: string) {
  const s = board.style;
  const y = H - s.margin - 26;
  if (slide.recipe === "hero") {
    const label = slide.swipe ?? s.swipe.label;
    if (s.swipe.kind === "pill") {
      board.sticker("swipe", label, W / 2, y - 64, 40, { anchor: "center", fill: s.swipe.fill });
      // El sticker usa la tinta del estilo; la píldora de deslizar va en negativo.
      const text = board.elements[board.elements.length - 1]!;
      const box = board.elements[board.elements.length - 2]!;
      text.fill = s.swipe.ink;
      box.fill = s.swipe.fill;
      box.shadow = s.swipe.shadow;
      box.radius = box.height / 2;
      box.stroke = undefined; box.strokeWidth = undefined;
      return;
    }
    board.text("swipe", label, board.left, y - 4, board.width, s.swipe.face, s.id === "swiss-orange" ? 40 : 34, s.ink, { align: "right" });
    return;
  }
  if (s.folio) {
    board.text("folio", `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`, board.left, y, 300, s.fonts.label, s.scale.label, s.muted);
    if (brand) board.text("brand", brand, board.right - 420, y, 420, s.fonts.label, s.scale.label, s.muted, { align: "right" });
    return;
  }
  // Sin folio: la marca a la izquierda y la flecha de seguir a la derecha.
  if (brand) board.text("brand", brand, board.left, y, 420, s.fonts.label, s.scale.label, s.muted, { align: s.align === "center" && index === total - 1 ? "left" : "left" });
  if (index < total - 1) board.text("swipe", "→", board.right - 80, y - 12, 80, s.swipe.face, 40, s.ink, { align: "right" });
}

// ---------------------------------------------------------------------------
// Piezas comunes
// ---------------------------------------------------------------------------

function kicker(board: Board, value: string | undefined, y: number, align = board.style.align): number {
  if (!value?.trim()) return y;
  const s = board.style;
  const h = board.text("kicker", value, board.left, y, board.width, s.fonts.label, s.scale.label + 2, s.accent === "#FFE500" ? s.ink : s.accent, { align });
  return y + h + GAP.m;
}

/** Título de lámina con su resaltado. Devuelve la y siguiente. */
function title(board: Board, value: string, y: number, options: { sizes?: number[]; maxLines?: number; highlight?: string; role?: string; width?: number; x?: number } = {}): number {
  const s = board.style;
  const face = options.role === "hero" ? s.fonts.display : (s.id === "neo-brutal" || s.id === "swiss-orange" ? s.fonts.display : s.fonts.heading);
  const width = options.width ?? board.width;
  const x = options.x ?? board.left;
  const box = s.titleBox;
  const inner = box ? width - box.pad * 2 : width;
  const fitted = fitTitle(value, inner, face, options.sizes ?? s.scale.title, options.maxLines ?? 3);
  const measured = board.measure(fitted.text, inner, face, fitted.size);
  const highlight = { highlight: options.highlight, highlightKind: s.highlight.kind, highlightColor: s.highlight.color };
  if (box) {
    const boxWidth = Math.min(width, Math.ceil(measured.width / 0.96) + box.pad * 2 + 8);
    const boxX = s.align === "center" ? x + (width - boxWidth) / 2 : x;
    const boxHeight = measured.height + box.pad * 2 - fitted.size * 0.1;
    board.rect("title:box", boxX, y, boxWidth, boxHeight, box, { locked: false, name: "Caja del título" });
    board.text(options.role ?? "title", fitted.text, boxX + box.pad, y + box.pad + fitted.size * 0.02, boxWidth - box.pad * 2, face, fitted.size, s.ink, { align: s.align, ...highlight, highlightKind: "color", highlightColor: s.ink });
    return y + boxHeight;
  }
  board.text(options.role ?? "title", fitted.text, x, y, width, face, fitted.size, s.ink, { align: s.align, ...highlight });
  return y + measured.height;
}

function paint(board: Board, side = 0): IconPaint {
  const icon = board.style.icon;
  return side === 1 && icon.alt ? icon.alt : icon;
}

function icon(board: Board, role: string, id: string, x: number, y: number, size: number, side = 0) {
  return board.svg(role, iconSvg(id, paint(board, side), size), x, y, size, size, { name: `Ícono ${id}` });
}

/** Ícono dentro de una pastilla (nodo de diagrama). */
function iconTile(board: Board, role: string, id: string, x: number, y: number, size: number, side = 0) {
  const s = board.style;
  if (s.id === "grid-stickers") board.rect(role + ":tile", x, y, size, size, { fill: "#FFFFFF", stroke: s.ink, strokeWidth: 4, radius: size * 0.24 }, { locked: false, name: "Nodo" });
  else if (s.id === "bento-dark") board.rect(role + ":tile", x, y, size, size, { fill: "#16161C", stroke: side ? "#1F5F6E" : "#3B3B7A", strokeWidth: 2, radius: size * 0.28, shadow: { color: side ? "rgba(34,211,238,.35)" : "rgba(99,102,241,.4)", blur: 40, offsetX: 0, offsetY: 0 } }, { locked: false, name: "Nodo" });
  else if (s.id === "neo-brutal") board.rect(role + ":tile", x, y, size, size, { fill: "#FFFFFF", stroke: s.ink, strokeWidth: 5, radius: size * 0.2, shadow: { color: s.ink, blur: 0, offsetX: 10, offsetY: 10 } }, { locked: false, name: "Nodo" });
  else {
    board.push({ type: "circle", role: role + ":tile", x: x + size * 0.3, y: y + size * 0.3, width: size * 0.4, height: size * 0.4, fill: s.ink, name: "Nodo" });
    return;
  }
  const inner = size * 0.56;
  icon(board, role, id, x + (size - inner) / 2, y + (size - inner) / 2, inner, side);
}

/** Dibujo de una relación en un recuadro. */
function pictogram(board: Board, role: string, p: Pictogram, x: number, y: number, width: number, height: number, side: number) {
  const s = board.style;
  if (s.pictogram === "abstract") {
    const r = 15;
    const cy = y + height / 2;
    const left = x + width * 0.18, right = x + width * 0.72;
    const dot = (id: string, cx: number, cyy: number) => board.push({ type: "circle", role: `${role}:${id}`, x: cx - r, y: cyy - r, width: r * 2, height: r * 2, fill: s.ink, name: "Punto" });
    if (p.shape === "link") {
      board.connector(`${role}:line`, left, cy, right, cy, { dots: false });
      dot("a", left, cy); dot("b", right, cy);
    } else {
      const spread = Math.min(height * 0.36, 70);
      const targets = p.to.slice(0, 3);
      targets.forEach((_, i) => {
        const ty = cy + (i - (targets.length - 1) / 2) * spread;
        board.connector(`${role}:line${i}`, left, cy, right, ty, { dots: false });
        dot(`t${i}`, right, ty);
      });
      board.connector(`${role}:stem`, left - 60, cy, left, cy, { dots: false });
      dot("a", left - 60, cy);
    }
    return;
  }
  const big = Math.min(height, width * 0.34, 170);
  const cy = y + height / 2;
  if (p.shape === "link") {
    const ax = x + width * 0.04, bx = x + width * 0.96 - big;
    icon(board, `${role}:from`, p.from, ax, cy - big / 2, big, side);
    icon(board, `${role}:to`, p.to, bx, cy - big / 2, big, side);
    board.connector(`${role}:line`, ax + big + 18, cy, bx - 18, cy, { color: paint(board, side).stroke === "#111111" ? undefined : paint(board, side).stroke, arrow: s.line.arrow });
    return;
  }
  const targets = p.to.slice(0, 4);
  // Los destinos pueden asomar por arriba y por abajo del recuadro: mejor eso que íconos ilegibles.
  const spread = Math.max(height, big * 1.3);
  const small = Math.min(big * 0.6, (spread / targets.length) * 0.8);
  const ax = x + width * 0.02;
  const tx = x + width - small - width * 0.02;
  icon(board, `${role}:from`, p.from, ax, cy - big / 2, big, side);
  targets.forEach((id, i) => {
    const top = cy - spread / 2;
    const ty = top + (spread - targets.length * small) / (targets.length + 1) * (i + 1) + small * i + small / 2;
    icon(board, `${role}:to${i}`, id, tx, ty - small / 2, small, side);
    board.connector(`${role}:line${i}`, ax + big + 8, cy, tx - 14, ty, { curve: true, color: paint(board, side).stroke === "#111111" ? undefined : paint(board, side).stroke, dots: false, arrow: s.line.arrow });
  });
}

/** Dos columnas comparadas, en el lenguaje de paneles del estilo. */
function versus(board: Board, sides: [VersusSide, VersusSide], top: number, bottom: number) {
  const s = board.style;
  const cards = s.panels === "cards";
  const gap = cards ? 44 : 64;
  const columnWidth = (board.width - gap) / 2;
  const pad = cards ? 44 : 0;
  const inner = columnWidth - pad * 2;
  const align = s.align;
  const headSize = s.scale.heading;
  const stickerSize = Math.round(34 * Math.min(K, 1.2));
  const parts = sides.map(side => ({
    head: board.measure(side.title, inner, s.id === "neo-brutal" ? s.fonts.heading : s.fonts.heading, headSize).height,
    badge: side.badge ? board.measure(side.badge, inner - 40, s.sticker.face, stickerSize).height + 30 : 0,
    caption: board.measure(side.caption, inner, s.fonts.body, s.scale.caption).height,
  }));
  const fixed = Math.max(...parts.map(p => p.head + p.badge + p.caption)) + GAP.m * 3 + pad * 2 + (s.panels === "rules" ? 40 : 0);
  const pictoHeight = Math.max(110 * K, Math.min(280 * K, bottom - top - fixed));
  const height = Math.min(bottom - top, fixed + pictoHeight);
  const y0 = top + Math.max(0, (bottom - top - height) / 2);

  if (s.panels === "divider") {
    const x = board.left + columnWidth + gap / 2;
    board.svg("versus:divider", `<svg xmlns="http://www.w3.org/2000/svg" width="6" height="${height}" viewBox="0 0 6 ${height}"><line x1="3" y1="0" x2="3" y2="${height}" stroke="${s.ink}" stroke-width="2.5" stroke-dasharray="7 9"/></svg>`, x - 3, y0, 6, height, { locked: true, name: "Divisor" });
  }
  if (s.panels === "rules") {
    board.rect("versus:rule-top", board.left, y0, board.width, 3, { fill: s.ink }, { locked: true, name: "Filete" });
    board.rect("versus:rule-mid", board.left + columnWidth + gap / 2 - 1.5, y0 + 40, 3, height - 40, { fill: s.ink }, { locked: true, name: "Filete" });
  }

  sides.forEach((side, i) => {
    const x = board.left + i * (columnWidth + gap);
    if (cards) board.card(`versus:card${i}`, x, y0, columnWidth, height, i);
    let y = y0 + pad + (s.panels === "rules" ? 40 : 0);
    const ix = x + pad;
    y += board.text(`versus:title${i}`, side.title, ix, y, inner, s.fonts.heading, headSize, s.ink, { align }) + GAP.m;
    pictogram(board, `versus:picto${i}`, side.pictogram, ix, y, inner, pictoHeight, i);
    y += pictoHeight + GAP.m;
    if (side.badge) {
      const fills = s.sticker.fills;
      const fill = fills[(i + 1) % fills.length];
      const rotation = s.sticker.rotation[(i + 1) % s.sticker.rotation.length]!;
      const badgeX = align === "center" ? ix + inner / 2 : ix;
      const b = board.sticker(`versus:badge${i}`, side.badge, badgeX, y, stickerSize, { fill, rotation, maxWidth: inner, anchor: align === "center" ? "center" : "left" });
      y += b.height + 30;
    }
    board.text(`versus:caption${i}`, side.caption, ix, y, inner, s.fonts.body, s.scale.caption, s.muted, { align, balance: true });
  });
  return y0 + height;
}

// ---------------------------------------------------------------------------
// Recetas
// ---------------------------------------------------------------------------

function hero(board: Board, slide: Extract<CarouselSlide, { recipe: "hero" }>) {
  const s = board.style;
  let y = s.margin + 20;
  y = kicker(board, slide.kicker, y);
  const titleTop = y;
  y = title(board, slide.title, y, { sizes: s.scale.hero, maxLines: slide.versus ? 2 : 3, highlight: slide.highlight, role: "hero" });
  if (slide.sticker) {
    const fill = s.sticker.fills[0];
    const rotation = s.sticker.rotation[0]!;
    if (s.sticker.kind === "text") {
      y += GAP.s;
      y += board.text("sticker", slide.sticker, board.left, y, board.width, s.sticker.face, Math.round(s.scale.hero[0]! * 0.42), s.sticker.ink);
    } else if (s.id === "bento-dark") {
      // A la derecha de la última línea del título si cabe; si no, debajo.
      const titleEl = board.elements.find(e => e.role === "hero")!;
      const lines = (titleEl.text ?? "").split("\n");
      const last = board.measure(lines[lines.length - 1]!, board.width, s.fonts.display, titleEl.fontSize!);
      const size = 60;
      const probe = board.measure(slide.sticker, board.width, s.sticker.face, size);
      const stickerWidth = probe.width / 0.96 + size * 1.1 + 4;
      const lineHeight = titleEl.fontSize! * (s.fonts.display.lineHeight ?? 1) * 1.13;
      if (last.width + 40 + stickerWidth <= board.width) {
        const ly = titleTop + lineHeight * (lines.length - 1) + (lineHeight - (probe.height + size * 0.52)) / 2;
        board.sticker("sticker", slide.sticker, board.left + last.width / 0.97 + 40, ly, size, { fill, rotation });
      } else {
        y += GAP.m;
        y += board.sticker("sticker", slide.sticker, board.left, y, size, { fill, rotation }).height;
      }
    } else if (s.id === "neo-brutal") {
      const b = board.sticker("sticker", slide.sticker, W / 2, y - 40, 64, { fill, rotation, anchor: "center" });
      y += b.height - 40;
    } else {
      const size = 66;
      const b = board.sticker("sticker", slide.sticker, board.left - 14, y - 34, size, { fill, rotation });
      y += b.height - 10;
    }
  }
  if (slide.subtitle && !(s.id === "swiss-orange" && slide.versus)) {
    y += GAP.l;
    const face = s.fonts.subtitle;
    y += board.text("subtitle", slide.subtitle, board.left, y, s.id === "neo-brutal" ? board.width : board.width * 0.94, face, s.scale.subtitle, s.id === "bento-dark" ? s.muted : s.ink, { align: s.align, balance: true });
  }
  if (slide.versus) versus(board, slide.versus, y + GAP.xl, board.bottom - 40);
}

function versusSlide(board: Board, slide: Extract<CarouselSlide, { recipe: "versus" }>) {
  const s = board.style;
  let y = kicker(board, slide.kicker, s.margin + 20);
  y = title(board, slide.title, y, { highlight: slide.highlight });
  if (slide.subtitle) y += GAP.m + board.text("subtitle", slide.subtitle, board.left, y + GAP.m, board.width, s.fonts.body, s.scale.body, s.muted, { align: s.align });
  versus(board, [slide.left, slide.right], y + GAP.xl, board.bottom);
}

function header(board: Board, slide: { kicker?: string; title: string; highlight?: string; subtitle?: string }, maxLines = 3) {
  const s = board.style;
  let y = kicker(board, slide.kicker, s.margin + 20);
  y = title(board, slide.title, y, { highlight: slide.highlight, maxLines });
  if (slide.subtitle) {
    y += GAP.m;
    y += board.text("subtitle", slide.subtitle, board.left, y, board.width * 0.92, s.fonts.body, s.scale.body, s.muted, { align: s.align, balance: true });
  }
  if (s.panels === "rules") {
    y += GAP.l;
    board.rect("rule", board.left, y, board.width, 3, { fill: s.ink }, { locked: true, name: "Filete" });
    y += 3;
  }
  return y;
}

function nodeText(board: Board, i: number, node: DiagramNode, x: number, y: number, width: number) {
  const s = board.style;
  let h = board.text(`node:label${i}`, node.label, x, y, width, s.fonts.heading, Math.round(s.scale.heading * 0.92), s.ink);
  if (node.caption) h += 10 + board.text(`node:caption${i}`, node.caption, x, y + h + 10, width, s.fonts.body, s.scale.caption - 2, s.muted, { balance: true });
  return h;
}

function chain(board: Board, slide: Extract<CarouselSlide, { recipe: "chain" }>) {
  const s = board.style;
  const top = header(board, slide) + GAP.xl;
  const nodes = slide.nodes.slice(0, 4);
  const rowHeight = (board.bottom - top) / nodes.length;
  // El nodo deja aire para la flecha que lo une con el siguiente.
  const tile = Math.round(Math.min((s.pictogram === "abstract" ? 70 : 132) * K, rowHeight * 0.6));
  const textX = board.left + tile + 56;
  const textWidth = board.right - textX;
  const centers: number[] = [];
  nodes.forEach((node, i) => {
    const rowTop = top + i * rowHeight;
    const content = board.measure(node.label, textWidth, s.fonts.heading, Math.round(s.scale.heading * 0.92)).height + (node.caption ? 10 + board.measure(node.caption, textWidth, s.fonts.body, s.scale.caption - 2).height : 0);
    const cy = rowTop + rowHeight / 2;
    if (content > rowHeight - (s.id === "bento-dark" ? 64 : 28)) board.crowded = true;
    centers.push(cy);
    if (s.panels === "cards" && s.id === "bento-dark") board.card(`node:card${i}`, board.left - 24, cy - Math.max(tile, content) / 2 - 22, board.width + 48, Math.max(tile, content) + 44, i);
    if (s.pictogram === "abstract") {
      board.text(`node:number${i}`, String(i + 1).padStart(2, "0"), board.left, cy - 34 * K, tile + 30, s.fonts.number, Math.round(64 * K), s.accent);
    } else {
      iconTile(board, `node:icon${i}`, node.icon, board.left, cy - tile / 2, tile, i % 2);
    }
    nodeText(board, i, node, textX, cy - content / 2, textWidth);
  });
  for (let i = 0; i < centers.length - 1; i++) {
    const x = board.left + tile / 2;
    if (s.pictogram !== "abstract") board.connector(`node:link${i}`, x, centers[i]! + tile / 2 + 14, x, centers[i + 1]! - tile / 2 - 14, { dots: s.line.dots, arrow: s.line.arrow });
  }
}

function hub(board: Board, slide: Extract<CarouselSlide, { recipe: "hub" }>) {
  const s = board.style;
  const top = header(board, slide) + GAP.xl;
  const nodes = slide.nodes.slice(0, 4);
  const area = board.bottom - top;
  const centerSize = Math.round((s.pictogram === "abstract" ? 120 : 190) * Math.min(K, 1.25));
  const cx = board.left;
  const cy = top + area / 2;
  const tile = Math.round(Math.min((s.pictogram === "abstract" ? 60 : 108) * Math.min(K, 1.3), (area / nodes.length) * 0.7));
  const tx = board.left + board.width * 0.48;
  const labelX = tx + tile + 32;
  const labelWidth = board.right - labelX;
  // Nodo central con su nombre debajo.
  if (s.pictogram === "abstract") {
    board.push({ type: "circle", role: "hub:center", x: cx, y: cy - centerSize / 2, width: centerSize, height: centerSize, fill: s.accent, name: "Centro" });
  } else {
    iconTile(board, "hub:center", slide.center.icon, cx, cy - centerSize / 2, centerSize, 0);
  }
  board.text("hub:label", slide.center.label, cx - 20, cy + centerSize / 2 + 26, centerSize + 40, s.fonts.label, s.scale.label + 4, s.ink, { align: "center" });
  const step = area / nodes.length;
  nodes.forEach((node, i) => {
    const ny = top + step * i + step / 2;
    board.connector(`hub:link${i}`, cx + centerSize + 16, cy, tx - 16, ny, { curve: true, dots: s.pictogram === "abstract" ? false : s.line.dots, arrow: s.line.arrow, color: s.id === "bento-dark" ? (i % 2 ? s.accent : s.accent2) : undefined });
    if (s.pictogram === "abstract") board.push({ type: "circle", role: `hub:node${i}`, x: tx + (tile - 30) / 2, y: ny - 15, width: 30, height: 30, fill: s.ink, name: "Punto" });
    else iconTile(board, `hub:node${i}`, node.icon, tx, ny - tile / 2, tile, i % 2);
    const h = board.measure(node.label, labelWidth, s.fonts.heading, Math.round(s.scale.heading * 0.8)).height + (node.caption ? 6 + board.measure(node.caption, labelWidth, s.fonts.body, s.scale.caption - 4).height : 0);
    if (h > step - 18 || tile > step - 18) board.crowded = true;
    const ly = ny - h / 2;
    const lh = board.text(`hub:nodelabel${i}`, node.label, labelX, ly, labelWidth, s.fonts.heading, Math.round(s.scale.heading * 0.8), s.ink);
    if (node.caption) board.text(`hub:nodecaption${i}`, node.caption, labelX, ly + lh + 6, labelWidth, s.fonts.body, s.scale.caption - 4, s.muted);
  });
}

function steps(board: Board, slide: Extract<CarouselSlide, { recipe: "steps" }>) {
  const s = board.style;
  const top = header(board, slide) + GAP.xl;
  const items = slide.steps.slice(0, 4);
  const gap = s.panels === "cards" ? 34 : 0;
  const rowHeight = (board.bottom - top - gap * (items.length - 1)) / items.length;
  const numberWidth = s.id === "grid-stickers" ? 176 : 170;
  items.forEach((item, i) => {
    const y = top + i * (rowHeight + gap);
    const pad = s.panels === "cards" ? 40 : 0;
    if (s.panels === "cards") board.card(`step:card${i}`, board.left, y, board.width, rowHeight, s.id === "neo-brutal" ? (i % 2) : i);
    if (s.panels === "rules" || s.panels === "divider") {
      if (i > 0) board.svg(`step:rule${i}`, `<svg xmlns="http://www.w3.org/2000/svg" width="${board.width}" height="4" viewBox="0 0 ${board.width} 4"><line x1="0" y1="2" x2="${board.width}" y2="2" stroke="${s.ink}" stroke-width="${s.panels === "rules" ? 3 : 2.5}"${s.panels === "divider" ? ' stroke-dasharray="7 9"' : ""}/></svg>`, board.left, y - 2, board.width, 4, { locked: true, name: "Filete" });
    }
    const textX = board.left + pad + numberWidth;
    const textWidth = board.width - pad * 2 - numberWidth;
    const content = board.measure(item.title, textWidth, s.fonts.heading, s.scale.heading).height + 12 + board.measure(item.caption, textWidth, s.fonts.body, s.scale.caption).height;
    const cy = y + rowHeight / 2;
    if (content > rowHeight - pad * 2 - 24) board.crowded = true;
    const number = String(i + 1).padStart(2, "0");
    if (s.id === "grid-stickers") {
      board.sticker(`step:number${i}`, number, board.left + pad, cy - 50, 58, { fill: s.sticker.fills[i % s.sticker.fills.length], rotation: s.sticker.rotation[i % s.sticker.rotation.length] });
    } else {
      const size = s.id === "swiss-orange" ? 120 : 104;
      board.text(`step:number${i}`, number, board.left + pad, cy - size * 0.55, numberWidth, s.fonts.number, size, s.id === "neo-brutal" ? s.ink : s.accent);
    }
    const th = board.text(`step:title${i}`, item.title, textX, cy - content / 2, textWidth, s.fonts.heading, s.scale.heading, s.ink);
    board.text(`step:caption${i}`, item.caption, textX, cy - content / 2 + th + 12, textWidth, s.fonts.body, s.scale.caption, s.muted);
  });
}

function stat(board: Board, slide: Extract<CarouselSlide, { recipe: "stat" }>) {
  const s = board.style;
  let y = kicker(board, slide.kicker, s.margin + 20) + GAP.l;
  y += board.text("stat:value", slide.value, board.left, y, board.width, s.fonts.number, 300, s.id === "neo-brutal" ? s.ink : s.accent, { align: s.align }) + GAP.l;
  y = title(board, slide.title, y, { highlight: slide.highlight }) + GAP.m;
  board.text("stat:caption", slide.caption, board.left, y, board.width, s.fonts.body, s.scale.body, s.muted, { align: s.align });
}

function myth(board: Board, slide: Extract<CarouselSlide, { recipe: "myth" }>) {
  const s = board.style;
  const top = header(board, slide) + GAP.xl;
  const gap = s.panels === "cards" ? 48 : 0;
  const blockHeight = (board.bottom - top - gap) / 2;
  const blocks: Array<{ label: string; text: string; icon: CarouselIconId }> = [
    { label: "Mito", text: slide.myth, icon: "cross" },
    { label: "Realidad", text: slide.fact, icon: "check" },
  ];
  blocks.forEach((block, i) => {
    const y = top + i * (blockHeight + gap);
    const pad = s.panels === "cards" ? 48 : 0;
    if (s.panels === "cards") board.card(`myth:card${i}`, board.left, y, board.width, blockHeight, i);
    if (s.panels !== "cards" && !(i === 0 && s.panels === "rules")) board.svg(`myth:rule${i}`, `<svg xmlns="http://www.w3.org/2000/svg" width="${board.width}" height="4" viewBox="0 0 ${board.width} 4"><line x1="0" y1="2" x2="${board.width}" y2="2" stroke="${s.ink}" stroke-width="3"${s.panels === "divider" ? ' stroke-dasharray="7 9"' : ""}/></svg>`, board.left, y, board.width, 4, { locked: true, name: "Filete" });
    const textSize = Math.round(s.scale.heading * 1.2);
    const contentHeight = 40 * 1.6 + GAP.m + board.measure(block.text, board.width - pad * 2, s.fonts.heading, textSize).height;
    let ty = s.panels === "cards" ? y + Math.max(pad, (blockHeight - contentHeight) / 2) : y + 44;
    const iconSize = 64;
    if (s.sticker.kind === "text") {
      ty += board.text(`myth:label${i}`, block.label, board.left, ty, board.width, s.fonts.label, s.scale.label + 6, i ? s.ink : s.accent) + GAP.m;
    } else {
      const fills = i ? [s.accent2, s.sticker.fills[1]] : [s.sticker.fills[0]];
      const b = board.sticker(`myth:label${i}`, block.label, board.left + pad, ty, 40, { fill: fills[0]!, rotation: s.sticker.rotation[i % s.sticker.rotation.length] });
      icon(board, `myth:icon${i}`, block.icon, board.right - pad - iconSize, ty - 4, iconSize, i);
      ty += b.height + GAP.m;
    }
    const face = i ? s.fonts.heading : s.fonts.heading;
    board.text(`myth:text${i}`, block.text, board.left + pad, ty, board.width - pad * 2, face, textSize, i ? s.ink : s.muted, { balance: true });
  });
}

function cta(board: Board, slide: Extract<CarouselSlide, { recipe: "cta" }>) {
  const s = board.style;
  let y = kicker(board, slide.kicker, s.margin + 20);
  y = title(board, slide.title, y, { highlight: slide.highlight, sizes: s.scale.title.map(v => v + 10) }) + GAP.xl;
  if (s.panels === "rules") { board.rect("rule", board.left, y - GAP.m, board.width, 3, { fill: s.ink }, { locked: true }); y += GAP.s; }
  const size = Math.round(56 * K);
  slide.points.slice(0, 3).forEach((point, i) => {
    const textX = board.left + size + 32;
    const textWidth = board.right - textX;
    const h = board.measure(point, textWidth, s.fonts.body, s.scale.body + 2).height;
    icon(board, `cta:check${i}`, "check", board.left, y + (Math.min(h, 60) - size) / 2, size, i % 2);
    board.text(`cta:point${i}`, point, textX, y, textWidth, s.fonts.body, s.scale.body + 2, s.ink);
    y += Math.max(h, size) + GAP.m;
  });
  y = Math.max(y + GAP.l, board.bottom - 230);
  if (s.sticker.kind === "text") {
    board.rect("cta:rule", board.left, y, board.width, 3, { fill: s.ink }, { locked: true });
    board.text("cta:action", slide.action + " →", board.left, y + 36, board.width, s.fonts.heading, 56, s.accent);
    return;
  }
  const b = board.sticker("cta:action", slide.action, s.align === "center" ? W / 2 : board.left, y, 50, { fill: s.sticker.fills[s.id === "bento-dark" ? 0 : 1], rotation: s.sticker.rotation[1 % s.sticker.rotation.length], anchor: s.align === "center" ? "center" : "left" });
  if (s.id !== "neo-brutal") icon(board, "cta:bookmark", "bookmark", b.x + b.width + 30, y + (b.height - 72) / 2, 72, 1);
}

function note(board: Board, slide: Extract<CarouselSlide, { recipe: "note" }>) {
  const s = board.style;
  let y = header(board, slide) + GAP.xl;
  if (slide.icon) {
    const size = Math.round(150 * Math.min(K, 1.2));
    icon(board, "note:icon", slide.icon, s.align === "center" ? (W - size) / 2 : board.left, y, size, 0);
    y += size + GAP.l;
  }
  board.text("note:body", slide.body, board.left, y, board.width, s.fonts.body, Math.round(s.scale.body * 1.25), s.muted, { align: s.align, balance: true });
}
