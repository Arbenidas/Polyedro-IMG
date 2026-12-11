// Recetas de composición: contenido → capas sobre la retícula.
// Retícula: 12 columnas, márgenes 88 (lados) / 96 (arriba-abajo), medianil 24, base 8.
export const W = 1080, H = 1350, M = 88, T = 96, G = 24;
const COL = (W - 2 * M - 11 * G) / 12;
export const col = i => Math.round(M + i * (COL + G));
export const span = n => Math.round(n * COL + (n - 1) * G);
const snap = v => Math.round(v / 8) * 8;

export const THEMES = {
  paper: { bg: "#F5F2EB", ink: "#161514", muted: "#5F5A52", accent: "#E85527", sticker: "#F7DF64", card: "#FFFFFF", line: "#161514" },
  bone: { bg: "#F7F5F0", ink: "#111111", muted: "#5C5953", accent: "#FF4F00", sticker: "#F7DF64", card: "#FFFFFF", line: "#111111" },
  swiss: { bg: "#FFFFFF", ink: "#111111", muted: "#55524D", accent: "#FF4F00", sticker: "#F7DF64", card: "#F4F2EE", line: "#111111" },
  clay: { bg: "#FAF4EA", ink: "#231B15", muted: "#6E5F52", accent: "#E05A2B", sticker: "#F5D9A8", card: "#FFFDF8", line: "#231B15" },
  sage: { bg: "#DDE4D6", ink: "#1D2A21", muted: "#4C5A4F", accent: "#C8553D", sticker: "#F4E3B1", card: "#F3F5EF", line: "#1D2A21" },
  cobalt: { bg: "#1E3FC4", ink: "#F6F1E7", muted: "#C9D2F5", accent: "#FFD84A", sticker: "#FFD84A", card: "#F6F1E7", line: "#F6F1E7" },
  ink: { bg: "#151413", ink: "#F3EFE6", muted: "#A39D92", accent: "#FF6A2B", sticker: "#F7DF64", card: "#22201D", line: "#F3EFE6" },
  blush: { bg: "#F2DCD2", ink: "#2A1913", muted: "#6E5148", accent: "#2E45E6", sticker: "#FFFFFF", card: "#FFF7F3", line: "#2A1913" },
  butter: { bg: "#F6E7B8", ink: "#1B1A16", muted: "#5E5845", accent: "#D9432B", sticker: "#FFFFFF", card: "#FFFAEA", line: "#1B1A16" },
};

const F = {
  display: "'Bricolage Grotesque'", text: "'Manrope'", mono: "'Space Mono'", serif: "'Fraunces'", inst: "'Instrument Serif'", black: "'Archivo Black'",
};
const SHADOW = "0 34px 38px rgba(30,20,10,.22)";
const SOFT = "0 18px 24px rgba(30,20,10,.16)";

/* ---------- piezas comunes ---------- */
function base(t, { grain = 0.16, gridLines } = {}) {
  const out = [{ type: "fill", color: t.bg, z: 0 }];
  if (gridLines) out.push({ type: "grid", color: gridLines, step: 40, z: 0 });
  if (grain) out.push({ type: "grain", amount: grain });
  return out;
}
const kickerL = (t, text, y = T, x = M, color) => ({ type: "text", x, y, w: span(8), font: F.mono, weight: 700, size: 24, lh: 1.2, tracking: 0.06, upper: true, color: color ?? t.ink, text, wrap: false, z: 6 });
const brand = (t, color, y = H - T - 24) => ({ type: "text", x: col(8), y, w: span(4), font: F.mono, weight: 700, size: 22, tracking: 0.14, upper: true, align: "right", color: color ?? t.ink, text: "Polyedro", z: 6 });

