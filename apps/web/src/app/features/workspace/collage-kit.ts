import type { SocialCanvasElement, SocialCanvasScene, SocialTextRun, SocialTextStyle } from '@polyedro/contracts';

/**
 * Piezas de collage para armar plantillas por capas: papel rasgado, cinta,
 * pegatinas, trama de puntos, garabatos, fotos con marco y recortes. Todo sale
 * como capas normales del lienzo (texto, formas, SVG e imágenes), así que la
 * persona puede mover, recolorear o borrar cada pieza.
 */
export type E = SocialCanvasElement;
type Opt = Partial<E>;

export const W = 1080;
export const H = 1350;

/* Paleta de imprenta: la misma de la app, más algunos tonos para variar. */
export const INK = '#15130f';
export const CREAM = '#f6efe0';
export const PAPER = '#fffdf7';
export const KRAFT = '#e6d5b4';
export const NEWS = '#ebe7de';
export const RED = '#e3392a';
export const YEL = '#f6c21c';
export const BLUE = '#2257d4';
export const GREEN = '#1d7a48';
export const PINK = '#f3a7ba';
export const SKY = '#a9d1f2';
export const MINT = '#bfe3cf';
export const ORANGE = '#ff7a2f';
export const LILAC = '#c9b8f0';
export const NIGHT = '#17140f';

export const POSTER = 'Anton';
export const SERIF = 'DM Serif Display';
export const ISERIF = 'Instrument Serif';
export const TYPE = 'Special Elite';
export const HAND = 'Caveat';
export const MONO = 'Share Tech Mono';
export const SANS = 'Space Grotesk Variable';
/* Fuentes de Google que se cargan al usarlas (ver ensureFonts). */
export const ROUND = 'Fredoka';
export const SCRIPT = 'Great Vibes';
export const MARKER = 'Permanent Marker';
export const SCRAWL = 'Gochi Hand';
export const BODONI = 'Bodoni Moda';
export const PLAYFAIR = 'Playfair Display';
export const BLACK = 'Archivo Black';

export const HARD = (offset = 8, color = INK) => ({ color, blur: 0, offsetX: offset, offsetY: offset });
export const SOFT = { color: 'rgba(24,18,10,0.28)', blur: 26, offsetX: 0, offsetY: 14 };

const uid = () => crypto.randomUUID();

