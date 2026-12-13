import type { CollageTemplate } from '../collage-templates';
import {
  BLACK, BLUE, BODONI, INK, MARKER, MONO, PAPER, PINK, POSTER, RED, SANS, TYPE, YEL,
  doodle, gridPaper, halftone, img, polaroid, ransom, rect, scene, tape, torn, txt, type E,
} from '../collage-kit';

const T = '/ui/templates/';
const C = '/ui/collage/';
const RISO_PAPER = '#f1ebdd';
const FLUO = '#ff48b0';
const TEAL = '#12a38c';
const PURPLE = '#7d5bd6';
const RISO_GREEN = '#3cb34a';
const RISO_ORANGE = '#ff6c2f';

/** Imagen tratada con un filtro de imprenta. */
const inked = (src: string, x: number, y: number, w: number, h: number, filter: NonNullable<E['imageFilter']>, inks: [string, string], o: Partial<E> = {}) =>
  img(src, x, y, w, h, { role: 'photo', name: 'Imagen impresa', imageFit: 'cover', imageFilter: filter, duotoneColors: inks, ...o });

/** Columna de datos pequeños en mayúsculas, como en los carteles de risografía. */
const meta = (text: string, x: number, y: number, color: string, align: 'left' | 'right' = 'left') =>
  txt(text, x, y, 260, { fontFamily: SANS, fontWeight: 700, fontSize: 24, fill: color, lineHeight: 1.3, textAlign: align, charSpacing: 60 });

