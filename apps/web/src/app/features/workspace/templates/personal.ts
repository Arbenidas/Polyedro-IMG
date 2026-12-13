import type { CollageTemplate } from '../collage-templates';
import {
  BLUE, CREAM, GREEN, HAND, INK, MINT, MONO, NEWS, NIGHT, PAPER, PINK, POSTER, RED, SANS, SERIF, SKY, TYPE, YEL,
  HARD, SOFT, burst, card, cutout, doodle, dot, gridPaper, halftone, mix, photo, pill, polaroid, rect, scene, sticky, tape, torn, txt,
} from '../collage-kit';

const T = '/ui/templates/';
const C = '/ui/collage/';

/** Marca personal: presentarse, opinar, contar historias y logros. */
export const PERSONAL_TEMPLATES: CollageTemplate[] = [
  {
    id: 'pb-hola', category: 'personal', name: 'Hola, soy…', detail: 'Preséntate con foto rasgada, tu nombre en serif y una pegatina', tags: ['presentación', 'intro', 'quién soy', 'foto'],
    build: () => {
      const head = 'HOLA,\nSOY';
      return scene('#e8d9bd', [
        torn(540, 120, 470, 760, PINK, { rotation: 4 }),
        photo(T + 'ph-woman.webp', 572, 170, 420, 610, { torn: true, rotation: -3, shadow: SOFT }),
        tape(700, 140, 180, -8),
        doodle('sparkle', 960, 92, 70, 70, YEL),
        doodle('sparkle', 1000, 170, 36, 36, INK),
        txt(head, 70, 140, 470, { role: 'heading', fontFamily: POSTER, fontSize: 196, lineHeight: 0.86 }),
        txt('Valentina', 58, 470, 520, { role: 'heading', name: 'Nombre', fontFamily: SERIF, fontStyle: 'italic', fontSize: 136, fill: RED }),
        doodle('squiggle', 80, 622, 400, 46, BLUE, { width: 6 }),
        txt('diseñadora de marcas\ncafé · Lima → el mundo', 76, 710, 450, { role: 'body', fontFamily: TYPE, fontSize: 34, lineHeight: 1.35 }),
        doodle('arrow', 380, 800, 190, 140, INK, { width: 5 }),
        ...burst(80, 880, 230, YEL, '¡NUEVA\nAQUÍ!', { rot: -12 }),
        torn(-30, 1150, 760, 150, BLUE, { rotation: -2 }),
        txt('Te cuento lo que aprendo creando marcas →', 40, 1190, 640, { fontFamily: SANS, fontWeight: 700, fontSize: 34, fill: CREAM, rotation: -2 }),
        txt('@valentina.studio', 760, 1222, 280, { fontFamily: MONO, fontSize: 28, textAlign: 'right' }),
      ]);
    },
  },
  {
    id: 'pb-3cosas', category: 'personal', name: '3 cosas que aprendí', detail: 'Número gigante con contorno y lista sobre papel rasgado', tags: ['lista', 'aprendizajes', 'consejos', 'número'],
    build: () => scene(YEL, [
      halftone(560, -40, 600, 600, 'rgba(21,19,15,0.35)', { size: 6, gap: 18 }),
      txt('3', 560, -20, 520, { role: 'custom', name: 'Número', fontFamily: SERIF, fontSize: 760, fill: YEL, textStroke: { color: INK, width: 10 }, lineHeight: 0.9 }),
      txt('COSAS QUE\nAPRENDÍ\nEN UN AÑO', 72, 110, 560, {
        role: 'heading', fontFamily: POSTER, fontSize: 118, lineHeight: 0.92,
        textStyles: mix('COSAS QUE\nAPRENDÍ\nEN UN AÑO', [['EN UN AÑO', { fill: RED }]]),
      }),
      torn(60, 560, 960, 640, PAPER, { rotation: -1.5, seed: 21 }),
      tape(450, 535, 180, 3),
      ...([['01', 'Cobrar por valor, no por horas.'], ['02', 'Decir que no también es estrategia.'], ['03', 'Publicar antes de sentirte listo.']] as const).flatMap(([n, t], i) => [
        dot(120, 640 + i * 170, 92, i === 1 ? PINK : i === 2 ? SKY : MINT, { stroke: INK, strokeWidth: 4 }),
        txt(n, 120, 662 + i * 170, 92, { fontFamily: POSTER, fontSize: 44, textAlign: 'center' }),
        txt(t, 250, 660 + i * 170, 700, { role: 'body', fontFamily: SERIF, fontSize: 52, lineHeight: 1.05 }),
      ]),
      cutout(T + 'cut-thinker.webp', 800, 1010, 230, 400, { rotation: 4 }),
      txt('guarda esto para después ↓', 80, 1240, 600, { fontFamily: HAND, fontSize: 48 }),
    ]),
  },
  {
    id: 'pb-impopular', category: 'personal', name: 'Opinión impopular', detail: 'Cartel rojo con nota a máquina y sello', tags: ['opinión', 'debate', 'polémica', 'cartel'],
    build: () => scene(RED, [
      halftone(-120, 820, 700, 700, 'rgba(255,240,220,0.4)', { size: 7, gap: 20 }),
      txt('OPINIÓN\nIMPOPULAR:', 70, 90, 940, { role: 'heading', fontFamily: POSTER, fontSize: 190, fill: CREAM, lineHeight: 0.86 }),
      doodle('zigzag', 76, 448, 360, 40, YEL, { width: 7 }),
      rect(110, 560, 860, 520, PAPER, { rotation: 2, shadow: HARD(12), name: 'Nota' }),
      tape(420, 530, 220, -3),
      txt('No necesitas publicar todos los días.\nNecesitas publicar algo que valga la pena guardar.', 170, 640, 760, { role: 'body', fontFamily: TYPE, fontSize: 48, lineHeight: 1.32, rotation: 2 }),
      ...burst(800, 960, 230, YEL, '¿DE\nACUERDO?', { rot: 12, size: 40 }),
      txt('— comenta 🔥 o 🧊', 120, 1170, 600, { fontFamily: HAND, fontSize: 56, fill: CREAM }),
    ]),
  },
  {
    id: 'pb-antes-ahora', category: 'personal', name: 'Antes / Ahora', detail: 'Dos fotos (blanco y negro y color) con etiquetas de cinta', tags: ['historia', 'transformación', 'antes y después', 'progreso'],
    build: () => scene(NEWS, [
      photo(T + 'ph-man.webp', 60, 70, 600, 560, { imageFilter: 'bw-contrast', rotation: -2, shadow: SOFT }),
      ...pill(90, 90, 230, 70, INK, 'ANTES', { ink: CREAM, font: POSTER, size: 40, rot: -6 }),
      photo(T + 'ph-woman.webp', 420, 600, 600, 640, { rotation: 2.5, shadow: SOFT }),
      ...pill(760, 640, 240, 70, YEL, 'AHORA', { font: POSTER, size: 40, rot: 5 }),
      doodle('loop', 150, 690, 260, 230, RED, { width: 6 }),
      txt('2 AÑOS,\n1 CAMBIO:', 70, 940, 380, { role: 'heading', fontFamily: POSTER, fontSize: 84, lineHeight: 0.95 }),
      txt('empecé a\nenseñar lo\nque hago.', 70, 1120, 360, { role: 'body', fontFamily: SERIF, fontStyle: 'italic', fontSize: 52, fill: RED, lineHeight: 1 }),
    ]),
  },
  {
    id: 'pb-cita', category: 'personal', name: 'Frase que te define', detail: 'Cita grande en serif sobre azul cobalto con flor recortada', tags: ['cita', 'frase', 'inspiración', 'serif'],
    build: () => scene(BLUE, [
      txt('“', 50, -40, 400, { name: 'Comillas', fontFamily: SERIF, fontSize: 520, fill: YEL, lineHeight: 1 }),
      txt('La constancia le gana al talento cuando el talento se aburre.', 90, 330, 880, {
        role: 'heading', fontFamily: SERIF, fontSize: 104, fill: CREAM, lineHeight: 1.02,
        textStyles: mix('La constancia le gana al talento cuando el talento se aburre.', [['constancia', { fontStyle: 'italic', fill: YEL }]]),
      }),
      rect(92, 1010, 120, 6, YEL, { name: 'Línea' }),
      txt('Valentina Ruiz', 92, 1040, 600, { role: 'body', fontFamily: HAND, fontSize: 64, fill: CREAM }),
      txt('DIARIO DE MARCA · Nº 12', 92, 1130, 600, { fontFamily: MONO, fontSize: 26, fill: SKY, charSpacing: 120 }),
      cutout(C + 'torn-pink.webp', 690, 1000, 420, 194, { rotation: -14, shadowPreset: 'sticky-note' }),
      cutout(T + 'cut-flower.webp', 780, 700, 300, 545, { rotation: 10 }),
    ]),
  },
  {
    id: 'pb-rutina', category: 'personal', name: 'Mi rutina', detail: 'Horario en notas adhesivas sobre papel milimetrado', tags: ['rutina', 'día', 'productividad', 'horario'],
    build: () => scene(PAPER, [
      gridPaper(0, 0, 1080, 1350),
      txt('MI RUTINA\nCREATIVA', 70, 70, 620, { role: 'heading', fontFamily: POSTER, fontSize: 132, lineHeight: 0.9 }),
      txt('(la real, no la de Pinterest)', 74, 330, 600, { fontFamily: HAND, fontSize: 50, fill: RED }),
      ...polaroid(T + 'ph-coffee.webp', 690, 80, 300, 380, { rot: 5, caption: '7:00 primero café' }),
      ...([['7:30', 'Escribir 3 ideas sin juzgar', YEL, -3], ['10:00', 'Bloque de trabajo profundo', PINK, 2], ['14:00', 'Responder y publicar', SKY, -2], ['18:00', 'Caminar sin el móvil', MINT, 3]] as const).flatMap(([h, t, c, r], i) => {
        const x = i % 2 ? 560 : 80, y = 560 + Math.floor(i / 2) * 360;
        return [
          ...sticky(x, y, 430, 300, c, t, { rot: r, size: 50 }),
          txt(h, x + 26, y + 210, 200, { fontFamily: MONO, fontSize: 40, fontWeight: 700, rotation: r }),
        ];
      }),
    ]),
  },
  {
    id: 'pb-revista', category: 'personal', name: 'Portada de revista', detail: 'Tu foto a sangre con cabecera gigante y titulares', tags: ['portada', 'revista', 'foto', 'editorial'],
    build: () => scene(INK, [
      photo(T + 'ph-man.webp', 0, 0, 1080, 1350),
      rect(0, 900, 1080, 450, 'rgba(15,12,8,0.55)', { name: 'Sombra inferior' }),
      txt('FREELANCE', 30, 20, 1020, { role: 'custom', name: 'Cabecera', fontFamily: POSTER, fontSize: 250, fill: YEL, textAlign: 'center', lineHeight: 0.9, opacity: 0.95 }),
      txt('EDICIÓN Nº 07 · DICIEMBRE', 40, 270, 1000, { fontFamily: MONO, fontSize: 24, fill: CREAM, textAlign: 'center', charSpacing: 160 }),
      txt('Lo que nadie te dice de trabajar solo', 70, 960, 760, {
        role: 'heading', fontFamily: SERIF, fontSize: 92, fill: CREAM, lineHeight: 1,
        textStyles: mix('Lo que nadie te dice de trabajar solo', [['nadie', { fontStyle: 'italic', fill: YEL }]]),
      }),
      txt('+ 5 errores que me costaron clientes', 70, 1230, 700, { role: 'body', fontFamily: SANS, fontWeight: 700, fontSize: 34, fill: CREAM }),
      ...burst(820, 1010, 220, RED, 'PÁG.\n24', { ink: CREAM, rot: 10, size: 50 }),
    ]),
  },
  {
    id: 'pb-pregunta', category: 'personal', name: 'Pregunta a tu comunidad', detail: 'Signo gigante y burbujas de chat para abrir conversación', tags: ['pregunta', 'comunidad', 'comentarios', 'chat'],
    build: () => scene(PINK, [
      txt('?', 520, -150, 620, { name: 'Signo', fontFamily: SERIF, fontSize: 1100, fill: RED, lineHeight: 1, opacity: 0.92 }),
      txt('PREGUNTA\nSERIA:', 70, 80, 600, { role: 'heading', fontFamily: POSTER, fontSize: 150, lineHeight: 0.88 }),
      card(70, 440, 760, 230, PAPER, { radius: 46, name: 'Burbuja 1' }),
      txt('¿Qué te frena más a publicar: la idea o el diseño?', 110, 480, 680, { role: 'body', fontFamily: SANS, fontWeight: 600, fontSize: 44, lineHeight: 1.15 }),
      card(330, 730, 680, 150, YEL, { radius: 46, name: 'Burbuja 2' }),
      txt('La idea 💭', 370, 772, 600, { fontFamily: HAND, fontSize: 62 }),
      card(170, 930, 680, 150, SKY, { radius: 46, name: 'Burbuja 3' }),
      txt('El diseño 🎨', 210, 972, 600, { fontFamily: HAND, fontSize: 62 }),
      txt('responde abajo, leo todo ↓', 70, 1180, 700, { fontFamily: TYPE, fontSize: 40 }),
      doodle('heart', 900, 1150, 110, 100, RED),
    ]),
  },
  {
    id: 'pb-error', category: 'personal', name: 'El error que cometí', detail: 'Hoja de periódico con sello rojo y recorte pensativo', tags: ['error', 'historia', 'lección', 'vulnerable'],
    build: () => scene(NEWS, [
      halftone(0, 0, 1080, 1350, 'rgba(21,19,15,0.12)', { size: 3, gap: 10, fade: false }),
      txt('EL ERROR QUE ME COSTÓ MI PRIMER CLIENTE', 70, 90, 940, { role: 'heading', fontFamily: POSTER, fontSize: 116, lineHeight: 0.92 }),
      rect(70, 470, 940, 4, INK, { name: 'Filete' }),
      txt('Prometí entregar en una semana algo que necesitaba tres. Lo entregué tarde, sin avisar, y nunca volvió.', 70, 510, 600, { role: 'body', fontFamily: SERIF, fontSize: 46, lineHeight: 1.2 }),
      txt('Hoy cotizo con margen y aviso antes de que pregunten.', 70, 940, 560, { fontFamily: TYPE, fontSize: 38, lineHeight: 1.3, fill: RED }),
      cutout(T + 'cut-thinker.webp', 680, 560, 380, 670),
      rect(640, 1080, 390, 130, 'rgba(0,0,0,0)', { stroke: RED, strokeWidth: 8, radius: 8, rotation: -8, name: 'Sello' }),
      txt('LECCIÓN #1', 650, 1102, 370, { fontFamily: POSTER, fontSize: 70, fill: RED, textAlign: 'center', rotation: -8 }),
      doodle('cross', 82, 1180, 90, 90, RED, { width: 9 }),
    ]),
  },
  {
    id: 'pb-setup', category: 'personal', name: 'Mi kit de trabajo', detail: 'Foto cenital con números que señalan cada herramienta', tags: ['herramientas', 'setup', 'recomendaciones', 'escritorio'],
    build: () => scene(CREAM, [
      photo(T + 'ph-desk.webp', 60, 60, 960, 760, { shadow: HARD(10) }),
      ...([[300, 220, '1'], [640, 300, '2'], [210, 560, '3'], [820, 600, '4']] as const).flatMap(([x, y, n]) => [
        dot(x, y, 84, YEL, { stroke: INK, strokeWidth: 4 }),
        txt(n, x, y + 14, 84, { fontFamily: POSTER, fontSize: 48, textAlign: 'center' }),
      ]),
      txt('MI KIT', 60, 860, 400, { role: 'heading', fontFamily: POSTER, fontSize: 150, lineHeight: 0.9 }),
      txt('1  Libreta de ideas\n2  Portátil y Figma\n3  Lápices de colores\n4  Notas adhesivas', 480, 870, 560, { role: 'body', fontFamily: TYPE, fontSize: 40, lineHeight: 1.45 }),
      txt('¿cuál es tu imprescindible?', 60, 1040, 400, { fontFamily: HAND, fontSize: 50, fill: RED }),
      doodle('arrow', 210, 1160, 170, 120, INK),
    ]),
  },
  {
    id: 'pb-hito', category: 'personal', name: 'Celebra un logro', detail: 'Trofeo recortado, cifra enorme y confeti sobre noche', tags: ['logro', 'hito', 'seguidores', 'gracias'],
    build: () => scene(NIGHT, [
      halftone(140, 140, 800, 800, 'rgba(246,194,28,0.35)', { size: 8, gap: 22 }),
      ...Array.from({ length: 14 }, (_, i) => rect(80 + ((i * 137) % 920), 60 + ((i * 89) % 380), 26, 12, [YEL, PINK, SKY, RED, MINT][i % 5]!, { rotation: (i * 37) % 90, name: 'Confeti' })),
      cutout(T + 'cut-trophy.webp', 300, 210, 480, 525),
      txt('10.000', 40, 720, 1000, { role: 'heading', fontFamily: POSTER, fontSize: 300, fill: YEL, textAlign: 'center', lineHeight: 0.9 }),
      txt('personas leyendo lo que escribo', 140, 1010, 800, { role: 'body', fontFamily: SERIF, fontStyle: 'italic', fontSize: 58, fill: CREAM, textAlign: 'center' }),
      ...pill(370, 1150, 340, 84, RED, 'GRACIAS', { ink: CREAM, font: POSTER, size: 48, stroke: CREAM, rot: -3 }),
    ], true),
  },
  {
    id: 'pb-dia', category: 'personal', name: 'Un día conmigo', detail: 'Tres fotos instantáneas con pie escrito sobre tapete verde', tags: ['día', 'detrás de cámaras', 'fotos', 'historia'],
    build: () => scene(GREEN, [
      gridPaper(0, 0, 1080, 1350, 'rgba(255,255,255,0.16)', 54),
      txt('UN DÍA', 70, 60, 600, { role: 'heading', fontFamily: POSTER, fontSize: 160, fill: CREAM, lineHeight: 0.9 }),
      txt('conmigo', 400, 150, 500, { role: 'heading', fontFamily: SERIF, fontStyle: 'italic', fontSize: 120, fill: YEL }),
      ...polaroid(T + 'ph-coffee.webp', 70, 360, 380, 440, { rot: -5, caption: 'mañana lenta' }),
      ...polaroid(T + 'ph-desk.webp', 560, 330, 400, 400, { rot: 4, caption: 'manos a la obra' }),
      ...polaroid(T + 'ph-team.webp', 240, 860, 560, 330, { rot: -1.5, caption: 'ideas en equipo' }),
      doodle('sparkle', 960, 90, 80, 80, YEL),
    ]),
  },
  {
    id: 'pb-tip', category: 'personal', name: 'Consejo en una nota', detail: 'Una nota adhesiva gigante con chincheta sobre cuadrícula azul', tags: ['consejo', 'tip', 'nota', 'rápido'],
    build: () => scene(SKY, [
      gridPaper(0, 0, 1080, 1350, 'rgba(21,19,15,0.12)', 48),
      txt('CONSEJO RÁPIDO Nº 08', 80, 90, 900, { role: 'kicker', fontFamily: MONO, fontSize: 32, charSpacing: 120 }),
      rect(140, 200, 800, 820, YEL, { rotation: -2.5, shadowPreset: 'sticky-note', name: 'Nota grande' }),
      dot(500, 200, 70, RED, { stroke: INK, strokeWidth: 3, name: 'Chincheta' }),
      txt('Escribe el titular antes de diseñar.', 210, 330, 680, { role: 'heading', fontFamily: HAND, fontSize: 128, lineHeight: 0.95, rotation: -2.5 }),
      doodle('underline', 230, 720, 520, 50, RED, { width: 7, rotation: -2.5 }),
      txt('Si no cabe en una frase, todavía no es una idea.', 200, 800, 680, { role: 'body', fontFamily: TYPE, fontSize: 36, lineHeight: 1.3, rotation: -2.5 }),
      cutout(T + 'cut-woman.webp', 760, 900, 300, 460, { rotation: 3 }),
      txt('@tu_marca', 80, 1240, 400, { fontFamily: MONO, fontSize: 28 }),
    ]),
  },
];

