import type { CollageTemplate } from '../collage-templates';
import {
  BLACK, BLUE, BODONI, HAND, INK, MONO, ORANGE, PAPER, PINK, RED, SANS, SKY, YEL,
  bleed, burst, chip, doodle, gridPaper, halftone, img, mix, rect, scene, sticker, svgEl, torn, txt, type E,
} from '../collage-kit';

const T = '/ui/templates/';
const LIME = '#c8ff3d';
const VOLT = '#7b5cff';
const DEEP = '#0e1120';
const WHITE = '#ffffff';

/** Ventana de terminal con su barra y tres puntos. */
function terminal(x: number, y: number, w: number, h: number, title = 'terminal'): E[] {
  const win = rect(x, y, w, h, '#151826', { radius: 18, stroke: '#2b3150', strokeWidth: 2, shadow: { color: 'rgba(0,0,0,0.45)', blur: 30, offsetX: 0, offsetY: 16 }, name: 'Ventana' });
  return [
    win,
    rect(x, y, w, 56, '#20253a', { radius: 18, name: 'Barra de ventana' }),
    ...[RED, YEL, '#28c840'].map((c, i) => rect(x + 24 + i * 34, y + 18, 20, 20, c, { radius: 10, name: 'Botón' })),
    txt(title, x, y + 14, w, { fontFamily: MONO, fontSize: 24, fill: '#8a93b8', textAlign: 'center' }),
  ];
}

/** Candado dibujado con trazo, para temas de seguridad. */
const padlock = (x: number, y: number, s: number, color: string) =>
  svgEl('Candado', `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 100 100"><path d="M28 46 V32 C28 14, 72 14, 72 32 V46" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"/><rect x="18" y="46" width="64" height="46" rx="10" fill="${color}"/><circle cx="50" cy="66" r="7" fill="${DEEP}"/><path d="M50 70 V80" stroke="${DEEP}" stroke-width="6" stroke-linecap="round"/></svg>`, x, y, s, s);

/** Teléfono dibujado con una interfaz sencilla dentro. */
function phoneMock(x: number, y: number, w: number, accent: string): E[] {
  const h = w * 2.05;
  const body = rect(x, y, w, h, '#101114', { radius: w * 0.14, shadow: { color: 'rgba(0,0,0,0.35)', blur: 40, offsetX: 0, offsetY: 24 }, name: 'Teléfono' });
  const sx = x + 16, sy = y + 16, sw = w - 32, sh = h - 32;
  return [
    body,
    rect(sx, sy, sw, sh, '#f7f5ff', { radius: w * 0.11, name: 'Pantalla' }),
    rect(x + w / 2 - 50, y + 26, 100, 26, '#101114', { radius: 13, name: 'Isla' }),
    rect(sx + 24, sy + 80, sw - 48, 200, accent, { radius: 22, name: 'Tarjeta principal' }),
    txt('Hola, Ana 👋', sx + 44, sy + 104, sw - 88, { fontFamily: SANS, fontWeight: 700, fontSize: 34, fill: WHITE }),
    txt('Tienes 3 tareas hoy', sx + 44, sy + 156, sw - 88, { fontFamily: SANS, fontSize: 24, fill: WHITE }),
    ...[0, 1, 2].flatMap(i => [
      rect(sx + 24, sy + 310 + i * 110, sw - 48, 90, WHITE, { radius: 18, stroke: '#e6e2f5', strokeWidth: 2, name: `Fila ${i + 1}` }),
      rect(sx + 44, sy + 335 + i * 110, 40, 40, [LIME, PINK, SKY][i]!, { radius: 12, name: 'Icono' }),
      rect(sx + 104, sy + 340 + i * 110, sw - 180, 14, '#d8d3ea', { radius: 7, name: 'Línea' }),
      rect(sx + 104, sy + 364 + i * 110, (sw - 180) * 0.6, 12, '#ebe8f5', { radius: 6, name: 'Línea' }),
    ]),
    rect(sx + 24, sy + sh - 110, sw - 48, 80, INK, { radius: 40, name: 'Botón' }),
    txt('Empezar', sx + 24, sy + sh - 88, sw - 48, { fontFamily: SANS, fontWeight: 700, fontSize: 30, fill: WHITE, textAlign: 'center' }),
  ];
}