/** Imprenta: risografía, linóleo, bitmap, fotocopia y anti-diseño. */
export const PRINT_TEMPLATES: CollageTemplate[] = [
  {
    id: 'im-botanica', category: 'imprenta', name: 'Exposición botánica (riso)', detail: 'Hoja en dos tintas desplazadas, serif rosa y datos en columna', tags: ['risografía', 'evento', 'exposición', 'póster'],
    build: () => scene(RISO_PAPER, [
      inked(T + 'ph-monstera.webp', 120, 330, 900, 1020, 'risograph', [TEAL, FLUO], { imageFit: 'contain' }),
      txt('Jardín\nBotánico', 70, 70, 640, { role: 'heading', fontFamily: BODONI, fontWeight: 700, fontSize: 124, fill: FLUO, lineHeight: 0.92 }),
      txt('UNA MUESTRA DE PLANTAS', 74, 330, 500, { fontFamily: SANS, fontWeight: 700, fontSize: 26, fill: FLUO, charSpacing: 60 }),
      meta('JARDÍN\nCENTRAL\n\n12 ABR —\n29 JUN', 760, 80, FLUO, 'right'),
      meta('PLANTAS\nPERSONAS\nPLANETA', 74, 1200, FLUO),
    ]),
  },
  {
    id: 'im-festival', category: 'imprenta', name: 'Festival de música (riso)', detail: 'Cantante en azul y naranja con sol detrás y titular en bloque', tags: ['risografía', 'festival', 'música', 'evento'],
    build: () => scene(RISO_PAPER, [
      rect(380, 470, 600, 600, RISO_ORANGE, { radius: 310, opacity: 0.9, blendMode: 'multiply', name: 'Sol' }),
      inked(T + 'ph-singer.webp', 40, 430, 1000, 920, 'risograph', [BLUE, RISO_ORANGE], { imageFit: 'contain' }),
      txt('SONIDOS\nDEL RÍO', 60, 60, 700, { role: 'heading', fontFamily: BLACK, fontSize: 130, fill: RISO_ORANGE, lineHeight: 0.9 }),
      txt('FESTIVAL', 64, 310, 600, { fontFamily: BLACK, fontSize: 48, fill: RISO_ORANGE, charSpacing: 120 }),
      meta('MÚSICA\nARTE\nCOMIDA\nCOMUNIDAD', 760, 70, BLUE, 'right'),
      meta('16—18 AGO\nPARQUE DEL RÍO', 64, 390, BLUE),
    ]),
  },
  {
    id: 'im-mercado', category: 'imprenta', name: 'Mercado de comida (riso)', detail: 'Naranjas en rojo sobre amarillo con serif apretado', tags: ['risografía', 'mercado', 'comida', 'cartel'],
    build: () => scene('#ffd23f', [
      inked(T + 'ph-oranges.webp', 140, 420, 940, 940, 'risograph', [RED, RISO_ORANGE], { imageFit: 'contain' }),
      txt('Buena\nComida,\nJuntos', 60, 50, 700, { role: 'heading', fontFamily: BODONI, fontWeight: 900, fontSize: 132, fill: RED, lineHeight: 0.88 }),
      meta('COMIDA\nCULTURA\nMÚSICA\nMERCADO', 780, 60, RED, 'right'),
      meta('CENTRO CULTURAL\n10—11 MAYO', 780, 280, RED, 'right'),
    ]),
  },
  {
    id: 'im-atelier', category: 'imprenta', name: 'Portada de revista (riso)', detail: 'Retrato morado con bloques verdes que se multiplican encima', tags: ['risografía', 'revista', 'moda', 'portada'],
    build: () => scene(RISO_PAPER, [
      inked(T + 'ph-woman.webp', 60, 240, 960, 1110, 'risograph', [PURPLE, '#b9a3ff']),
      rect(70, 760, 380, 300, RISO_GREEN, { opacity: 0.85, blendMode: 'multiply', rotation: -8, name: 'Bloque verde' }),
      rect(600, 520, 300, 360, RISO_GREEN, { opacity: 0.85, blendMode: 'multiply', rotation: 12, name: 'Bloque verde' }),
      txt('ATELIER', 40, 40, 1000, { role: 'heading', fontFamily: BODONI, fontWeight: 400, fontSize: 210, fill: PURPLE, textAlign: 'center', lineHeight: 1 }),
      meta('MODA\nIDEAS\nPERSONAS\nCULTURA', 70, 280, PURPLE),
      meta('NÚMERO 12\nPRIMAVERA', 760, 280, PURPLE, 'right'),
      meta('NUEVA\nTEMPORADA', 70, 1220, PURPLE),
    ]),
  },
  {
    id: 'im-cine', category: 'imprenta', name: 'Festival de cine (riso)', detail: 'Mujer en la ventana en rosa sobre azul y título serif condensado', tags: ['risografía', 'cine', 'festival', 'póster'],
    build: () => scene('#2d3fb8', [
      inked(T + 'ph-window.webp', 0, 0, 1080, 1350, 'risograph', ['#1b2a8c', FLUO]),
      rect(0, 0, 1080, 1350, '#2d3fb8', { opacity: 0.25, blendMode: 'multiply', name: 'Velo azul' }),
      txt('FESTIVAL\nDE CINE', 60, 60, 600, { fontFamily: SANS, fontWeight: 700, fontSize: 40, fill: FLUO, lineHeight: 1.1, charSpacing: 80 }),
      txt('2—10 MAYO', 760, 60, 260, { fontFamily: SANS, fontWeight: 700, fontSize: 40, fill: FLUO, textAlign: 'right' }),
      txt('HISTORIAS\nGRANDES', 60, 900, 960, { role: 'heading', fontFamily: BODONI, fontWeight: 700, fontSize: 150, fill: FLUO, lineHeight: 0.9 }),
      txt('VOCES VALIENTES', 64, 1230, 900, { fontFamily: SANS, fontWeight: 700, fontSize: 36, fill: FLUO, charSpacing: 120 }),
    ], true),
  },
  {
    id: 'im-taller', category: 'imprenta', name: 'Taller de grabado (linóleo)', detail: 'Mano y tijeras grabadas en rojo con titular de imprenta', tags: ['linóleo', 'taller', 'grabado', 'artesanal'],
    build: () => scene('#efe8d8', [
      img(C + 'hand.webp', 380, 280, 700, 515, { role: 'photo', name: 'Grabado', imageFit: 'contain', imageFilter: 'lino', duotoneColors: [RED, PAPER], rotation: -8 }),
      img(C + 'scissors.webp', 40, 860, 520, 297, { role: 'photo', name: 'Grabado', imageFit: 'contain', imageFilter: 'lino', duotoneColors: [RED, PAPER], rotation: 18 }),
      txt('TALLER\nDE GRABADO', 60, 60, 960, { role: 'heading', fontFamily: BLACK, fontSize: 132, fill: RED, lineHeight: 0.9 }),
      txt('Sábados · 10 a 13 h\nMateriales incluidos\nCupo: 12 personas', 600, 900, 420, { role: 'body', fontFamily: TYPE, fontSize: 36, fill: INK, lineHeight: 1.45 }),
      rect(600, 1200, 420, 6, RED, { name: 'Filete' }),
      txt('INSCRÍBETE EN LA BIO', 600, 1220, 420, { fontFamily: MONO, fontSize: 30, fill: RED }),
    ]),
  },
  {
    id: 'im-anti', category: 'imprenta', name: 'Anti-perfección', detail: 'Collage ruidoso con letras recortadas, trama y retrato en bitmap', tags: ['anti-diseño', 'collage', 'ruido', 'zine'],
    build: () => scene('#e9e6df', [
      rect(-40, 60, 700, 760, BLUE, { rotation: -4, name: 'Bloque azul' }),
      img(T + 'cut-thinker.webp', 40, 90, 520, 912, { role: 'photo', name: 'Retrato en bitmap', imageFit: 'contain', imageFilter: 'bitmap', duotoneColors: [INK, PAPER] }),
      rect(560, 300, 520, 640, FLUO, { rotation: 5, name: 'Bloque rosa' }),
      halftone(560, 300, 520, 640, 'rgba(21,19,15,0.35)', { size: 6, gap: 14, rotation: 5 }),
      ...ransom('NO SEAS\nPERFECTO', 600, 380, 86, 11),
      torn(80, 1000, 560, 250, PAPER, { rotation: 3, seed: 61 }),
      txt('El ruido también comunica. Haz, publica, aprende.', 110, 1040, 500, { role: 'body', fontFamily: TYPE, fontSize: 36, rotation: 3, lineHeight: 1.3 }),
      txt('RUIDO.\nTEXTURA.\nFRICCIÓN.', 700, 1020, 360, { fontFamily: MARKER, fontSize: 52, fill: INK, rotation: -6, lineHeight: 1.05 }),
      tape(420, 40, 240, 12),
      doodle('scribble', 860, 120, 180, 120, RED, { width: 8 }),
      doodle('circle', 560, 370, 480, 420, YEL, { width: 8 }),
    ]),
  },
  {
    id: 'im-icono', category: 'imprenta', name: 'Ícono en bitmap', detail: 'Retrato tramado azul, palabra enorme detrás y estrella sobre el ojo', tags: ['bitmap', 'retrato', 'póster', 'tipografía'],
    build: () => scene(PAPER, [
      txt('ÍCONO', 0, 430, 1080, { name: 'Palabra de fondo', fontFamily: BLACK, fontSize: 300, fill: BLUE, textAlign: 'center', lineHeight: 1 }),
      img(T + 'cut-woman.webp', 230, 160, 640, 1000, { role: 'photo', name: 'Retrato en bitmap', imageFit: 'contain', imageFilter: 'bitmap', duotoneColors: [BLUE, PAPER] }),
      doodle('star', 560, 330, 170, 170, BLUE),
      txt('MÉTODO: DIFUSIÓN DE ERROR', 70, 1210, 600, { fontFamily: MONO, fontSize: 26, fill: BLUE }),
      txt('15 px/in', 760, 1210, 250, { fontFamily: MONO, fontSize: 26, fill: BLUE, textAlign: 'right' }),
    ]),
  },
  {
    id: 'im-fanzine', category: 'imprenta', name: 'Fanzine fotocopiado', detail: 'Foto de grupo fotocopiada, máquina de escribir, cinta y círculo rojo', tags: ['fanzine', 'fotocopia', 'zine', 'comunidad'],
    build: () => scene('#f4f2ee', [
      img(T + 'ph-team.webp', 60, 260, 960, 640, { role: 'photo', name: 'Fotocopia', imageFit: 'cover', imageFilter: 'photocopy', rotation: -2 }),
      tape(80, 230, 200, -12), tape(800, 880, 200, 8),
      txt('FANZINE Nº 4', 60, 70, 960, { role: 'heading', fontFamily: POSTER, fontSize: 150, fill: INK }),
      doodle('circle', 560, 330, 340, 260, RED, { width: 8 }),
      txt('¡esta es la banda!', 640, 590, 400, { fontFamily: MARKER, fontSize: 44, fill: RED, rotation: -8 }),
      txt('Hecho a mano por 6 personas, 1 fotocopiadora y mucho café. Tómalo, léelo y pásalo.', 70, 980, 940, { role: 'body', fontFamily: TYPE, fontSize: 40, fill: INK, lineHeight: 1.4 }),
      rect(60, 1220, 960, 4, INK, { name: 'Filete' }),
      txt('GRATIS · PASA LA VOZ', 60, 1240, 960, { fontFamily: MONO, fontSize: 32, fill: INK }),
    ]),
  },
  {
    id: 'im-cumple', category: 'imprenta', name: 'Feliz cumple en recortes', detail: 'Letras de nota de rescate, fotos instantáneas y corazones sobre cuadrícula', tags: ['cumpleaños', 'celebración', 'recortes', 'amigos'],
    build: () => scene(PAPER, [
      gridPaper(0, 0, 1080, 1350, 'rgba(21,19,15,0.12)', 40),
      ...polaroid(T + 'ph-team.webp', 520, 60, 460, 320, { rot: 6 }),
      ...polaroid(T + 'ph-woman.webp', 60, 860, 360, 420, { rot: -7, caption: 'la cumpleañera' }),
      ...ransom('FELIZ\nCUMPLE', 110, 470, 120, 23),
      txt('XOXO', 640, 900, 360, { fontFamily: MARKER, fontSize: 90, fill: RED, rotation: -6 }),
      doodle('heart-line', 120, 140, 130, 120, RED, { width: 6 }),
      doodle('heart', 300, 260, 80, 72, PINK),
      doodle('heart-line', 880, 1080, 110, 100, INK, { width: 5 }),
      doodle('bow', 600, 1110, 160, 140, INK, { width: 5 }),
      txt('18', 840, 420, 200, { fontFamily: BODONI, fontWeight: 900, fontSize: 150, fill: INK, rotation: 10 }),
    ]),
  },
];

