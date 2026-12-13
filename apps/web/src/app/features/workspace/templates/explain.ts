import type { CollageTemplate } from '../collage-templates';
import {
  BLUE, CREAM, GREEN, HAND, INK, LILAC, MINT, MONO, NEWS, NIGHT, ORANGE, PAPER, PINK, POSTER, RED, SANS, SERIF, SKY, TYPE, YEL,
  HARD, SOFT, at, burst, card, cutout, doodle, dot, gridPaper, halftone, mix, notebook, pill, rect, scene, sticky, svgEl, tape, torn, txt, type E,
} from '../collage-kit';

const T = '/ui/templates/';
const C = '/ui/collage/';

/** Sello de goma: marco de tinta girado con una palabra dentro. */
function stamp(x: number, y: number, w: number, word: string, color: string, rot = -8): E[] {
  const h = 96;
  const box = rect(x, y, w, h, 'rgba(0,0,0,0)', { stroke: color, strokeWidth: 7, radius: 6, rotation: rot, name: 'Sello' });
  const p = at(x, y, 0, 16, rot);
  return [box, txt(word, p.x, p.y, w, { fontFamily: POSTER, fontSize: 60, fill: color, textAlign: 'center', rotation: rot, anchor: box.id })];
}

function dashedBox(x: number, y: number, w: number, h: number, color: string, o: Partial<E> = {}): E {
  const body = `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="18" fill="none" stroke="${color}" stroke-width="4" stroke-dasharray="16 12" stroke-linecap="round"/>`;
  return svgEl('Recuadro de tiza', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`, x, y, w, h, o);
}

function receipt(x: number, y: number, w: number, h: number): E {
  const z = 14, n = Math.round(w / 28);
  let top = `M0,${z}`, bottom = '';
  for (let i = 0; i <= n; i++) top += `L${((w / n) * i).toFixed(1)},${i % 2 ? 0 : z}`;
  for (let i = n; i >= 0; i--) bottom += `L${((w / n) * i).toFixed(1)},${h - (i % 2 ? 0 : z)}`;
  const body = `<path d="${top}L${w},${h - z}${bottom}Z" fill="#fffef9"/>`;
  return svgEl('Ticket', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`, x, y, w, h, { shadow: SOFT });
}