/** Tecnología: IA, código, gadgets, apps y seguridad, en estilos muy distintos entre sí. */
export const TECH_TEMPLATES: CollageTemplate[] = [
  {
    id: 'tc-asistente', category: 'tecnologia', name: 'Tu nuevo asistente IA', detail: 'Robot recortado sobre retícula neón con funciones en etiquetas', tags: ['ia', 'inteligencia artificial', 'lanzamiento', 'robot'],
    build: () => scene(DEEP, [
      gridPaper(0, 0, 1080, 1350, 'rgba(123,92,255,0.22)', 60),
      rect(-200, 760, 1480, 700, VOLT, { radius: 700, opacity: 0.35, name: 'Halo' }),
      txt('NUEVO', 80, 90, 400, { role: 'kicker', fontFamily: MONO, fontSize: 34, fill: LIME, charSpacing: 300 }),
      txt('TU NUEVO\nASISTENTE IA', 80, 150, 940, { role: 'heading', fontFamily: BLACK, fontSize: 112, fill: WHITE, lineHeight: 0.95, textStyles: mix('TU NUEVO\nASISTENTE IA', [['IA', { fill: LIME }]]) }),
      sticker(T + 'cv-robot.webp', 360, 470, 560, 789, { edge: 0, shadowPreset: 'soft-card' }),
      ...chip('✦ Responde en segundos', 60, 560, { bg: LIME, size: 30, rot: -4 }),
      ...chip('✦ Aprende de ti', 60, 700, { bg: WHITE, size: 30, rot: 3 }),
      ...chip('✦ 24/7 sin pausa', 60, 840, { bg: PINK, size: 30, rot: -2 }),
      doodle('sparkle', 900, 460, 80, 80, LIME),
      doodle('sparkle', 320, 1080, 50, 50, WHITE),
      txt('Pruébalo gratis → link en la bio', 60, 1250, 960, { fontFamily: MONO, fontSize: 32, fill: WHITE }),
    ], true),
  },
  {
    id: 'tc-atajos', category: 'tecnologia', name: 'Atajos de código', detail: 'Foto de pantalla con código, titular resaltado y ventana de terminal', tags: ['código', 'programación', 'atajos', 'vs code'],
    build: () => scene(DEEP, [
      ...bleed(T + 'ph-code.webp', { dim: 0.6, tint: DEEP }),
      txt('> para devs', 80, 90, 600, { role: 'kicker', fontFamily: MONO, fontSize: 34, fill: LIME }),
      txt('5 ATAJOS QUE NADIE TE CONTÓ', 80, 150, 920, {
        role: 'heading', fontFamily: BLACK, fontSize: 104, fill: WHITE, lineHeight: 1.02,
        textStyles: mix('5 ATAJOS QUE NADIE TE CONTÓ', [['NADIE', { fill: INK, textBackgroundColor: LIME }]]),
      }),
      ...terminal(80, 620, 920, 520, 'atajos.md'),
      txt('⌘ D      siguiente coincidencia\n⌘ ⇧ L    todas a la vez\n⌥ ↑↓     mover la línea\n⌘ P      abrir archivo\n⌘ ⇧ P    paleta de comandos', 120, 710, 860, { role: 'body', fontFamily: MONO, fontSize: 38, fill: '#e6e9ff', lineHeight: 1.75, textStyles: mix('⌘ D      siguiente coincidencia\n⌘ ⇧ L    todas a la vez\n⌥ ↑↓     mover la línea\n⌘ P      abrir archivo\n⌘ ⇧ P    paleta de comandos', [['⌘ D', { fill: LIME }], ['⌘ ⇧ L', { fill: LIME }], ['⌥ ↑↓', { fill: LIME }], ['⌘ P ', { fill: LIME }], ['⌘ ⇧ P', { fill: LIME }]]) }),
      txt('guárdalo para tu próximo proyecto ↓', 80, 1210, 920, { fontFamily: HAND, fontSize: 52, fill: WHITE }),
    ], true),
  },
  {
    id: 'tc-procesador', category: 'tecnologia', name: '¿Qué es un procesador? (riso)', detail: 'Chip impreso en risografía de dos tintas sobre papel, con definición', tags: ['concepto', 'hardware', 'risografía', 'explicar'],
    build: () => scene('#f1ebdd', [
      img(T + 'cv-chip.webp', 220, 120, 760, 623, { role: 'photo', name: 'Chip en risografía', imageFit: 'contain', imageFilter: 'risograph', duotoneColors: [BLUE, '#ff48b0'], rotation: -8 }),
      txt('¿Qué es un\nprocesador?', 70, 760, 940, { role: 'heading', fontFamily: BODONI, fontWeight: 700, fontSize: 118, fill: BLUE, lineHeight: 0.95 }),
      txt('El cerebro de tu computadora: lee cada instrucción y la ejecuta miles de millones de veces por segundo.', 74, 1030, 760, { role: 'body', fontFamily: SANS, fontSize: 36, fill: INK, lineHeight: 1.3 }),
      txt('TECNOLOGÍA\nSIN JERGA\nNº 07', 820, 80, 220, { fontFamily: MONO, fontSize: 26, fill: '#ff48b0', textAlign: 'right', lineHeight: 1.3 }),
      txt('DESLIZA →', 820, 1250, 220, { fontFamily: MONO, fontSize: 28, fill: BLUE, textAlign: 'right' }),
    ]),
  },
  {
    id: 'tc-setup', category: 'tecnologia', name: 'Mi setup', detail: 'Gadgets recortados con números y lista de lo que uso', tags: ['setup', 'gadgets', 'escritorio', 'recomendaciones'],
    build: () => {
      const items = [['cv-laptop.webp', 470, 300, 560, 421, 6, 'Portátil de 14"'], ['cv-headphones.webp', 80, 330, 330, 413, -10, 'Audífonos con cancelación'], ['cv-hand-phone.webp', 120, 760, 300, 588, 8, 'Mi móvil (todo pasa aquí)']] as const;
      return scene(YEL, [
        halftone(560, 820, 520, 530, 'rgba(21,19,15,0.25)', { size: 7, gap: 20 }),
        txt('MI SETUP 2026', 60, 70, 960, { role: 'heading', fontFamily: BLACK, fontSize: 108, fill: INK }),
        ...items.flatMap(([src, x, y, w, h, r, label], i) => [
          sticker(T + src, x, y, w, h, { rotation: r }),
          rect(x + w - 70, y - 10, 76, 76, INK, { radius: 38, name: `Número ${i + 1}` }),
          txt(String(i + 1), x + w - 70, y + 4, 76, { fontFamily: BLACK, fontSize: 44, fill: YEL, textAlign: 'center' }),
          txt(`${i + 1}. ${label}`, 520, 840 + i * 110, 520, { fontFamily: SANS, fontWeight: 700, fontSize: 40, fill: INK, name: `Ítem ${i + 1}` }),
        ]),
        txt('¿cuál cambiarías? 👇', 520, 1210, 520, { fontFamily: HAND, fontSize: 56 }),
      ]);
    },
  },
  {
    id: 'tc-vs', category: 'tecnologia', name: 'IA vs humano', detail: 'Pantalla dividida en dos colores con recortes enfrentados y VS al centro', tags: ['comparar', 'ia', 'versus', 'debate'],
    build: () => scene(VOLT, [
      rect(540, 0, 540, 1350, ORANGE, { name: 'Mitad derecha' }),
      txt('IA', 40, 80, 500, { role: 'heading', fontFamily: BLACK, fontSize: 200, fill: WHITE, textAlign: 'center' }),
      txt('HUMANO', 560, 150, 500, { fontFamily: BLACK, fontSize: 92, fill: INK, textAlign: 'center' }),
      sticker(T + 'cv-robot.webp', 60, 420, 420, 592),
      sticker(T + 'cv-man-laptop.webp', 590, 380, 430, 652),
      ...burst(400, 560, 280, YEL, 'VS', { size: 110, rot: -8 }),
      rect(0, 1110, 1080, 240, INK, { name: 'Banda' }),
      txt('¿Quién escribe mejor un post? Te lo cuento en el carrusel →', 70, 1150, 940, { role: 'body', fontFamily: SANS, fontWeight: 700, fontSize: 44, fill: WHITE, lineHeight: 1.2 }),
    ]),
  },
  {
    id: 'tc-nube', category: 'tecnologia', name: '¿Dónde vive la nube?', detail: 'Pasillo de servidores a sangre con cifras en etiquetas', tags: ['nube', 'servidores', 'datos', 'cloud'],
    build: () => scene(DEEP, [
      ...bleed(T + 'ph-server.webp', { dim: 0.45, tint: DEEP }),
      txt('¿DÓNDE VIVE\nLA NUBE?', 70, 90, 940, { role: 'heading', fontFamily: BLACK, fontSize: 124, fill: WHITE, lineHeight: 0.95 }),
      txt('Spoiler: en edificios como este.', 74, 360, 800, { role: 'body', fontFamily: SANS, fontSize: 44, fill: SKY }),
      ...chip('🌡  18 °C todo el año', 80, 900, { bg: WHITE, size: 34 }),
      ...chip('⚡ tanta luz como una ciudad', 80, 1020, { bg: LIME, size: 34 }),
      ...chip('🔒 guardias 24 horas', 80, 1140, { bg: WHITE, size: 34 }),
      doodle('arrow-down', 900, 420, 90, 200, WHITE, { width: 5 }),
    ], true),
  },
  {
    id: 'tc-metaverso', category: 'tecnologia', name: 'Cartel de trama (VR)', detail: 'Visor de realidad virtual en trama de una tinta sobre amarillo', tags: ['vr', 'metaverso', 'póster', 'trama'],
    build: () => scene(YEL, [
      txt('EL\nMETAVERSO\nNO MURIÓ', 60, 60, 960, { role: 'heading', fontFamily: BLACK, fontSize: 128, fill: INK, lineHeight: 0.9 }),
      img(T + 'cv-vr.webp', 60, 560, 960, 681, { role: 'photo', name: 'Visor en trama', imageFit: 'contain', imageFilter: 'halftone-ink', duotoneColors: [RED, PAPER], rotation: -6 }),
      rect(60, 1180, 520, 90, INK, { rotation: -3, name: 'Cinta negra' }),
      txt('SOLO CAMBIÓ DE NOMBRE', 76, 1200, 500, { fontFamily: MONO, fontSize: 34, fill: YEL, rotation: -3 }),
    ]),
  },
  {
    id: 'tc-git', category: 'tecnologia', name: 'Tutorial en la terminal', detail: 'Tres pasos como comandos con comentarios, en verde lima', tags: ['git', 'tutorial', 'comandos', 'terminal'],
    build: () => {
      const steps = [['git init', 'Empieza a guardar versiones'], ['git add .', 'Elige qué cambios guardar'], ['git commit -m "hola"', 'Guarda el momento con un nombre']] as const;
      return scene(DEEP, [
        txt('GIT EN 3\nCOMANDOS', 80, 80, 920, { role: 'heading', fontFamily: BLACK, fontSize: 120, fill: WHITE, lineHeight: 0.92 }),
        doodle('underline', 80, 330, 520, 40, LIME, { width: 6 }),
        ...steps.flatMap(([cmd, note], i) => [
          ...terminal(80, 420 + i * 290, 920, 250, `paso ${i + 1}`),
          txt(`$ ${cmd}`, 120, 500 + i * 290, 840, { fontFamily: MONO, fontSize: 48, fill: LIME, name: `Comando ${i + 1}` }),
          txt(`# ${note}`, 120, 580 + i * 290, 840, { fontFamily: MONO, fontSize: 32, fill: '#8a93b8', name: `Nota ${i + 1}` }),
        ]),
      ], true);
    },
  },
  {
    id: 'tc-retro', category: 'tecnologia', name: 'Tecnología que ya no usamos', detail: 'Cámara, casete, tele y teléfono en grabado de linóleo azul sobre papel', tags: ['retro', 'nostalgia', 'linóleo', 'grabado'],
    build: () => {
      const ink = '#1f3fd1';
      const lino = (src: string, x: number, y: number, w: number, h: number, r: number) =>
        img(T + src, x, y, w, h, { role: 'photo', name: 'Grabado', imageFit: 'contain', imageFilter: 'lino', duotoneColors: [ink, PAPER], rotation: r });
      return scene('#efe8d8', [
        lino('cv-cassette.webp', 60, 40, 470, 322, -12),
        lino('cv-camera.webp', 640, 30, 400, 270, 10),
        lino('cv-tv.webp', -60, 840, 430, 500, 8),
        lino('cv-phone-rotary.webp', 600, 900, 520, 374, -14),
        txt('TECNOLOGÍA\nQUE YA NO\nUSAMOS', 140, 440, 800, { role: 'heading', fontFamily: BLACK, fontSize: 112, fill: ink, lineHeight: 0.92, textAlign: 'center' }),
        txt('¿cuántas reconoces?', 140, 790, 800, { fontFamily: SANS, fontWeight: 700, fontSize: 40, fill: ink, textAlign: 'center' }),
      ]);
    },
  },
  {
    id: 'tc-mujeres', category: 'tecnologia', name: 'Retrato en bitmap', detail: 'Retrato tramado a una tinta con titular gigante detrás y estrella', tags: ['retrato', 'bitmap', 'mujeres', 'evento'],
    build: () => scene('#f3f1ec', [
      txt('CODE', 20, 380, 1040, { name: 'Titular de fondo', fontFamily: BLACK, fontSize: 330, fill: BLUE, textAlign: 'center', lineHeight: 1 }),
      img(T + 'cv-woman-smile.webp', 300, 180, 500, 926, { role: 'photo', name: 'Retrato en bitmap', imageFit: 'contain', imageFilter: 'bitmap', duotoneColors: [BLUE, PAPER] }),
      doodle('star', 620, 300, 160, 160, BLUE),
      txt('MUJERES QUE PROGRAMAN', 60, 1150, 960, { role: 'kicker', fontFamily: BLACK, fontSize: 60, fill: INK, textAlign: 'center' }),
      txt('Encuentro · 8 de marzo · entrada libre', 60, 1240, 960, { fontFamily: MONO, fontSize: 30, fill: BLUE, textAlign: 'center' }),
    ]),
  },
  {
    id: 'tc-app', category: 'tecnologia', name: 'Lanzamiento de app', detail: 'Teléfono dibujado con interfaz, fondo lila y ventajas al lado', tags: ['app', 'lanzamiento', 'producto digital', 'móvil'],
    build: () => scene('#e9e3ff', [
      rect(520, 120, 640, 640, LIME, { radius: 320, name: 'Círculo' }),
      txt('YA\nESTÁ\nAQUÍ', 70, 90, 480, { role: 'heading', fontFamily: BLACK, fontSize: 124, fill: INK, lineHeight: 0.9 }),
      txt('La app para organizar tu semana en 2 minutos.', 74, 470, 440, { role: 'body', fontFamily: SANS, fontSize: 40, fill: INK, lineHeight: 1.25 }),
      ...phoneMock(560, 200, 420, VOLT),
      ...chip('Gratis', 70, 780, { bg: INK, ink: WHITE, size: 34 }),
      ...chip('iOS y Android', 70, 890, { bg: WHITE, size: 34 }),
      ...chip('Sin anuncios', 70, 1000, { bg: PINK, size: 34 }),
      doodle('arrow', 340, 1120, 180, 120, INK, { width: 5, rotation: -10 }),
      txt('descárgala hoy', 70, 1180, 400, { fontFamily: HAND, fontSize: 64, fill: VOLT }),
    ]),
  },
  {
    id: 'tc-contrasenas', category: 'tecnologia', name: 'Reglas de seguridad', detail: 'Candado gigante, lista con vistos y aviso en papel rasgado', tags: ['seguridad', 'contraseñas', 'consejos', 'ciberseguridad'],
    build: () => {
      const rules = ['Usa frases, no palabras', 'Una distinta para cada cuenta', 'Activa la verificación en 2 pasos', 'Usa un gestor de contraseñas'];
      return scene(DEEP, [
        padlock(790, 70, 230, LIME),
        txt('4 REGLAS\nPARA TUS\nCONTRASEÑAS', 70, 80, 640, { role: 'heading', fontFamily: BLACK, fontSize: 100, fill: WHITE, lineHeight: 0.95 }),
        ...rules.flatMap((t, i) => [
          rect(70, 480 + i * 160, 940, 130, '#1a1f36', { radius: 20, stroke: '#2b3150', strokeWidth: 2, name: `Regla ${i + 1}` }),
          doodle('check', 100, 510 + i * 160, 70, 64, LIME, { width: 9 }),
          txt(t, 200, 520 + i * 160, 780, { fontFamily: SANS, fontWeight: 700, fontSize: 42, fill: WHITE, name: `Texto ${i + 1}` }),
        ]),
        torn(560, 1140, 460, 150, PINK, { rotation: -3, seed: 44 }),
        txt('"123456" sigue siendo la más usada 😬', 590, 1170, 400, { fontFamily: SANS, fontWeight: 700, fontSize: 30, fill: INK, rotation: -3 }),
      ], true);
    },
  },
];

