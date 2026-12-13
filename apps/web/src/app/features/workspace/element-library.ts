import {
  BLACK, BODONI, CREAM, INK, MARKER, MINT, MONO, PAPER, PINK, PLAYFAIR, POSTER, RED, ROUND, SANS, SCRAWL, SCRIPT, SERIF, SKY, TYPE, YEL,
  burst, chip, doodle, grain, gridPaper, halftone, mix, notebook, pill, ransom, rect, sticker, sticky, tape, torn, txt, type E,
} from './collage-kit';

/** Pieza de la biblioteca: se construye centrada en (cx, cy) con el color elegido. */
export type LibraryItem = { id: string; label: string; preview: string; build: (cx: number, cy: number, color: string) => E[] };
export type LibraryGroup = { id: string; label: string; hint: string; items: LibraryItem[]; tinted?: boolean };

const svgPreview = (e: E) => e.svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(e.svg) : '';
const T = '/ui/templates/';
const C = '/ui/collage/';

/** Desplaza un grupo de capas para que su caja quede centrada en (cx, cy). */
function centered(els: E[], cx: number, cy: number): E[] {
  const minX = Math.min(...els.map(e => e.x)), minY = Math.min(...els.map(e => e.y));
  const maxX = Math.max(...els.map(e => e.x + e.width)), maxY = Math.max(...els.map(e => e.y + e.height));
  const dx = cx - (minX + maxX) / 2, dy = cy - (minY + maxY) / 2;
  return els.map(e => ({ ...e, x: Math.round(e.x + dx), y: Math.round(e.y + dy) }));
}

const DOODLE_SET: Array<[string, string, number, number]> = [
  ['sparkle-line', 'Brillo', 160, 160], ['sparkle', 'Brillo lleno', 140, 140], ['star-line', 'Estrella', 160, 160], ['star', 'Estrella llena', 140, 140],
  ['heart-line', 'Corazón', 160, 150], ['heart', 'Corazón lleno', 140, 130], ['spiral', 'Espiral', 180, 180], ['cloud', 'Nube', 220, 150],
  ['flower', 'Flor', 160, 160], ['drops', 'Gotas', 160, 160], ['swoosh', 'Énfasis', 150, 130], ['rays', 'Rayos', 170, 170],
  ['squiggle', 'Onda', 260, 90], ['zigzag', 'Zigzag', 260, 80], ['scribble', 'Garabato', 240, 110], ['underline', 'Subrayado', 380, 60],
  ['circle', 'Círculo a mano', 360, 240], ['arrow', 'Flecha', 240, 170], ['arrow-down', 'Flecha abajo', 110, 220], ['loop', 'Flecha con lazo', 260, 160],
  ['dashed-curve', 'Camino punteado', 260, 300], ['crown', 'Corona', 180, 120], ['bow', 'Lazo', 180, 160], ['speech', 'Bocadillo', 280, 220],
  ['burstline', 'Estallido', 180, 180], ['check', 'Visto', 150, 130], ['cross', 'Tachón', 140, 140], ['bracket', 'Llave', 90, 260],
];