function barcode(x: number, y: number, w: number, h: number): E {
  let bars = '', cx = 0, i = 0;
  while (cx < w) { const bw = [3, 6, 2, 8, 4][i % 5]!; if (i % 2 === 0) bars += `<rect x="${cx}" y="0" width="${bw}" height="${h}" fill="${INK}"/>`; cx += bw + 3; i++; }
  return svgEl('Código de barras', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bars}</svg>`, x, y, w, h);
}

/** Explicar un tema: definiciones, pasos, mitos, glosarios y resúmenes. */
export const EXPLAIN_TEMPLATES: CollageTemplate[] = [
  {
    id: 'ex-definicion', category: 'explica', name: '¿Qué es…? (diccionario)', detail: 'Palabra enorme en serif, pronunciación y definición sin jerga', tags: ['definición', 'concepto', 'qué es', 'glosario'],
    build: () => scene('#f7f1e3', [
      txt('DICCIONARIO PARA HUMANOS · Nº 03', 72, 76, 800, { role: 'kicker', fontFamily: MONO, fontSize: 28, charSpacing: 120, fill: RED }),
      doodle('circle', 40, 120, 560, 360, RED, { width: 6, opacity: 0.85 }),
      txt('API', 80, 130, 600, { role: 'heading', fontFamily: SERIF, fontSize: 300, lineHeight: 1 }),
      cutout(T + 'cut-magnifier.webp', 660, 110, 360, 360, { rotation: -14 }),
      txt('/ a · pe · i /     sustantivo', 76, 500, 900, { fontFamily: TYPE, fontSize: 38, fill: RED }),
      rect(72, 572, 936, 4, INK, { name: 'Filete' }),
      txt('Un mesero entre dos programas: lleva tu pedido a la cocina y te trae la respuesta.', 72, 610, 900, {
        role: 'body', fontFamily: SERIF, fontSize: 62, lineHeight: 1.08,
        textStyles: mix('Un mesero entre dos programas: lleva tu pedido a la cocina y te trae la respuesta.', [['mesero', { fontStyle: 'italic', fill: RED }]]),
      }),
      ...sticky(80, 940, 560, 300, YEL, 'Ej.: la app del clima le pregunta a una API si va a llover.', { rot: -2, size: 50 }),
      ...burst(720, 960, 270, BLUE, 'SIN\nJERGA', { ink: CREAM, rot: 10, size: 58 }),
    ]),
  },
  {
    id: 'ex-pasos', category: 'explica', name: 'Escalera de 3 pasos', detail: 'Papeles de colores que bajan en diagonal con números grandes', tags: ['pasos', 'proceso', 'cómo hacerlo', 'tutorial'],
    build: () => {
      const steps = [
        [70, 380, YEL, -2, 'Elige una sola idea', 'La que resolverías en un café con un amigo.'],
        [300, 690, PINK, 1.5, 'Escríbela en grande', 'Si cabe en una frase, ya tienes el titular.'],
        [520, 1000, SKY, -1, 'Muéstrala con algo real', 'Una foto, un dato o un ejemplo tuyo.'],
      ] as const;
      return scene('#efe6d2', [
        txt('CÓMO HACERLO\nEN 3 PASOS', 72, 70, 940, {
          role: 'heading', fontFamily: POSTER, fontSize: 128, lineHeight: 0.9,
          textStyles: mix('CÓMO HACERLO\nEN 3 PASOS', [['EN 3 PASOS', { fill: RED }]]),
        }),
        ...steps.flatMap(([x, y, c, r, t, b], i) => {
          const n = at(x, y, 30, 24, r), title = at(x, y, 170, 44, r), body = at(x, y, 170, 172, r);
          return [
            torn(x, y, 520, 290, c, { rotation: r, seed: 40 + i }),
            txt(String(i + 1), n.x, n.y, 130, { fontFamily: POSTER, fontSize: 190, lineHeight: 1, rotation: r, name: `Número ${i + 1}` }),
            txt(t, title.x, title.y, 310, { fontFamily: SERIF, fontSize: 52, lineHeight: 1, rotation: r, name: `Paso ${i + 1}` }),
            txt(b, body.x, body.y, 310, { fontFamily: SANS, fontSize: 31, lineHeight: 1.25, rotation: r, name: `Detalle ${i + 1}` }),
          ];
        }),
        doodle('arrow', 600, 560, 170, 140, INK, { rotation: 30 }),
        doodle('arrow', 830, 870, 150, 130, INK, { rotation: 40 }),
        cutout(T + 'cut-rocket.webp', 80, 940, 230, 400, { rotation: -12 }),
      ]);
    },
  },
  {
    id: 'ex-mito', category: 'explica', name: 'Mito vs realidad', detail: 'Dos fichas con sello rojo y verde, tachón y visto bueno', tags: ['mito', 'realidad', 'creencias', 'contraste'],
    build: () => scene(NEWS, [
      txt('MITO vs REALIDAD', 60, 80, 960, {
        role: 'heading', fontFamily: POSTER, fontSize: 132, textAlign: 'center', lineHeight: 0.95,
        textStyles: mix('MITO vs REALIDAD', [['vs', { fontFamily: SERIF, fontStyle: 'italic', fill: RED }]]),
      }),
      card(80, 300, 920, 420, PAPER, { rotation: -1 }),
      ...stamp(120, 330, 250, 'MITO', RED, -7),
      txt('Necesitas miles de seguidores para empezar a vender.', 130, 470, 640, { role: 'body', fontFamily: SERIF, fontSize: 56, lineHeight: 1.05, rotation: -1 }),
      doodle('cross', 800, 470, 150, 150, RED, { width: 10 }),
      card(80, 790, 920, 420, MINT, { rotation: 1 }),
      ...stamp(130, 815, 360, 'REALIDAD', GREEN, 6),
      txt('Con 300 personas que confían en ti ya puedes vender.', 130, 960, 640, { role: 'body', fontFamily: SERIF, fontSize: 56, lineHeight: 1.05, rotation: 1 }),
      doodle('check', 790, 950, 170, 150, GREEN, { width: 11 }),
      txt('desliza para ver por qué →', 300, 1250, 700, { fontFamily: HAND, fontSize: 48, textAlign: 'right' }),
    ]),
  },
  {
    id: 'ex-glosario', category: 'explica', name: 'Glosario en fichas', detail: 'Cuatro fichas de cartulina pegadas sobre azul', tags: ['glosario', 'términos', 'vocabulario', 'fichas'],
    build: () => {
      const words = [
        [70, 420, -2, 'ROI', 'Lo que ganas por cada peso que inviertes.'],
        [560, 400, 2, 'Lead', 'Alguien que dejó sus datos porque le interesas.'],
        [70, 860, 1.5, 'Embudo', 'El camino desde conocerte hasta comprarte.'],
        [560, 850, -1.5, 'Alcance', 'Cuántas personas vieron tu publicación.'],
      ] as const;
      return scene(BLUE, [
        halftone(600, -100, 600, 500, 'rgba(255,255,255,0.22)', { size: 6, gap: 18 }),
        txt('GLOSARIO\nSIN DRAMA', 70, 60, 700, { role: 'heading', fontFamily: POSTER, fontSize: 140, fill: CREAM, lineHeight: 0.88 }),
        txt('4 palabras que vas a oír en cada reunión', 74, 330, 800, { role: 'body', fontFamily: TYPE, fontSize: 34, fill: YEL }),
        ...words.flatMap(([x, y, r, w, d], i) => {
          const word = at(x, y, 34, 26, r), line = at(x, y, 0, 112, r), def = at(x, y, 34, 140, r), tp = at(x, y, 150, -22, r);
          return [
            rect(x, y, 450, 380, PAPER, { rotation: r, shadow: SOFT, name: `Ficha ${i + 1}` }),
            rect(line.x, line.y, 450, 4, RED, { rotation: r, name: 'Línea roja' }),
            txt(w, word.x, word.y, 390, { fontFamily: SERIF, fontSize: 72, rotation: r, name: `Término ${i + 1}` }),
            txt(d, def.x, def.y, 380, { fontFamily: SANS, fontSize: 34, lineHeight: 1.25, rotation: r, name: `Definición ${i + 1}` }),
            tape(tp.x, tp.y, 150, r - 4),
          ];
        }),
      ]);
    },
  },
  {
    id: 'ex-dato', category: 'explica', name: 'Dato que sorprende', detail: 'Cifra gigante con sombra de imprenta y fuente al pie', tags: ['dato', 'estadística', 'cifra', 'número'],
    build: () => scene(LILAC, [
      halftone(500, 650, 700, 700, 'rgba(21,19,15,0.3)', { size: 7, gap: 20 }),
      txt('DATO QUE SORPRENDE', 80, 90, 700, { role: 'kicker', fontFamily: MONO, fontSize: 32, charSpacing: 140 }),
      txt('73%', 98, 168, 960, { name: 'Sombra de la cifra', fontFamily: POSTER, fontSize: 440, fill: INK, lineHeight: 1 }),
      txt('73%', 80, 150, 960, { role: 'heading', fontFamily: POSTER, fontSize: 440, fill: RED, lineHeight: 1, textStroke: { color: INK, width: 6 } }),
      txt('de la gente decide si sigue leyendo en los primeros 3 segundos.', 80, 680, 900, {
        role: 'body', fontFamily: SERIF, fontSize: 68, lineHeight: 1.05,
        textStyles: mix('de la gente decide si sigue leyendo en los primeros 3 segundos.', [['3 segundos', { fontStyle: 'italic', fill: RED }]]),
      }),
      cutout(C + 'eye.webp', 690, 960, 330, 237, { rotation: 8, shadowPreset: 'sticky-note' }),
      txt('Fuente: cambia esto por tu fuente real.', 80, 1220, 600, { fontFamily: TYPE, fontSize: 28 }),
    ]),
  },
  {
    id: 'ex-pizarra', category: 'explica', name: 'Chuleta de pizarra', detail: 'Pizarra verde con tiza, recuadros discontinuos y atajos', tags: ['chuleta', 'atajos', 'resumen', 'pizarra'],
    build: () => {
      const keys = [['⌘ C', 'copiar'], ['⌘ V', 'pegar'], ['⌘ Z', 'deshacer'], ['⌘ ⇧ 4', 'captura']] as const;
      return scene('#22392b', [
        txt('Chuleta:', 70, 60, 600, { role: 'kicker', fontFamily: HAND, fontSize: 90, fill: YEL }),
        txt('atajos que te\nahorran horas', 70, 150, 900, { role: 'heading', fontFamily: HAND, fontSize: 130, fill: CREAM, lineHeight: 0.92 }),
        doodle('underline', 80, 400, 560, 50, CREAM, { width: 5 }),
        ...keys.flatMap(([k, l], i) => {
          const x = 70 + (i % 2) * 480, y = 500 + Math.floor(i / 2) * 330;
          return [
            dashedBox(x, y, 450, 290, 'rgba(246,239,224,0.75)'),
            txt(k, x + 30, y + 46, 400, { fontFamily: MONO, fontSize: 84, fill: YEL, name: `Atajo ${i + 1}` }),
            txt(l, x + 30, y + 170, 400, { fontFamily: HAND, fontSize: 70, fill: CREAM, name: `Acción ${i + 1}` }),
          ];
        }),
        doodle('star', 940, 80, 80, 80, YEL),
        doodle('sparkle', 880, 200, 50, 50, CREAM),
        txt('guárdala y pégala junto a tu pantalla', 70, 1200, 900, { fontFamily: HAND, fontSize: 54, fill: CREAM }),
      ], true);
    },
  },
  {
    id: 'ex-haz', category: 'explica', name: 'Haz esto / no esto', detail: 'Dos columnas en verde y rosa con vistos y tachones', tags: ['hacer', 'evitar', 'buenas prácticas', 'errores'],
    build: () => {
      const yes = ['Un número concreto', 'Un beneficio claro', 'Palabras de tu cliente'];
      const no = ['Jerga técnica', 'Títulos de 3 líneas', 'Clickbait vacío'];
      return scene(PAPER, [
        txt('TÍTULOS QUE SE LEEN:', 70, 70, 940, { role: 'kicker', fontFamily: TYPE, fontSize: 40 }),
        txt('HAZ ESTO,\nNO ESTO', 70, 130, 940, {
          role: 'heading', fontFamily: POSTER, fontSize: 150, lineHeight: 0.88,
          textStyles: mix('HAZ ESTO,\nNO ESTO', [['NO ESTO', { fill: RED }]]),
        }),
        rect(0, 470, 540, 880, MINT, { name: 'Columna sí' }),
        rect(540, 470, 540, 880, PINK, { name: 'Columna no' }),
        rect(538, 470, 4, 880, INK, { name: 'Divisor' }),
        ...pill(60, 430, 200, 80, GREEN, 'SÍ', { ink: CREAM, font: POSTER, size: 46, rot: -4 }),
        ...pill(600, 430, 200, 80, RED, 'NO', { ink: CREAM, font: POSTER, size: 46, rot: 4 }),
        ...yes.flatMap((t, i) => [
          doodle('check', 60, 600 + i * 220, 80, 70, GREEN, { width: 9 }),
          txt(t, 160, 600 + i * 220, 340, { role: 'body', fontFamily: SERIF, fontSize: 50, lineHeight: 1.02, name: `Sí ${i + 1}` }),
        ]),
        ...no.flatMap((t, i) => [
          doodle('cross', 600, 605 + i * 220, 64, 64, RED, { width: 9 }),
          txt(t, 690, 600 + i * 220, 340, { fontFamily: SERIF, fontSize: 50, lineHeight: 1.02, name: `No ${i + 1}` }),
        ]),
      ]);
    },
  },
  {
    id: 'ex-faq', category: 'explica', name: 'Pregunta frecuente', detail: 'P y R gigantes con recorte que señala la respuesta', tags: ['faq', 'pregunta', 'respuesta', 'dudas'],
    build: () => scene(SKY, [
      gridPaper(0, 0, 1080, 1350, 'rgba(21,19,15,0.1)', 54),
      txt('P:', 60, 60, 240, { name: 'P', fontFamily: POSTER, fontSize: 250, fill: RED, lineHeight: 1 }),
      txt('¿Cuánto tarda en verse algún resultado?', 300, 100, 720, { role: 'heading', fontFamily: SERIF, fontSize: 80, lineHeight: 1.02 }),
      doodle('zigzag', 70, 470, 940, 30, INK, { width: 4, opacity: 0.6 }),
      txt('R:', 60, 540, 240, { name: 'R', fontFamily: POSTER, fontSize: 250, fill: BLUE, lineHeight: 1 }),
      txt('Entre 8 y 12 semanas publicando con constancia. Lo que más acelera: responder cada comentario.', 300, 580, 470, { role: 'body', fontFamily: SANS, fontSize: 44, lineHeight: 1.25, fontWeight: 500 }),
      cutout(T + 'cut-woman.webp', 700, 760, 360, 553, { rotation: -4 }),
      ...sticky(80, 1060, 340, 200, YEL, 'Duda 4 de 10', { rot: -4, size: 54 }),
    ]),
  },
  {
    id: 'ex-tabla', category: 'explica', name: 'Tabla comparativa', detail: 'Tabla de imprenta con vistos verdes y tachones rojos', tags: ['comparar', 'tabla', 'opciones', 'versus'],
    build: () => {
      const rows = [['Anotar rápido', 1, 0], ['Buscar después', 0, 1], ['Cero distracciones', 1, 0], ['Compartir', 0, 1], ['Se siente bien', 1, 1]] as const;
      return scene(CREAM, [
        txt('PAPEL vs. APP', 70, 80, 940, {
          role: 'heading', fontFamily: POSTER, fontSize: 150, lineHeight: 0.95,
          textStyles: mix('PAPEL vs. APP', [['vs.', { fontFamily: SERIF, fontStyle: 'italic', fill: RED }]]),
        }),
        txt('para tomar notas de tus ideas', 76, 260, 900, { role: 'body', fontFamily: TYPE, fontSize: 36 }),
        card(70, 350, 940, 860, PAPER),
        rect(70, 350, 940, 120, INK, { name: 'Cabecera de tabla' }),
        txt('CRITERIO', 110, 384, 400, { fontFamily: POSTER, fontSize: 50, fill: CREAM }),
        txt('PAPEL', 560, 384, 200, { fontFamily: POSTER, fontSize: 50, fill: YEL, textAlign: 'center' }),
        txt('APP', 790, 384, 180, { fontFamily: POSTER, fontSize: 50, fill: YEL, textAlign: 'center' }),
        ...rows.flatMap(([c, a, b], i) => {
          const y = 470 + i * 148;
          return [
            ...(i ? [rect(70, y, 940, 2, 'rgba(21,19,15,0.25)', { name: 'Línea' })] : []),
            txt(c, 110, y + 48, 420, { fontFamily: SANS, fontWeight: 600, fontSize: 40, name: `Criterio ${i + 1}` }),
            doodle(a ? 'check' : 'cross', 620, y + 40, 80, 70, a ? GREEN : RED, { width: 9 }),
            doodle(b ? 'check' : 'cross', 840, y + 40, 80, 70, b ? GREEN : RED, { width: 9 }),
          ];
        }),
        txt('yo uso los dos. ¿y tú?', 300, 1240, 700, { fontFamily: HAND, fontSize: 56, textAlign: 'right' }),
      ]);
    },
  },
  {
    id: 'ex-regla', category: 'explica', name: 'Regla en póster suizo', detail: 'Círculo rojo, retícula fina y titular condensado sobre negro', tags: ['regla', 'principio', 'póster', 'suizo'],
    build: () => scene(NIGHT, [
      gridPaper(0, 0, 1080, 1350, 'rgba(246,239,224,0.08)', 90),
      dot(330, 140, 760, RED, { name: 'Círculo' }),
      txt('REGLA 01 / 10', 70, 70, 500, { role: 'kicker', fontFamily: MONO, fontSize: 32, fill: YEL, charSpacing: 160 }),
      txt('MENOS\nTEXTO,\nMÁS\nIDEA.', 70, 180, 900, { role: 'heading', fontFamily: POSTER, fontSize: 210, fill: CREAM, lineHeight: 0.86 }),
      rect(70, 1080, 940, 3, CREAM, { name: 'Filete' }),
      txt('Si tu lámina necesita párrafos, en realidad son dos láminas.', 70, 1110, 700, { role: 'body', fontFamily: TYPE, fontSize: 38, fill: CREAM, lineHeight: 1.3 }),
      txt('→', 900, 1100, 120, { fontFamily: POSTER, fontSize: 120, fill: YEL }),
    ], true),
  },
  {
    id: 'ex-libreta', category: 'explica', name: 'Lista en la libreta', detail: 'Hoja rayada escrita a mano con círculo rojo y lápiz', tags: ['lista', 'errores', 'apuntes', 'libreta'],
    build: () => {
      const items = ['1. Copiar el estilo de otro', '2. Hablar de ti, no de su problema', '3. Publicar sin un objetivo', '4. Rendirse a las 3 semanas', '5. No pedir nada al final'];
      return scene('#d9cfbc', [
        notebook(60, 50, 960, 1250, { rotation: -1 }),
        txt('5 errores al\nempezar', 180, 110, 800, { role: 'heading', fontFamily: HAND, fontSize: 124, fill: RED, lineHeight: 0.92, rotation: -1 }),
        ...items.map((t, i) => {
          const p = at(60, 50, 150, 440 + i * 150, -1);
          return txt(t, p.x, p.y, 780, { fontFamily: HAND, fontSize: 64, lineHeight: 1, rotation: -1, name: `Error ${i + 1}` });
        }),
        doodle('circle', 160, 565, 820, 150, RED, { width: 5, rotation: -1 }),
        cutout(C + 'pencil.webp', 760, 1080, 300, 285, { rotation: 18 }),
      ]);
    },
  },
  {
    id: 'ex-analogia', category: 'explica', name: 'Analogía visual', detail: 'Dos recortes unidos por un igual gigante y la frase debajo', tags: ['analogía', 'metáfora', 'explicar', 'comparación'],
    build: () => scene(MINT, [
      txt('ANALOGÍA DEL DÍA', 72, 70, 600, { role: 'kicker', fontFamily: MONO, fontSize: 30, charSpacing: 140 }),
      cutout(C + 'bulb.webp', 80, 170, 360, 468, { rotation: -8 }),
      txt('=', 440, 230, 220, { name: 'Igual', fontFamily: POSTER, fontSize: 320, textAlign: 'center', lineHeight: 1 }),
      cutout(T + 'cut-rocket.webp', 680, 120, 330, 580, { rotation: 14 }),
      txt('Una idea sin constancia es un cohete sin combustible.', 72, 760, 940, {
        role: 'heading', fontFamily: SERIF, fontSize: 84, lineHeight: 1.02,
        textStyles: mix('Una idea sin constancia es un cohete sin combustible.', [['sin combustible', { fontStyle: 'italic', fill: RED }]]),
      }),
      torn(60, 1110, 700, 130, YEL, { rotation: -1.5 }),
      txt('Bonita en la plataforma. No llega a ningún lado.', 100, 1148, 640, { role: 'body', fontFamily: TYPE, fontSize: 32, rotation: -1.5 }),
    ]),
  },
  {
    id: 'ex-ticket', category: 'explica', name: 'Resumen en ticket', detail: 'El TL;DR como ticket de compra con código de barras', tags: ['resumen', 'tldr', 'cierre', 'ticket'],
    build: () => scene(ORANGE, [
      halftone(-100, -100, 600, 600, 'rgba(21,19,15,0.25)', { size: 6, gap: 18 }),
      receipt(220, 90, 640, 1180),
      txt('TIENDA DE IDEAS', 220, 170, 640, { fontFamily: MONO, fontSize: 52, textAlign: 'center', fontWeight: 700 }),
      txt('*** RESUMEN DEL POST ***\n12/12/2026   CAJA 01', 220, 250, 640, { fontFamily: MONO, fontSize: 28, textAlign: 'center', lineHeight: 1.4 }),
      txt('- - - - - - - - - - - - - - - - -', 220, 350, 640, { fontFamily: MONO, fontSize: 28, textAlign: 'center' }),
      txt('IDEA CLARA ........... x1\nTITULAR CORTO ........ x1\nEJEMPLO REAL ......... x1\nUN DATO .............. x1\nLLAMADA A ACCIÓN ..... x1', 270, 410, 560, { role: 'body', fontFamily: MONO, fontSize: 34, lineHeight: 1.7 }),
      txt('- - - - - - - - - - - - - - - - -', 220, 760, 640, { fontFamily: MONO, fontSize: 28, textAlign: 'center' }),
      txt('TOTAL:\nUN POST QUE\nSE GUARDA', 220, 810, 640, { role: 'heading', fontFamily: POSTER, fontSize: 84, textAlign: 'center', lineHeight: 0.95 }),
      barcode(370, 1100, 340, 90),
      txt('¡gracias por leer!', 220, 1196, 640, { fontFamily: HAND, fontSize: 44, textAlign: 'center' }),
      ...burst(30, 60, 260, YEL, 'TL;DR', { rot: -14, size: 66 }),
    ]),
  },
];