/** Cromo de carrusel: barra de progreso, etiqueta y folio. */
export function chrome(t, { i, n, label, color, onPhoto }) {
  const c = color ?? t.ink;
  const w = span(12);
  return [
    { type: "rect", x: M, y: 64, w, h: 6, color: onPhoto ? "rgba(255,255,255,.35)" : c + "22", radius: 3, z: 7 },
    { type: "rect", x: M, y: 64, w: Math.round(w * (i + 1) / n), h: 6, color: onPhoto ? "#fff" : t.accent, radius: 3, z: 8 },
    { type: "text", x: M, y: 96, w: span(8), font: F.mono, weight: 700, size: 22, tracking: 0.06, upper: true, color: c, text: `${String(i + 1).padStart(2, "0")} / ${label}`, wrap: false, z: 7 },
    { type: "text", x: col(8), y: 96, w: span(4), font: F.mono, weight: 700, size: 22, tracking: 0.14, upper: true, align: "right", color: c, text: "Polyedro", z: 7 },
  ];
}
export const swipe = (t, text = "Desliza →", y = H - T - 56, x = M) => ({ type: "pill", x, y, bg: t.ink, color: t.bg, text, size: 26, pad: "16px 26px", z: 7 });

/* ---------- A · Foto con aire superior ---------- */
export function photoTop(p) {
  const t = THEMES[p.theme ?? "ink"];
  return [
    { type: "image", src: p.photo, x: 0, y: 0, w: W, h: H, fit: "cover", pos: p.pos ?? "center bottom", z: 0 },
    { type: "scrim", y: 0, h: 700, from: p.scrimTop ?? "rgba(0,0,0,.28)", to: "rgba(0,0,0,0)", z: 1 },
    { type: "scrim", y: H - 460, h: 460, from: "rgba(0,0,0,0)", to: p.scrimBottom ?? "rgba(0,0,0,.55)", z: 1 },
    { type: "text", x: M, y: T, w: span(12), font: F.mono, weight: 700, size: 24, tracking: 0.12, upper: true, align: p.align ?? "center", color: "#fff", text: p.kicker, z: 5 },
    { type: "text", x: M, y: snap(p.titleY ?? 200), w: span(12), h: p.titleH ?? 380, font: p.font ?? F.display, weight: p.weight ?? 800, size: p.size ?? 150, lh: p.lh ?? 0.92, tracking: p.tracking ?? -0.04, align: p.align ?? "center", color: "#fff", text: p.title, shadowText: "0 2px 30px rgba(0,0,0,.18)", accent: p.accent ?? t.sticker, z: 5 },
    { type: "text", x: col(1), y: H - T - 150, w: span(10), h: 150, valign: "bottom", font: F.text, weight: 600, size: 38, lh: 1.22, align: p.align ?? "center", color: "#fff", text: p.sub, z: 5 },
  ];
}

/* ---------- B · Foto con titular abajo ---------- */
export function photoBottom(p) {
  const t = THEMES[p.theme ?? "ink"];
  return [
    { type: "image", src: p.photo, x: 0, y: 0, w: W, h: H, fit: "cover", pos: p.pos ?? "center top", z: 0 },
    { type: "scrim", y: 520, h: H - 520, from: "rgba(0,0,0,0)", to: p.scrim ?? "rgba(12,10,8,.86)", z: 1 },
    { type: "pill", x: M, y: T, bg: t.sticker, color: "#161514", text: p.kicker, size: 24, rotate: -2, z: 5 },
    { type: "text", x: M, y: 760, w: span(11), h: 360, valign: "bottom", font: p.font ?? F.display, weight: p.weight ?? 800, size: p.size ?? 120, lh: 0.94, tracking: -0.035, color: "#fff", text: p.title, accent: p.accent ?? t.sticker, z: 5 },
    { type: "line", x: M, y: 1152, w: span(2), weight: 4, color: p.accent ?? t.sticker, z: 5 },
    { type: "text", x: M, y: 1176, w: span(9), font: F.text, weight: 600, size: 32, lh: 1.3, color: "rgba(255,255,255,.88)", text: p.sub, z: 5 },
    brand(t, "#fff", H - T - 28),
  ];
}