export const LIBRARY: LibraryGroup[] = [
  {
    id: 'doodles', label: 'Garabatos', hint: 'Trazos a mano. Elige el color arriba.', tinted: true,
    items: DOODLE_SET.map(([kind, label, w, h]) => ({
      id: 'd-' + kind, label,
      preview: svgPreview(doodle(kind, 0, 0, 80, 80 * h / w, INK, { width: 6, dash: kind === 'dashed-curve' })),
      build: (cx, cy, color) => [doodle(kind, cx - w / 2, cy - h / 2, w, h, color, { width: 6, dash: kind === 'dashed-curve' })],
    })),
  },
  {
    id: 'paper', label: 'Papel y cinta', hint: 'Fondos rasgados, notas y cuadernos.',
    items: [
      ...([['Rojo', RED], ['Amarillo', YEL], ['Rosa', PINK], ['Azul cielo', SKY], ['Menta', MINT], ['Crema', CREAM]] as const).map(([label, c], i) => ({
        id: 'torn-' + i, label: 'Papel ' + label.toLowerCase(), preview: svgPreview(torn(0, 0, 120, 90, c, { seed: 20 + i })),
        build: (cx: number, cy: number) => [torn(cx - 260, cy - 170, 520, 340, c, { seed: 20 + i, rotation: -2 })],
      })),
      { id: 'tape', label: 'Cinta adhesiva', preview: svgPreview(tape(0, 0, 120, 0)), build: (cx, cy) => [tape(cx - 110, cy - 22, 220, -6)] },
      { id: 'note', label: 'Nota adhesiva', preview: svgPreview(torn(0, 0, 100, 100, YEL, { seed: 3 })), build: (cx, cy) => sticky(cx - 170, cy - 150, 340, 300, YEL, 'Escribe aquí', { rot: -3 }) },
      { id: 'notebook', label: 'Hoja de cuaderno', preview: svgPreview(notebook(0, 0, 90, 110)), build: (cx, cy) => [notebook(cx - 330, cy - 420, 660, 840, { rotation: -1 })] },
      { id: 'grid', label: 'Papel cuadriculado', preview: svgPreview(gridPaper(0, 0, 100, 100, 'rgba(34,87,212,0.4)', 14)), build: (cx, cy) => [gridPaper(cx - 360, cy - 360, 720, 720)] },
    ],
  },
  {
    id: 'labels', label: 'Etiquetas', hint: 'Burbujas, pegatinas y sellos con texto.',
    items: [
      { id: 'chip-white', label: 'Burbuja blanca', preview: '', build: (cx, cy) => centered(chip('amante del café ☕', 0, 0, { size: 34 }), cx, cy) },
      { id: 'chip-pink', label: 'Burbuja rosa', preview: '', build: (cx, cy) => centered(chip('NUEVO', 0, 0, { bg: '#ffb3d6', size: 40, rot: -4 }), cx, cy) },
      { id: 'pill-ink', label: 'Píldora con borde', preview: '', build: (cx, cy) => pill(cx - 170, cy - 40, 340, 80, PAPER, 'ETIQUETA', { font: POSTER, size: 40 }) },
      { id: 'burst-yel', label: 'Pegatina estallido', preview: '', build: (cx, cy) => burst(cx - 130, cy - 130, 260, YEL, '¡NUEVO!', { size: 52, rot: -10 }) },
      { id: 'burst-red', label: 'Pegatina roja', preview: '', build: (cx, cy) => burst(cx - 130, cy - 130, 260, RED, '-30%', { ink: CREAM, size: 70, rot: 8 }) },
      { id: 'stamp', label: 'Sello', preview: '', build: (cx, cy) => {
        const box = rect(cx - 170, cy - 55, 340, 110, 'rgba(0,0,0,0)', { stroke: RED, strokeWidth: 8, radius: 8, rotation: -8, name: 'Sello' });
        return [box, txt('APROBADO', cx - 170, cy - 30, 340, { fontFamily: POSTER, fontSize: 64, fill: RED, textAlign: 'center', rotation: -8, anchor: box.id })];
      } },
    ],
  },
  {
    id: 'cutouts', label: 'Recortes', hint: 'Personas y objetos con borde blanco, listos para pegar.',
    items: ([
      ['cv-woman-smile', 'Mujer sonriendo', 0.54], ['cv-woman-chin', 'Mujer pensando', 0.45], ['cv-woman-coffee', 'Mujer con café', 0.51], ['cv-man-laptop', 'Chico con portátil', 0.66],
      ['cv-hand-coffee', 'Mano con café', 1.01], ['cv-hand-phone', 'Mano con móvil', 0.51], ['cv-laptop', 'Portátil', 1.33], ['cv-headphones', 'Audífonos', 0.8],
      ['cv-robot', 'Robot', 0.71], ['cv-chip', 'Chip', 1.22], ['cv-vr', 'Visor VR', 1.41], ['cv-camera', 'Cámara', 1.48],
      ['cv-cassette', 'Casete', 1.46], ['cv-tv', 'Tele retro', 0.86], ['cv-phone-rotary', 'Teléfono', 1.39], ['cut-sneaker', 'Zapatilla', 2.17],
      ['cut-bottle', 'Botella', 0.35], ['cut-flower', 'Margarita', 0.55], ['cut-rocket', 'Cohete', 0.57], ['cut-trophy', 'Trofeo', 0.91],
    ] as const).map(([file, label, ratio]) => ({
      id: file, label, preview: T + file + '.webp',
      build: (cx: number, cy: number) => {
        const h = ratio < 1 ? 620 : Math.round(560 / ratio), w = Math.round(h * ratio);
        return [sticker(T + file + '.webp', cx - w / 2, cy - h / 2, w, h, { name: label })];
      },
    })),
  },
  {
    id: 'collage', label: 'Collage de imprenta', hint: 'Piezas en trama de puntos y grabado.',
    items: ([['eye', 'Ojo', 1.39], ['hand', 'Mano', 1.36], ['statue', 'Estatua', 0.68], ['megaphone', 'Megáfono', 1.05], ['bulb', 'Bombilla', 0.77], ['camera', 'Cámara vieja', 1.61], ['scissors', 'Tijeras', 1.75], ['pencil', 'Lápiz', 1.05], ['spring', 'Muelle', 0.72], ['ball', 'Esfera', 0.98], ['clip', 'Clip', 0.36], ['star', 'Estrella', 1]] as const)
      .map(([file, label, ratio]) => ({
        id: 'c-' + file, label, preview: C + file + '.webp',
        build: (cx: number, cy: number) => {
          const h = ratio < 1 ? 440 : Math.round(440 / ratio), w = Math.round(h * ratio);
          return [{ ...sticker(C + file + '.webp', cx - w / 2, cy - h / 2, w, h, { name: label }), dieCutBorder: undefined }];
        },
      })),
  },
  {
    id: 'textures', label: 'Texturas', hint: 'Capas que cubren la lámina para darle acabado impreso.',
    items: [
      { id: 'grain', label: 'Grano de papel', preview: '', build: () => [{ ...grain(false), locked: false, name: 'Grano de papel' }] },
      { id: 'grain-dark', label: 'Grano para fondo oscuro', preview: '', build: () => [{ ...grain(true), locked: false, name: 'Grano claro' }] },
      { id: 'halftone', label: 'Trama de puntos', preview: svgPreview(halftone(0, 0, 100, 100, INK, { size: 4, gap: 12 })), build: (cx, cy) => [halftone(cx - 360, cy - 360, 720, 720, 'rgba(21,19,15,0.3)', { size: 7, gap: 20 })] },
      { id: 'halftone-pink', label: 'Trama rosa', preview: svgPreview(halftone(0, 0, 100, 100, '#ff48b0', { size: 4, gap: 12 })), build: (cx, cy) => [halftone(cx - 360, cy - 360, 720, 720, 'rgba(255,72,176,0.45)', { size: 7, gap: 20 })] },
    ],
  },
];