/** Azar con semilla: la misma plantilla siempre sale con los mismos bordes. */
function rand(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const svgDoc = (w: number, h: number, body: string, viewBox = `0 0 ${w} ${h}`, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="${Math.round(h)}" viewBox="${viewBox}"${extra}>${body}</svg>`;

/** Contorno de papel rasgado a mano: bordes irregulares en los cuatro lados. */
export function tornPath(w: number, h: number, seed = 7, amp = 9) {
  const r = rand(seed);
  const a = Math.max(3, Math.min(amp, w * 0.05, h * 0.05));
  const step = () => 9 + r() * 15;
  const j = () => (r() - 0.5) * 1.8 * a;
  const p: string[] = [];
  for (let x = a; x < w - a; x += step()) p.push(`${x.toFixed(1)},${(a + j()).toFixed(1)}`);
  for (let y = a; y < h - a; y += step()) p.push(`${(w - a + j()).toFixed(1)},${y.toFixed(1)}`);
  for (let x = w - a; x > a; x -= step()) p.push(`${x.toFixed(1)},${(h - a + j()).toFixed(1)}`);
  for (let y = h - a; y > a; y -= step()) p.push(`${(a + j()).toFixed(1)},${y.toFixed(1)}`);
  return `M${p.join('L')}Z`;
}

/* ───────────── Capas básicas ───────────── */

export function txt(text: string, x: number, y: number, w: number, o: Opt = {}): E {
  const size = o.fontSize ?? 40;
  const lines = text.split('\n').length;
  return {
    id: uid(), type: 'text', role: 'custom', name: text.replace(/\n/g, ' ').slice(0, 28),
    x, y, width: w, height: Math.round(size * (o.lineHeight ?? 1.1) * lines + 10),
    fontFamily: SANS, fontSize: size, fill: INK, lineHeight: 1.1, ...o, text,
  };
}

export function rect(x: number, y: number, w: number, h: number, fill: string, o: Opt = {}): E {
  return { id: uid(), type: 'rect', role: 'custom', name: 'Forma', x, y, width: w, height: h, fill, ...o };
}

export function dot(x: number, y: number, d: number, fill: string, o: Opt = {}): E {
  return { id: uid(), type: 'circle', role: 'custom', name: 'Círculo', x, y, width: d, height: d, fill, ...o };
}

export function svgEl(name: string, svg: string, x: number, y: number, w: number, h: number, o: Opt = {}): E {
  return { id: uid(), type: 'svg', role: 'custom', name, svg, x, y, width: w, height: h, ...o };
}

export function img(path: string, x: number, y: number, w: number, h: number, o: Opt = {}): E {
  return { id: uid(), type: 'image', role: 'custom', name: 'Imagen', assetPath: path, x, y, width: w, height: h, imageFit: 'cover', ...o };
}

/** Estilos por tramos dentro de un mismo texto (p. ej. una palabra en serif roja). */
export function mix(text: string, parts: Array<[string, SocialTextStyle]>): SocialTextRun[] {
  const flat = Array.from(text.replace(/\n/g, ''));
  const runs: SocialTextRun[] = [];
  for (const [part, style] of parts) {
    const sub = Array.from(part.replace(/\n/g, ''));
    for (let i = 0; i + sub.length <= flat.length; i++) {
      if (sub.every((c, k) => flat[i + k] === c)) { runs.push({ start: i, end: i + sub.length, style }); break; }
    }
  }
  return runs.sort((a, b) => a.start - b.start);
}

/** Punto de un elemento girado: para que el texto siga a su papel cuando ambos rotan. */
export function at(x: number, y: number, dx: number, dy: number, deg: number) {
  const r = (deg * Math.PI) / 180;
  return { x: x + dx * Math.cos(r) - dy * Math.sin(r), y: y + dx * Math.sin(r) + dy * Math.cos(r) };
}

/* ───────────── Papel, cinta y texturas ───────────── */

export function torn(x: number, y: number, w: number, h: number, color: string, o: Opt & { seed?: number; fiber?: string } = {}): E {
  const { seed = Math.round(x * 7 + y * 3 + w), fiber = '#fbf6ea', ...rest } = o;
  const body = `<path d="${tornPath(w, h, seed)}" fill="${color}" stroke="${fiber}" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke"/>`;
  return svgEl('Papel rasgado', svgDoc(w, h, body), x, y, w, h, { shadow: { color: 'rgba(24,18,10,0.22)', blur: 10, offsetX: 2, offsetY: 5 }, ...rest });
}

export function tape(x: number, y: number, w: number, rot = -4, color = 'rgba(238,226,188,0.86)'): E {
  const h = 46;
  const left: string[] = [], right: string[] = [];
  for (let i = 0; i <= 6; i++) left.push(`${i % 2 ? 7 : 0},${((h / 6) * i).toFixed(1)}`);
  for (let i = 6; i >= 0; i--) right.push(`${w - (i % 2 ? 7 : 0)},${((h / 6) * i).toFixed(1)}`);
  const d = `M${left.join('L')}L${right.join('L')}Z`;
  const body = `<path d="${d}" fill="${color}"/><path d="M0,${h * 0.3}H${w}M0,${h * 0.72}H${w}" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>`;
  return svgEl('Cinta', svgDoc(w, h, body), x, y, w, h, { rotation: rot, opacity: 0.95, shadow: { color: 'rgba(24,18,10,0.16)', blur: 4, offsetX: 0, offsetY: 2 } });
}

export function halftone(x: number, y: number, w: number, h: number, color: string, o: Opt & { size?: number; gap?: number; fade?: boolean } = {}): E {
  const { size = 5, gap = 16, fade = true, ...rest } = o;
  const body = `<defs><pattern id="p" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="${gap / 2}" cy="${gap / 2}" r="${size}" fill="${color}"/></pattern>${fade ? `<radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="m"><rect width="${w}" height="${h}" fill="url(#g)"/></mask>` : ''}</defs><rect width="${w}" height="${h}" fill="url(#p)"${fade ? ' mask="url(#m)"' : ''}/>`;
  return svgEl('Trama de puntos', svgDoc(w, h, body), x, y, w, h, rest);
}

export function gridPaper(x: number, y: number, w: number, h: number, color = 'rgba(34,87,212,0.22)', step = 36, o: Opt = {}): E {
  const body = `<defs><pattern id="q" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><path d="M${step},0V${step}H0" fill="none" stroke="${color}" stroke-width="1.5"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#q)"/>`;
  return svgEl('Cuadrícula', svgDoc(w, h, body), x, y, w, h, o);
}

export function notebook(x: number, y: number, w: number, h: number, o: Opt & { line?: number; paper?: string } = {}): E {
  const { line = 58, paper = PAPER, ...rest } = o;
  let lines = '';
  for (let yy = line * 1.6; yy < h; yy += line) lines += `<path d="M0,${yy}H${w}" stroke="rgba(34,87,212,0.28)" stroke-width="2"/>`;
  const body = `<rect width="${w}" height="${h}" fill="${paper}"/>${lines}<path d="M${Math.min(110, w * 0.12)},0V${h}" stroke="rgba(227,57,42,0.55)" stroke-width="2.5"/>`;
  return svgEl('Hoja de libreta', svgDoc(w, h, body), x, y, w, h, { shadow: SOFT, ...rest });
}

/** Grano de papel para todo el fondo: va debajo de todo y no se puede elegir. */
export function grain(dark = false): E {
  const body = `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 ${dark ? 1 : 0}  0 0 0 0 ${dark ? 1 : 0}  0 0 0 0 ${dark ? 1 : 0}  0 0 0 0.5 0"/></filter><rect width="${W}" height="${H}" filter="url(#n)"/>`;
  return svgEl('Grano de papel', svgDoc(W, H, body), 0, 0, W, H, { role: 'template', locked: true, opacity: dark ? 0.12 : 0.22, blendMode: dark ? 'screen' : 'multiply' });
}

/* ───────────── Pegatinas y garabatos ───────────── */

export function burstPath(d: number, points = 16, inner = 0.8) {
  const c = d / 2, p: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? c * inner : c;
    const a = (Math.PI * i) / points - Math.PI / 2;
    p.push(`${(c + r * Math.cos(a)).toFixed(1)},${(c + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${p.join('L')}Z`;
}

export function burst(x: number, y: number, d: number, color: string, text: string, o: { ink?: string; rot?: number; size?: number; font?: string; points?: number; stroke?: string } = {}): E[] {
  const { ink = INK, rot = -10, size = d * 0.17, font = POSTER, points = 18, stroke = INK } = o;
  const body = `<path d="${burstPath(d - 6, points)}" transform="translate(3 3)" fill="${color}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/>`;
  const shape = svgEl('Pegatina', svgDoc(d, d, body), x, y, d, d, { rotation: rot });
  const lines = text.split('\n').length;
  const th = size * 1.02 * lines;
  const p = at(x, y, d * 0.14, (d - th) / 2, rot);
  return [shape, txt(text, p.x, p.y, d * 0.72, { fontFamily: font, fontSize: size, fill: ink, textAlign: 'center', lineHeight: 1.02, rotation: rot, anchor: shape.id, name: 'Texto pegatina' })];
}

const DOODLES: Record<string, { d: string; fill?: boolean }> = {
  underline: { d: 'M3 62 Q 50 38 97 58' },
  squiggle: { d: 'M2 55 C 12 20, 22 90, 34 52 S 54 18, 66 52 S 86 88, 98 46' },
  circle: { d: 'M52 9 C 82 7, 97 30, 95 53 C 92 81, 62 95, 40 92 C 14 88, 4 63, 8 40 C 12 17, 35 4, 64 12' },
  arrow: { d: 'M6 86 C 22 34, 58 20, 90 30 M 74 15 L 91 30 L 75 45' },
  'arrow-down': { d: 'M50 4 C 38 38, 64 60, 50 94 M 33 77 L 50 95 L 67 75' },
  'arrow-left': { d: 'M94 40 C 60 70, 40 20, 8 50 M 22 34 L 7 50 L 24 64' },
  loop: { d: 'M6 82 C 28 84, 30 44, 50 52 C 70 60, 58 86, 44 76 C 30 66, 62 30, 92 24 M 78 12 L 93 24 L 81 38' },
  sparkle: { d: 'M50 4 L58 42 L96 50 L58 58 L50 96 L42 58 L4 50 L42 42 Z', fill: true },
  star: { d: 'M50 5 L61 38 L96 38 L68 59 L79 93 L50 72 L21 93 L32 59 L4 38 L39 38 Z', fill: true },
  heart: { d: 'M50 88 C 10 60, 4 30, 28 17 C 42 10, 50 24, 50 31 C 50 24, 58 10, 72 17 C 96 30, 90 60, 50 88 Z', fill: true },
  crown: { d: 'M6 88 L14 26 L34 60 L50 12 L66 60 L86 26 L94 88' },
  check: { d: 'M10 56 L38 84 L92 14' },
  cross: { d: 'M14 14 L86 86 M86 14 L14 86' },
  rays: { d: 'M50 4 V22 M50 78 V96 M4 50 H22 M78 50 H96 M17 17 L30 30 M70 70 L83 83 M83 17 L70 30 M30 70 L17 83' },
  bracket: { d: 'M30 4 C 12 4, 14 46, 4 50 C 14 54, 12 96, 30 96' },
  zigzag: { d: 'M2 70 L14 30 L26 70 L38 30 L50 70 L62 30 L74 70 L86 30 L98 70' },
  plus: { d: 'M50 10 V90 M10 50 H90' },
  spiral: { d: 'M52 50 C 52 44, 60 44, 60 51 C 60 60, 46 62, 43 52 C 39 39, 58 32, 67 42 C 79 55, 66 74, 48 73 C 28 72, 22 50, 32 36 C 44 18, 76 20, 86 40' },
  'sparkle-line': { d: 'M50 6 C 53 36, 64 47, 94 50 C 64 53, 53 64, 50 94 C 47 64, 36 53, 6 50 C 36 47, 47 36, 50 6 Z' },
  'star-line': { d: 'M50 6 L61 38 L95 39 L68 59 L78 92 L50 72 L22 92 L32 59 L5 39 L39 38 Z' },
  'heart-line': { d: 'M50 86 C 12 60, 6 32, 28 19 C 41 12, 50 24, 50 31 C 50 24, 59 12, 72 19 C 94 32, 88 60, 50 86 Z' },
  swoosh: { d: 'M20 20 L36 44 M50 8 L52 38 M80 18 L66 42' },
  drops: { d: 'M30 10 C 18 30, 14 44, 26 50 C 38 54, 42 34, 30 10 Z M66 40 C 56 58, 54 70, 64 74 C 74 76, 78 60, 66 40 Z' },
  flower: { d: 'M50 50 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M50 40 C 38 10, 62 10, 50 40 M60 50 C 90 38, 90 62, 60 50 M50 60 C 62 90, 38 90, 50 60 M40 50 C 10 62, 10 38, 40 50' },
  cloud: { d: 'M22 72 C 6 72, 6 50, 22 50 C 20 30, 46 24, 52 40 C 58 24, 86 28, 80 50 C 96 52, 94 74, 78 72 Z' },
  scribble: { d: 'M6 70 L30 30 L22 76 L48 26 L40 80 L68 28 L60 78 L94 34' },
  'dashed-curve': { d: 'M4 90 C 20 40, 46 70, 52 46 C 58 22, 30 20, 40 40 C 52 64, 86 40, 96 8' },
  bow: { d: 'M50 46 C 30 20, 6 30, 14 52 C 20 66, 40 56, 50 46 C 60 56, 80 66, 86 52 C 94 30, 70 20, 50 46 Z M50 46 L36 90 M50 46 L64 90' },
  speech: { d: 'M14 16 H86 C 92 16, 94 20, 94 26 V62 C 94 68, 90 72, 84 72 H40 L22 90 L26 72 H16 C 10 72, 6 68, 6 62 V26 C 6 20, 10 16, 14 16 Z' },
  burstline: { d: 'M50 4 L57 30 L82 18 L70 43 L96 50 L70 57 L82 82 L57 70 L50 96 L43 70 L18 82 L30 57 L4 50 L30 43 L18 18 L43 30 Z' },
};

export const DOODLE_KINDS = () => Object.keys(DOODLES);
export function doodle(kind: keyof typeof DOODLES, x: number, y: number, w: number, h: number, color = INK, o: Opt & { width?: number; dash?: boolean } = {}): E {
  const { width = 5, dash = false, ...rest } = o;
  const def = DOODLES[kind]!;
  const body = def.fill
    ? `<path d="${def.d}" fill="${color}"/>`
    : `<path d="${def.d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"${dash ? ` stroke-dasharray="${width * 2.6} ${width * 2.2}"` : ''}/>`;
  return svgEl(`Garabato ${kind}`, svgDoc(w, h, body, '0 0 100 100', ' preserveAspectRatio="none"'), x, y, w, h, rest);
}

/* ───────────── Fotos y recortes ───────────── */

export function photo(path: string, x: number, y: number, w: number, h: number, o: Opt & { torn?: boolean; round?: boolean; seed?: number } = {}): E {
  const { torn: isTorn, round, seed = Math.round(x + y), ...rest } = o;
  const clip = isTorn
    ? svgDoc(w, h, `<path d="${tornPath(w, h, seed, 12)}" fill="#fff"/>`)
    : round ? svgDoc(w, h, `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" fill="#fff"/>`) : undefined;
  return img(path, x, y, w, h, { role: 'photo', name: 'Foto', ...(clip ? { clipSvg: clip } : {}), ...rest });
}

/** Foto instantánea: marco blanco con borde inferior ancho y pie escrito a mano. */
export function polaroid(path: string, x: number, y: number, w: number, h: number, o: { rot?: number; caption?: string; pad?: number; tapeOn?: boolean; filter?: E['imageFilter'] } = {}): E[] {
  const { rot = -3, caption, pad = 20, tapeOn = true, filter } = o;
  const bottom = caption ? 86 : pad;
  const frame = rect(x, y, w + pad * 2, h + pad + bottom, PAPER, { name: 'Marco de foto', rotation: rot, shadow: SOFT });
  const p = at(x, y, pad, pad, rot);
  const els: E[] = [frame, photo(path, p.x, p.y, w, h, { rotation: rot, ...(filter ? { imageFilter: filter } : {}) })];
  if (caption) {
    const c = at(x, y, pad, pad + h + 14, rot);
    els.push(txt(caption, c.x, c.y, w, { fontFamily: HAND, fontSize: 44, textAlign: 'center', rotation: rot, name: 'Pie de foto' }));
  }
  if (tapeOn) {
    const t = at(x, y, (w + pad * 2) / 2 - 80, -22, rot);
    els.push(tape(t.x, t.y, 160, rot - 5));
  }
  return els;
}

export function cutout(path: string, x: number, y: number, w: number, h: number, o: Opt & { border?: string } = {}): E {
  const { border, ...rest } = o;
  return img(path, x, y, w, h, {
    role: 'photo', name: 'Recorte', imageFit: 'contain', shadowPreset: 'studio-cutout',
    ...(border ? { dieCutBorder: { color: border, width: 10 } } : {}), ...rest,
  });
}

/* ───────────── Bloques compuestos ───────────── */

export function pill(x: number, y: number, w: number, h: number, fill: string, text: string, o: { ink?: string; font?: string; size?: number; stroke?: string; rot?: number } = {}): E[] {
  const { ink = INK, font = SANS, size = h * 0.42, stroke = INK, rot = 0 } = o;
  const shape = rect(x, y, w, h, fill, { radius: h / 2, stroke, strokeWidth: 3, rotation: rot, name: 'Etiqueta' });
  const p = at(x, y, 0, (h - size * 1.15) / 2, rot);
  return [shape, txt(text, p.x, p.y, w, { fontFamily: font, fontSize: size, fontWeight: 700, fill: ink, textAlign: 'center', rotation: rot, anchor: shape.id })];
}

export function sticky(x: number, y: number, w: number, h: number, color: string, text: string, o: { rot?: number; size?: number; ink?: string; font?: string } = {}): E[] {
  const { rot = -3, size = 46, ink = INK, font = HAND } = o;
  const note = rect(x, y, w, h, color, { rotation: rot, shadowPreset: 'sticky-note', name: 'Nota adhesiva' });
  const p = at(x, y, 26, 30, rot);
  return [note, txt(text, p.x, p.y, w - 52, { fontFamily: font, fontSize: size, fill: ink, rotation: rot, lineHeight: 1.05, anchor: note.id })];
}

/** Tarjeta de imprenta: borde de tinta y sombra dura. */
export function card(x: number, y: number, w: number, h: number, fill: string, o: Opt = {}): E {
  return rect(x, y, w, h, fill, { stroke: INK, strokeWidth: 4, shadow: HARD(10), name: 'Tarjeta', ...o });
}

export function scene(background: string, elements: E[], dark = false): SocialCanvasScene {
  return { version: 1, width: W, height: H, background, elements: [grain(dark), ...elements] };
}

/* ───────────── Estilo redes (fotos de fondo, stickers recortados, etiquetas) ───────────── */

/** Foto a sangre que cubre toda la lámina, con un velo oscuro opcional para que el texto se lea. */
export function bleed(path: string, o: { dim?: number; tint?: string; filter?: E['imageFilter']; inks?: [string, string] } = {}): E[] {
  const { dim = 0, tint = '#000000', filter, inks } = o;
  const photoEl = img(path, 0, 0, W, H, { role: 'photo', name: 'Foto de fondo', imageFit: 'cover', ...(filter ? { imageFilter: filter } : {}), ...(inks ? { duotoneColors: inks } : {}) });
  return dim > 0 ? [photoEl, rect(0, 0, W, H, tint, { opacity: dim, name: 'Velo' })] : [photoEl];
}

/** Recorte con borde blanco grueso, como un sticker de Canva o un recorte con tijera. */
export function sticker(path: string, x: number, y: number, w: number, h: number, o: Opt & { border?: string; edge?: number } = {}): E {
  const { border = '#ffffff', edge = 14, ...rest } = o;
  return img(path, x, y, w, h, {
    role: 'photo', name: 'Sticker', imageFit: 'contain', shadowPreset: 'studio-cutout',
    dieCutBorder: { color: border, width: edge }, ...rest,
  });
}

/** Etiqueta tipo burbuja de chat: el ancho se ajusta al texto. */
export function chip(text: string, x: number, y: number, o: { bg?: string; ink?: string; font?: string; size?: number; rot?: number; stroke?: string } = {}): E[] {
  const { bg = '#ffffff', ink = INK, font = SANS, size = 30, rot = 0, stroke } = o;
  const w = Math.round(text.length * size * 0.56 + size * 1.4), h = Math.round(size * 1.9);
  const shape = rect(x, y, w, h, bg, { radius: h / 2, rotation: rot, name: 'Etiqueta', ...(stroke ? { stroke, strokeWidth: 3 } : {}), shadow: { color: 'rgba(0,0,0,0.18)', blur: 14, offsetX: 0, offsetY: 6 } });
  const p = at(x, y, 0, (h - size * 1.2) / 2, rot);
  return [shape, txt(text, p.x, p.y, w, { fontFamily: font, fontSize: size, fontWeight: 600, fill: ink, textAlign: 'center', rotation: rot, anchor: shape.id })];
}

/** Letras de nota de rescate: cada letra en su propio papel, color y fuente. */
export function ransom(text: string, x: number, y: number, size: number, seed = 3): E[] {
  const r = rand(seed);
  const fonts = [POSTER, SERIF, TYPE, BLACK, BODONI, MARKER];
  const papers = [PAPER, YEL, PINK, SKY, '#111111', RED, MINT, CREAM];
  const out: E[] = [];
  let cx = x, cy = y;
  for (const ch of text) {
    if (ch === '\n') { cx = x; cy += size * 1.25; continue; }
    if (ch === ' ') { cx += size * 0.45; continue; }
    const paper = papers[Math.floor(r() * papers.length)]!;
    const ink = paper === '#111111' || paper === RED ? CREAM : INK;
    const w = size * (0.7 + r() * 0.25), h = size * (1.05 + r() * 0.2), rot = (r() - 0.5) * 14;
    const piece = rect(cx, cy + (r() - 0.5) * size * 0.15, w, h, paper, { rotation: rot, shadow: { color: 'rgba(0,0,0,0.25)', blur: 6, offsetX: 2, offsetY: 3 }, name: `Recorte ${ch}` });
    const p = at(piece.x, piece.y, 0, h * 0.08, rot);
    out.push(piece, txt(ch, p.x, p.y, w, { fontFamily: fonts[Math.floor(r() * fonts.length)]!, fontSize: size * 0.82, fontWeight: 700, fill: ink, textAlign: 'center', lineHeight: 1.1, rotation: rot, anchor: piece.id }));
    cx += w + size * 0.06;
  }
  return out;
}