/* ---------- C · Texto detrás del objeto ---------- */
export function typeBehind(p) {
  const t = THEMES[p.theme ?? "paper"];
  return [
    ...base(t),
    ...(p.noHead ? [] : [kickerL(t, p.kicker), brand(t, t.ink, T)]),
    { type: "text", x: 40, y: snap(p.wordY ?? 170), w: W - 80, h: p.wordH ?? 560, font: p.wordFont ?? F.display, weight: 800, size: p.wordSize ?? 460, lh: 0.8, tracking: -0.06, align: "center", color: p.wordColor ?? t.accent, text: p.word, wrap: false, z: 2 },
    { type: "image", src: p.cutout, x: p.cx ?? 150, y: p.cy ?? 300, w: p.cw ?? 780, h: p.ch ?? 780, shadow: SHADOW, rotate: p.crot ?? 0, z: 3 },
    ...(p.sticker ? [{ type: "pill", x: p.sx ?? col(7), y: p.sy ?? 340, bg: t.sticker, color: t.ink, text: p.sticker, rotate: -4, size: 28, z: 6 }] : []),
    { type: "text", x: M, y: 1034, w: span(12), h: 140, valign: "bottom", font: F.display, weight: 800, size: p.size ?? 72, lh: 0.98, tracking: -0.03, color: t.ink, text: p.title, accent: t.accent, z: 5 },
    { type: "text", x: M, y: 1190, w: span(10), font: F.text, weight: 600, size: 30, lh: 1.3, color: t.muted, text: p.sub, z: 5 },
  ];
}

/* ---------- D · Cifra monumental ---------- */
export function bigNumber(p) {
  const t = THEMES[p.theme ?? "bone"];
  const out = [
    ...base(t, { grain: 0.12 }),
    kickerL(t, p.kicker),
    brand(t, t.ink, T),
    { type: "line", x: M, y: 152, w: span(12), weight: 2, color: t.line },
    { type: "text", x: M - 8, y: 184, w: span(12) + 8, h: 440, font: F.display, weight: 800, size: p.numSize ?? 420, lh: 0.86, tracking: -0.06, color: t.ink, text: p.number, accent: t.accent, wrap: false, z: 4 },
    { type: "text", x: M, y: p.titleY ?? 640, w: span(p.titleCols ?? (p.cutout ? 7 : 11)), h: p.titleH ?? 280, font: F.display, weight: 800, size: p.size ?? 80, lh: 1.02, tracking: -0.025, color: t.ink, text: p.title, accent: t.accent, z: 4 },
  ];
  if (p.bars) {
    let y = 930;
    for (const b of p.bars) {
      out.push({ type: "text", x: M, y, w: span(4), font: F.mono, weight: 700, size: 22, upper: true, tracking: 0.04, color: t.ink, text: b.label, wrap: false, z: 4 });
      out.push({ type: "text", x: col(8), y, w: span(4), font: F.mono, weight: 700, size: 22, align: "right", color: t.ink, text: b.value, z: 4 });
      out.push({ type: "rect", x: M, y: y + 36, w: span(12), h: 22, color: t.ink + "14", radius: 0, z: 3 });
      out.push({ type: "rect", x: M, y: y + 36, w: Math.round(span(12) * b.pct), h: 22, color: b.color ?? t.accent, radius: 0, z: 4 });
      y += 88;
    }
  }
  if (p.cutout) out.push({ type: "image", src: p.cutout, x: p.cx ?? 640, y: p.cy ?? 560, w: p.cw ?? 400, h: p.ch ?? 400, shadow: SOFT, rotate: p.crot ?? 6, z: 5 });
  out.push({ type: "line", x: M, y: H - T - 96, w: span(12), weight: 2, color: t.line });
  out.push({ type: "text", x: M, y: H - T - 72, w: span(12), font: F.text, weight: 600, size: 28, lh: 1.3, color: t.muted, text: p.note, z: 4 });
  return out;
}