/** Combinaciones de texto: dos o tres capas de tipografía que ya funcionan juntas. */
export const TEXT_COMBOS: Array<{ id: string; label: string; sample: string; font: string; build: (cx: number, cy: number) => E[] }> = [
  { id: 'redes', label: 'Redes (redonda)', sample: 'CONOCE A TU', font: ROUND, build: (cx, cy) => [
    txt('CONOCE A TU', cx - 450, cy - 150, 900, { fontFamily: ROUND, fontWeight: 600, fontSize: 64, fill: '#ffffff', textAlign: 'center', charSpacing: 40 }),
    txt('ESTILISTA', cx - 500, cy - 80, 1000, { role: 'heading', fontFamily: ROUND, fontWeight: 700, fontSize: 150, fill: '#ffb3d6', textAlign: 'center' }),
    txt('DE CONFIANZA', cx - 450, cy + 80, 900, { fontFamily: ROUND, fontWeight: 600, fontSize: 64, fill: '#ffffff', textAlign: 'center', charSpacing: 40 }),
  ] },
  { id: 'elegante', label: 'Elegante', sample: 'Tendencias', font: SCRIPT, build: (cx, cy) => [
    txt('Tendencias de', cx - 420, cy - 200, 840, { fontFamily: SCRIPT, fontSize: 110, fill: '#ffb3d6' }),
    txt('REDES', cx - 420, cy - 70, 840, { role: 'heading', fontFamily: PLAYFAIR, fontSize: 200, fill: INK, lineHeight: 1 }),
    txt('para este mes', cx - 120, cy + 130, 560, { fontFamily: SCRIPT, fontSize: 70, fill: INK, rotation: -4 }),
  ] },
  { id: 'cartel', label: 'Cartel con sombra', sample: 'NUEVO', font: POSTER, build: (cx, cy) => [
    txt('NUEVO', cx - 480, cy - 150, 960, { name: 'Sombra del titular', fontFamily: POSTER, fontSize: 300, fill: RED, textAlign: 'center', lineHeight: 1 }),
    txt('NUEVO', cx - 468, cy - 162, 960, { role: 'heading', fontFamily: POSTER, fontSize: 300, fill: PAPER, textAlign: 'center', lineHeight: 1, textStroke: { color: INK, width: 6 } }),
  ] },
  { id: 'riso', label: 'Risografía', sample: 'Atelier', font: BODONI, build: (cx, cy) => [
    txt('Buena\nComida', cx - 420, cy - 200, 600, { role: 'heading', fontFamily: BODONI, fontWeight: 700, fontSize: 130, fill: '#ff48b0', lineHeight: 0.9 }),
    txt('MERCADO\nCULTURA\nMÚSICA', cx + 220, cy - 200, 220, { fontFamily: SANS, fontWeight: 700, fontSize: 26, fill: '#ff48b0', textAlign: 'right', lineHeight: 1.3, charSpacing: 60 }),
  ] },
  { id: 'tech', label: 'Tecnología', sample: '> para devs', font: BLACK, build: (cx, cy) => {
    const t = '5 ATAJOS QUE NADIE TE CONTÓ';
    return [
      txt('> para devs', cx - 450, cy - 170, 600, { fontFamily: MONO, fontSize: 34, fill: '#7b5cff' }),
      txt(t, cx - 450, cy - 110, 900, { role: 'heading', fontFamily: BLACK, fontSize: 96, fill: INK, lineHeight: 1.02, textStyles: mix(t, [['NADIE', { textBackgroundColor: '#c8ff3d' }]]) }),
    ];
  } },
  { id: 'a-mano', label: 'Escrito a mano', sample: 'Hola soy…', font: SCRAWL, build: (cx, cy) => [
    txt('HOLA SOY\nEMILIA', cx - 320, cy - 130, 640, { role: 'heading', fontFamily: SCRAWL, fontSize: 120, fill: INK, textAlign: 'center', lineHeight: 0.95 }),
    doodle('underline', cx - 200, cy + 120, 400, 50, '#ff48b0', { width: 6 }),
  ] },
  { id: 'editorial', label: 'Editorial', sample: 'Diccionario', font: SERIF, build: (cx, cy) => [
    txt('DICCIONARIO PARA HUMANOS', cx - 450, cy - 200, 900, { fontFamily: MONO, fontSize: 28, fill: RED, charSpacing: 120 }),
    txt('Una idea sin constancia es un cohete sin combustible.', cx - 450, cy - 140, 900, { role: 'heading', fontFamily: SERIF, fontSize: 80, lineHeight: 1.04, textStyles: mix('Una idea sin constancia es un cohete sin combustible.', [['sin combustible', { fontStyle: 'italic', fill: RED }]]) }),
  ] },
  { id: 'maquina', label: 'Máquina de escribir', sample: 'Nota a máquina', font: TYPE, build: (cx, cy) => [
    txt('No necesitas publicar todos los días.\nNecesitas publicar algo que valga la pena guardar.', cx - 400, cy - 90, 800, { role: 'body', fontFamily: TYPE, fontSize: 40, lineHeight: 1.4 }),
  ] },
  { id: 'rescate', label: 'Nota de rescate', sample: 'RECORTES', font: MARKER, build: (cx, cy) => centered(ransom('¡HOLA!', 0, 0, 110, 5), cx, cy) },
  { id: 'rotulador', label: 'Rotulador', sample: 'Ruido. Textura.', font: MARKER, build: (cx, cy) => [
    txt('RUIDO.\nTEXTURA.\nFRICCIÓN.', cx - 260, cy - 160, 520, { role: 'heading', fontFamily: MARKER, fontSize: 80, fill: INK, rotation: -5, lineHeight: 1.05 }),
  ] },
];