/* ---------- E · Checklist suizo ---------- */
export function checklist(p) {
  const t = THEMES[p.theme ?? "swiss"];
  const out = [
    ...base(t, { grain: 0.06 }),
    { type: "rect", x: M, y: T, w: span(12), h: 14, color: t.accent, z: 3 },
    kickerL(t, p.kicker, 140),
    { type: "text", x: M, y: 196, w: span(p.cutout ? 8 : 12), h: 300, font: F.display, weight: 800, size: p.size ?? 104, lh: 0.94, tracking: -0.045, color: t.ink, text: p.title, accent: t.accent, z: 4 },
  ];
  if (p.cutout) out.push({ type: "image", src: p.cutout, x: p.cx ?? 700, y: p.cy ?? 150, w: p.cw ?? 330, h: p.ch ?? 330, shadow: SOFT, rotate: p.crot ?? 8, z: 5 });
  const top = 560, rowH = Math.min(150, Math.floor((H - T - 120 - top) / p.items.length));
  p.items.forEach((item, i) => {
    const y = top + i * rowH;
    out.push({ type: "line", x: M, y, w: span(12), weight: i === 0 ? 3 : 1.5, color: t.line, z: 3 });
    out.push({ type: "text", x: M, y: y + 28, w: span(1), font: F.mono, weight: 700, size: 26, color: t.accent, text: String(i + 1).padStart(2, "0"), z: 4 });
    out.push({ type: "text", x: col(1) + 12, y: y + 22, w: span(11) - 12, h: rowH - 40, font: F.text, weight: 700, size: 38, lh: 1.18, color: t.ink, text: item, z: 4 });
  });
  out.push({ type: "line", x: M, y: top + p.items.length * rowH, w: span(12), weight: 3, color: t.line, z: 3 });
  out.push({ type: "text", x: M, y: H - T - 24, w: span(8), font: F.mono, weight: 700, size: 22, upper: true, tracking: 0.08, color: t.ink, text: p.footer ?? "Guárdalo para después", z: 4 });
  out.push(brand(t));
  return out;
}

/* ---------- F · Comparación partida ---------- */
export function split(p) {
  const t = THEMES[p.theme ?? "paper"];
  const half = W / 2;
  const sideBlock = (s, x, dark) => [
    { type: "rect", x, y: 0, w: half, h: H, color: dark ? t.ink : t.bg, z: 0 },
    { type: "pill", x: x + 56, y: 318, bg: dark ? t.accent : t.ink, color: dark ? "#fff" : t.bg, text: s.label, size: 24, upper: true, tracking: 0.06, z: 5 },
    { type: "image", src: s.img, x: x + 48, y: 400, w: half - 96, h: 440, shadow: SHADOW, rotate: s.rot ?? 0, z: 4 },
    { type: "text", x: x + 56, y: 880, w: half - 112, h: 200, font: F.display, weight: 800, size: 58, lh: 1, tracking: -0.03, color: dark ? t.bg : t.ink, text: s.title, z: 5 },
    { type: "text", x: x + 56, y: 1090, w: half - 112, h: 130, font: F.text, weight: 600, size: 27, lh: 1.3, color: dark ? t.bg + "CC" : t.muted, text: s.text, z: 5 },
  ];
  return [
    ...sideBlock(p.left, 0, false), ...sideBlock(p.right, half, true),
    { type: "rect", x: 0, y: 0, w: W, h: 270, color: t.bg, z: 1 },
    { type: "line", x: 0, y: 270, w: W, weight: 3, color: t.ink, z: 2 },
    { type: "grain", amount: 0.14 },
    { type: "text", x: M, y: T, w: span(12), h: 160, font: F.display, weight: 800, size: 76, lh: 0.96, tracking: -0.035, color: t.ink, text: p.title, z: 6, accent: t.accent },
    { type: "circle", x: half - 56, y: 580, w: 112, color: t.sticker, z: 7 },
    { type: "text", x: half - 56, y: 616, w: 112, font: F.display, weight: 800, size: 40, align: "center", color: t.ink, text: "vs", z: 8 },
    { type: "text", x: half + 56, y: H - T - 24, w: half - 144, font: F.mono, weight: 700, size: 22, tracking: 0.14, upper: true, align: "right", color: t.bg, text: "Polyedro", z: 6 },
  ];
}

/* ---------- G · Anatomía con llamadas ---------- */
export function anatomy(p) {
  const t = THEMES[p.theme ?? "paper"];
  const out = [
    ...base(t, { gridLines: t.ink + "0D" }),
    { type: "text", x: M, y: T, w: span(12), h: 250, font: F.display, weight: 800, size: p.size ?? 96, lh: 0.95, tracking: -0.04, color: t.ink, text: p.title, accent: t.accent, z: 4 },
    { type: "image", src: p.cutout, x: p.cx ?? 290, y: p.cy ?? 470, w: p.cw ?? 500, h: p.ch ?? 500, shadow: SHADOW, rotate: p.crot ?? 0, z: 3 },
  ];
  const colors = [t.accent, "#4F7CFF", "#2E9E6A", t.sticker === "#F7DF64" ? "#E8B422" : t.sticker];
  p.callouts.forEach((c, i) => {
    const left = c.side === "left";
    const bx = left ? M : col(8) + 8, by = c.y;
    const anchorX = c.ax, anchorY = c.ay;
    const lx = left ? bx + span(4) - 16 : bx;
    out.push({ type: "path", d: `M ${left ? bx + span(3) + 40 : bx - 8} ${by + 26} L ${left ? lx + 40 : lx - 40} ${by + 26} L ${anchorX} ${anchorY}`, color: t.ink, weight: 2.5, dots: [[anchorX, anchorY]], z: 4 });
    out.push({ type: "pill", x: bx, y: by, bg: colors[i % 4], color: i === 0 ? "#fff" : t.ink, text: `${i + 1}. ${c.label}`, size: 26, radius: 6, pad: "12px 16px", z: 5 });
    out.push({ type: "text", x: bx, y: by + 70, w: span(3) + 40, font: F.text, weight: 600, size: 25, lh: 1.28, color: t.ink, text: c.text, z: 5 });
  });
  out.push(brand(t));
  return out;
}

/* ---------- H · Cita editorial ---------- */
export function quote(p) {
  const t = THEMES[p.theme ?? "cobalt"];
  return [
    ...base(t, { grain: 0.2 }),
    kickerL(t, p.kicker, T, M, t.ink),
    brand(t, t.ink, T),
    { type: "text", x: M - 10, y: 150, w: 300, font: F.serif, weight: 900, size: 300, lh: 1, color: t.accent, text: "“", z: 3 },
    { type: "text", x: M, y: 360, w: span(p.cutout ? 9 : 12), h: 560, font: F.serif, weight: 400, size: p.size ?? 104, lh: 1.02, tracking: -0.02, color: t.ink, text: p.quote, accent: t.accent, z: 4 },
    ...(p.cutout ? [{ type: "image", src: p.cutout, x: p.cx ?? 640, y: p.cy ?? 860, w: p.cw ?? 420, h: p.ch ?? 420, shadow: SHADOW, rotate: p.crot ?? -8, z: 5 }] : []),
    { type: "line", x: M, y: 1080, w: span(2), weight: 4, color: t.accent },
    { type: "text", x: M, y: 1108, w: span(7), font: F.text, weight: 700, size: 30, lh: 1.3, color: t.ink, text: p.by, z: 4 },
  ];
}

/* ---------- I · Pasos numerados ---------- */
export function steps(p) {
  const t = THEMES[p.theme ?? "sage"];
  const out = [
    ...base(t, { grain: 0.14 }),
    kickerL(t, p.kicker),
    brand(t, t.ink, T),
    { type: "text", x: M, y: 168, w: span(p.cutout ? 8 : 12), h: 280, font: F.display, weight: 800, size: p.size ?? 96, lh: 0.95, tracking: -0.04, color: t.ink, text: p.title, accent: t.accent, z: 4 },
  ];
  if (p.cutout) out.push({ type: "image", src: p.cutout, x: p.cx ?? 690, y: p.cy ?? 120, w: p.cw ?? 340, h: p.ch ?? 340, shadow: SOFT, rotate: p.crot ?? -6, z: 5 });
  const top = 520, h = Math.floor((H - T - 80 - top) / p.steps.length);
  p.steps.forEach((s, i) => {
    const y = top + i * h;
    out.push({ type: "rect", x: M, y, w: span(12), h: h - 24, color: t.card, radius: 20, shadow: "0 1px 0 rgba(0,0,0,.06)", z: 2 });
    out.push({ type: "text", x: M + 32, y: y + 18, w: 160, font: F.display, weight: 800, size: 120, lh: 1, tracking: -0.05, color: t.accent, text: String(i + 1), z: 3 });
    out.push({ type: "text", x: M + 190, y: y + 34, w: span(12) - 230, font: F.display, weight: 800, size: 52, lh: 1.04, tracking: -0.02, color: t.ink, text: s.title, z: 3 });
    out.push({ type: "text", x: M + 190, y: y + 100, w: span(12) - 230, h: h - 130, font: F.text, weight: 600, size: 32, lh: 1.3, color: t.muted, text: s.text, z: 3 });
  });
  return out;
}

/* ---------- J · Pregunta + objeto a sangre ---------- */
export function question(p) {
  const t = THEMES[p.theme ?? "butter"];
  return [
    ...base(t, { grain: 0.18 }),
    kickerL(t, p.kicker),
    brand(t, t.ink, T),
    { type: "text", x: M, y: 168, w: span(12), h: 560, font: p.font ?? F.serif, weight: p.weight ?? 700, size: p.size ?? 128, lh: 0.98, tracking: -0.035, color: t.ink, text: p.question, accent: t.accent, z: 4 },
    { type: "image", src: p.cutout, x: p.cx ?? 420, y: p.cy ?? 700, w: p.cw ?? 760, h: p.ch ?? 760, shadow: SHADOW, rotate: p.crot ?? -10, z: 3 },
    { type: "text", x: M, y: 1040, w: span(5), h: 180, valign: "bottom", font: F.text, weight: 700, size: 30, lh: 1.3, color: t.ink, text: p.sub, z: 5 },
  ];
}

/* ---------- K · Mito vs realidad ---------- */
export function myth(p) {
  const t = THEMES[p.theme ?? "blush"];
  return [
    ...base(t, { grain: 0.16 }),
    kickerL(t, p.kicker),
    brand(t, t.ink, T),
    { type: "pill", x: M, y: 176, bg: t.ink, color: t.bg, text: "Mito", size: 26, upper: true, tracking: 0.08, z: 5 },
    { type: "text", x: M, y: 250, w: span(12), h: 230, font: F.display, weight: 700, size: 78, lh: 1, tracking: -0.03, color: t.muted, text: `~~${p.myth}~~`, accent: t.accent, z: 4 },
    { type: "image", src: p.cutout, x: p.cx ?? 560, y: p.cy ?? 440, w: p.cw ?? 470, h: p.ch ?? 470, shadow: SHADOW, rotate: p.crot ?? 8, z: 3 },
    { type: "pill", x: M, y: 640, bg: t.accent, color: "#fff", text: "Realidad", size: 26, upper: true, tracking: 0.08, z: 5 },
    { type: "text", x: M, y: 714, w: span(p.factW ?? 7), h: 420, font: F.display, weight: 800, size: p.size ?? 84, lh: 0.98, tracking: -0.035, color: t.ink, text: p.fact, accent: t.accent, z: 4 },
    { type: "text", x: M, y: H - T - 90, w: span(10), font: F.text, weight: 600, size: 27, lh: 1.3, color: t.muted, text: p.note, z: 4 },
  ];
}

/* ---------- L · Póster tipográfico ---------- */
export function poster(p) {
  const t = THEMES[p.theme ?? "ink"];
  return [
    ...base(t, { grain: 0.22 }),
    kickerL(t, p.kicker, T, M, t.ink),
    brand(t, t.ink, T),
    { type: "text", x: M - 6, y: snap(p.wordY ?? 220), w: span(12) + 6, h: p.wordH ?? 760, font: p.font ?? F.display, weight: p.weight ?? 800, size: p.size ?? 230, lh: p.lh ?? 0.86, tracking: p.tracking ?? -0.055, color: t.ink, text: p.word, accent: t.accent, italic: p.italic, z: 3 },
    ...(p.cutout ? [{ type: "image", src: p.cutout, x: p.cx ?? 600, y: p.cy ?? 720, w: p.cw ?? 400, h: p.ch ?? 400, shadow: SHADOW, rotate: p.crot ?? 0, z: 4 }] : []),
    { type: "line", x: M, y: H - T - 120, w: span(12), weight: 2, color: t.line },
    { type: "text", x: M, y: H - T - 92, w: span(8), font: F.text, weight: 600, size: 30, lh: 1.3, color: t.muted, text: p.sub, z: 4 },
  ];
}

/* ---------- Carrusel: lámina de contenido y cierre ---------- */
export function slideContent(p) {
  const t = THEMES[p.theme];
  const out = [...base(t, { grain: p.grain ?? 0.14, gridLines: p.gridLines ? t.ink + "0C" : undefined }), ...chrome(t, p)];
  out.push({ type: "text", x: M, y: 176, w: span(12), font: F.display, weight: 800, size: 260, lh: 0.8, tracking: -0.06, color: t.accent, text: p.big ?? String(p.i + 1), wrap: false, z: 2, opacity: p.bigOpacity ?? 1 });
  out.push({ type: "text", x: M, y: 420, w: span(p.titleCols ?? (p.cutout ? 8 : 11)), h: 320, font: F.display, weight: 800, size: p.size ?? 100, lh: 0.95, tracking: -0.045, color: t.ink, text: p.title, accent: t.accent, z: 4 });
  if (p.text) out.push({ type: "text", x: M, y: p.textY ?? 770, w: span(p.textCols ?? (p.cutout ? 6 : 10)), h: 250, font: F.text, weight: 600, size: p.textSize ?? 36, lh: 1.32, color: t.muted, text: p.text, z: 4 });
  if (p.doc) {
    // Documento o mensaje: el texto se vuelve un objeto (prompt, cita, ejemplo).
    const d = p.doc, y = d.y ?? 560, h = d.h ?? 400;
    out.push({ type: "rect", x: M, y, w: span(d.cols ?? 11), h, color: t.card === t.bg ? "#FFFFFF" : (d.bg ?? "#FFFFFF"), radius: d.bubble ? 32 : 14, border: `2px solid ${t.ink}`, shadow: d.bubble ? "0 18px 30px rgba(30,20,10,.14)" : `10px 10px 0 ${d.shade ?? t.ink}`, z: 4 });
    if (d.bubble) out.push({ type: "path", d: `M ${M + 90} ${y + h - 2} L ${M + 66} ${y + h + 52} L ${M + 150} ${y + h - 2}`, color: t.ink, fill: "#FFFFFF", weight: 2, z: 5 });
    if (d.bubble) out.push({ type: "rect", x: M + 91, y: y + h - 4, w: 58, h: 5, color: "#FFFFFF", z: 6 });
    out.push({ type: "text", x: M + 36, y: y + 28, w: span(8), font: F.mono, weight: 700, size: 22, upper: true, tracking: 0.08, color: d.labelColor ?? t.accent, text: d.label, wrap: false, z: 5 });
    out.push({ type: "text", x: M + 36, y: y + 76, w: span(d.cols ?? 11) - 72, h: h - 104, font: d.font ?? F.text, weight: d.weight ?? 600, size: d.size ?? 40, lh: 1.28, color: "#161514", text: d.text, accent: t.accent, mark: t.sticker, z: 5 });
  }
  if (p.bars) {
    const max = Math.max(...p.bars.map(b => b.v)), bw = 120, gap = 28, base = p.barsBase ?? 1000, top = p.barsTop ?? 640, x0 = p.barsX ?? M;
    p.bars.forEach((b, i) => {
      const h = Math.round((base - top) * b.v / max), x = x0 + i * (bw + gap);
      out.push({ type: "rect", x, y: base - h, w: bw, h, color: i === p.bars.length - 1 ? t.accent : t.ink + (i === 0 ? "33" : "66"), radius: 6, z: 4 });
      out.push({ type: "text", x: x - 20, y: base - h - 46, w: bw + 40, font: F.mono, weight: 700, size: 24, align: "center", color: t.ink, text: b.label, z: 5 });
      out.push({ type: "text", x: x - 20, y: base + 14, w: bw + 40, font: F.mono, weight: 700, size: 20, align: "center", upper: true, color: t.muted, text: b.x, z: 5 });
    });
    out.push({ type: "line", x: x0 - 12, y: base, w: p.bars.length * (bw + gap) + 12 - gap + 12, weight: 3, color: t.ink, z: 5 });
  }
  if (p.ring) {
    // Anillo de tiempo: arco de `ring.of` minutos sobre 60, centrado en el objeto.
    const { cx, cy, r, of } = p.ring, a = of / 60 * Math.PI * 2, x2 = cx + r * Math.sin(a), y2 = cy - r * Math.cos(a);
    out.push({ type: "path", d: `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`, color: t.ink + "26", weight: 34, z: 2 });
    out.push({ type: "path", d: `M ${cx} ${cy - r} A ${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`, color: t.accent, weight: 34, z: 2 });
    for (let m = 0; m < 60; m += 5) { const aa = m / 60 * Math.PI * 2; out.push({ type: "path", d: `M ${(cx + (r + 34) * Math.sin(aa)).toFixed(1)} ${(cy - (r + 34) * Math.cos(aa)).toFixed(1)} L ${(cx + (r + 50) * Math.sin(aa)).toFixed(1)} ${(cy - (r + 50) * Math.cos(aa)).toFixed(1)}`, color: t.ink + "88", weight: 3, z: 2 }); }
  }
  if (p.cutout) out.push({ type: "image", src: p.cutout, x: p.cx ?? 560, y: p.cy ?? 560, w: p.cw ?? 520, h: p.ch ?? 520, shadow: SHADOW, rotate: p.crot ?? 0, z: p.cz ?? 3 });
  if (p.card) {
    out.push({ type: "rect", x: M, y: 1040, w: span(12), h: 150, color: t.card, radius: 18, border: `2px solid ${t.ink}`, z: 4 });
    out.push({ type: "text", x: M + 32, y: 1062, w: span(12) - 64, h: 110, valign: "center", font: F.text, weight: 700, size: 30, lh: 1.3, color: t.ink, text: p.card, accent: t.accent, z: 5 });
  }
  if (p.sticker) out.push({ type: "pill", x: p.sx ?? col(7), y: p.sy ?? 230, bg: t.sticker, color: t.ink, text: p.sticker, rotate: -4, size: 28, z: 6 });
  return out;
}

export function slideEnd(p) {
  const t = THEMES[p.theme];
  const out = [...base(t, { grain: 0.14 }), ...chrome(t, p)];
  out.push({ type: "text", x: M, y: 190, w: span(12), h: 330, font: F.display, weight: 800, size: p.size ?? 104, lh: 0.94, tracking: -0.045, color: t.ink, text: p.title, accent: t.accent, z: 4 });
  if (p.cutout) out.push({ type: "image", src: p.cutout, x: p.cx ?? 300, y: p.cy ?? 520, w: p.cw ?? 480, h: p.ch ?? 480, shadow: SHADOW, rotate: p.crot ?? 0, z: 3 });
  (p.recap ?? []).forEach((r, i) => {
    out.push({ type: "pill", x: M, y: 580 + i * 104, bg: i === p.recap.length - 1 ? t.accent : t.card, color: i === p.recap.length - 1 ? "#fff" : t.ink, border: `2px solid ${t.ink}`, text: r, size: 34, radius: 14, pad: "18px 26px", z: 5 });
  });
  out.push({ type: "rect", x: M, y: H - T - 150, w: span(12), h: 126, color: t.ink, radius: 20, z: 5 });
  out.push({ type: "text", x: M + 36, y: H - T - 150, w: span(9), h: 126, valign: "center", font: F.display, weight: 800, size: 40, lh: 1.05, color: t.bg, text: p.cta, accent: t.bg.startsWith("#1") ? t.accent : t.sticker, z: 6 });
  out.push({ type: "text", x: col(9), y: H - T - 150, w: span(3) - 36, h: 126, valign: "center", align: "right", font: F.display, weight: 800, size: 64, color: t.bg.startsWith("#1") ? t.accent : t.sticker, text: p.ctaIcon ?? "↗", z: 6 });
  return out;
}
