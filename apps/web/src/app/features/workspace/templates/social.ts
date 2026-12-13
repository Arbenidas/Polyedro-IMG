import type { CollageTemplate } from '../collage-templates';
import {
  INK, PINK, PLAYFAIR, RED, ROUND, SANS, SCRAWL, SCRIPT, YEL,
  bleed, chip, doodle, mix, polaroid, rect, scene, sticker, tape, txt, type E,
} from '../collage-kit';

const T = '/ui/templates/';
const ROSE = '#ffb3d6';
const WHITE = '#ffffff';
const NIGHT = '#1c1b1f';

/** Titular de tres líneas centrado: pequeña · GRANDE en rosa · pequeña. */
function stack(top: string, big: string, bottom: string, y: number, o: { bigSize?: number; color?: string; topFont?: string; bigFont?: string } = {}): E[] {
  const { bigSize = 150, color = ROSE, topFont = ROUND, bigFont = ROUND } = o;
  const out: E[] = [];
  out.push(txt(top, 60, y, 960, { role: 'kicker', fontFamily: topFont, fontWeight: 600, fontSize: 66, fill: WHITE, textAlign: 'center', charSpacing: 40 }));
  out.push(txt(big, 40, y + 80, 1000, { role: 'heading', fontFamily: bigFont, fontWeight: 700, fontSize: bigSize, fill: color, textAlign: 'center', lineHeight: 0.95 }));
  if (bottom) out.push(txt(bottom, 60, y + 80 + bigSize * 0.98 * big.split('\n').length + 4, 960, { fontFamily: topFont, fontWeight: 600, fontSize: 66, fill: WHITE, textAlign: 'center', charSpacing: 40 }));
  return out;
}

/** Garabatos blancos a mano alzada, repartidos alrededor de la lámina. */
const sparkles = (pts: Array<[number, number, number]>, color = WHITE): E[] =>
  pts.map(([x, y, s], i) => doodle(i % 3 === 2 ? 'sparkle' : 'sparkle-line', x, y, s, s, color, { width: 4 }));

/** Redes: el estilo de las plantillas que más se usan en Instagram, hecho a nuestra manera. */
export const SOCIAL_TEMPLATES: CollageTemplate[] = [
  {
    id: 'rd-conoce', category: 'redes', name: 'Conoce a tu experta', detail: 'Foto del local de fondo, persona recortada con borde blanco y garabatos', tags: ['presentación', 'servicio', 'equipo', 'sticker'],
    build: () => scene(NIGHT, [
      ...bleed(T + 'bg-salon.webp', { dim: 0.42 }),
      ...stack('CONOCE A TU', 'ESTILISTA', 'DE CONFIANZA', 90),
      sticker(T + 'cv-woman-smile.webp', 250, 540, 620, 1148),
      ...sparkles([[90, 120, 70], [930, 380, 60], [80, 560, 54], [880, 120, 44]]),
      doodle('cloud', 830, 470, 160, 110, WHITE, { width: 5 }),
      doodle('heart-line', 150, 760, 110, 100, WHITE, { width: 5 }),
      doodle('spiral', 50, 900, 140, 140, WHITE, { width: 5 }),
      doodle('scribble', 820, 1020, 200, 90, WHITE, { width: 5 }),
      doodle('swoosh', 200, 1120, 110, 100, WHITE, { width: 5, rotation: -20 }),
      txt('@tumarca', 60, 1270, 400, { fontFamily: SANS, fontWeight: 600, fontSize: 30, fill: WHITE }),
    ], true),
  },
  {
    id: 'rd-tendencias', category: 'redes', name: 'Nuevas tendencias', detail: 'Muro oscuro, titular con subrayado a mano y persona recortada abajo', tags: ['tendencias', 'redes', 'novedades', 'sticker'],
    build: () => scene(NIGHT, [
      ...bleed(T + 'bg-brick.webp', { dim: 0.25 }),
      txt('NUEVAS\nTENDENCIAS', 60, 130, 960, { role: 'kicker', fontFamily: ROUND, fontWeight: 600, fontSize: 104, fill: WHITE, textAlign: 'center', lineHeight: 1 }),
      txt('EN REDES', 60, 350, 960, { role: 'heading', fontFamily: ROUND, fontWeight: 700, fontSize: 150, fill: ROSE, textAlign: 'center' }),
      doodle('underline', 300, 520, 480, 40, WHITE, { width: 6 }),
      doodle('dashed-curve', 20, 20, 220, 260, WHITE, { width: 4, dash: true }),
      doodle('dashed-curve', 860, 30, 200, 240, WHITE, { width: 4, dash: true, rotation: 10 }),
      sticker(T + 'cv-woman-chin.webp', 330, 620, 500, 1111),
      ...sparkles([[760, 640, 120], [150, 820, 90], [100, 700, 40], [900, 820, 46]]),
      doodle('swoosh', 820, 560, 100, 90, WHITE, { width: 5 }),
    ], true),
  },
  {
    id: 'rd-hola', category: 'redes', name: 'Hola, soy… con flechas', detail: 'Foto a sangre con rasgos señalados a mano alrededor de la persona', tags: ['presentación', 'sobre mí', 'marca personal', 'flechas'],
    build: () => {
      const traits = [[70, 470, 'Emprendedora', 'arrow', 0], [700, 430, 'Extrovertida', 'arrow-left', 0], [70, 720, 'Divertida', 'arrow', 0], [740, 700, 'Creativa', 'arrow-left', 0], [60, 960, 'Diseñadora\ngráfica', 'arrow', -20], [760, 960, 'Fan del\ncafé', 'arrow-left', 20]] as const;
      return scene(NIGHT, [
        ...bleed(T + 'ph-woman.webp', { dim: 0.32 }),
        txt('HOLA SOY\nEMILIA', 240, 1080, 600, { role: 'heading', fontFamily: SCRAWL, fontSize: 118, fill: WHITE, textAlign: 'center', lineHeight: 0.95 }),
        doodle('sparkle-line', 820, 1100, 60, 60, ROSE, { width: 5 }),
        doodle('spiral', 880, 220, 130, 130, ROSE, { width: 6 }),
        doodle('spiral', 30, 120, 150, 150, ROSE, { width: 6 }),
        doodle('loop', 120, 1160, 120, 70, ROSE, { width: 6 }),
        ...traits.flatMap(([x, y, t, a, r], i) => [
          txt(t, x, y, 280, { fontFamily: SCRAWL, fontSize: 54, fill: WHITE, textAlign: x > 500 ? 'right' : 'left', lineHeight: 1, name: `Rasgo ${i + 1}` }),
          doodle(a, x > 500 ? x - 120 : x + 230, y + 50, 110, 70, WHITE, { width: 4, rotation: r }),
        ]),
      ], true);
    },
  },
  {
    id: 'rd-cafe-pasos', category: 'redes', name: 'Pasos con taza de café', detail: 'Escritorio oscuro, mano con taza recortada y gotas dibujadas', tags: ['pasos', 'tutorial', 'carrusel', 'café'],
    build: () => scene(NIGHT, [
      ...bleed(T + 'bg-dark-desk.webp', { dim: 0.35 }),
      ...stack('PASOS PARA CREAR', 'CARRUSELES', 'EN TENDENCIA', 80, { bigSize: 136 }),
      sticker(T + 'cv-hand-coffee.webp', 160, 470, 760, 752, { rotation: -6 }),
      doodle('sparkle', 70, 220, 70, 70, YEL),
      doodle('sparkle', 950, 220, 60, 60, YEL),
      doodle('drops', 870, 520, 140, 140, WHITE, { width: 5 }),
      doodle('squiggle', 860, 800, 160, 90, WHITE, { width: 5 }),
      doodle('swoosh', 70, 520, 110, 90, WHITE, { width: 5, rotation: -30 }),
      doodle('drops', 840, 1110, 150, 150, ROSE, { width: 5 }),
      doodle('zigzag', 820, 1250, 180, 60, WHITE, { width: 5 }),
    ], true),
  },
  {
    id: 'rd-editar', category: 'redes', name: 'Te enseño a… (elegante)', detail: 'Serif grande con cursiva rosa y letra manuscrita sobre foto de calle', tags: ['tutorial', 'fotos', 'elegante', 'serif'],
    build: () => scene(NIGHT, [
      ...bleed(T + 'bg-street.webp', { dim: 0.38 }),
      txt('Te enseño a', 110, 360, 600, { role: 'kicker', fontFamily: SCRIPT, fontSize: 92, fill: WHITE, rotation: -6 }),
      txt('EDITAR', 80, 440, 920, { role: 'heading', fontFamily: PLAYFAIR, fontWeight: 400, fontSize: 230, fill: WHITE, textAlign: 'center', lineHeight: 1 }),
      txt('tus fotos', 80, 660, 920, { fontFamily: PLAYFAIR, fontStyle: 'italic', fontWeight: 400, fontSize: 150, fill: ROSE, textAlign: 'center', lineHeight: 1 }),
      txt('paso a paso', 560, 830, 460, { fontFamily: SCRIPT, fontSize: 80, fill: ROSE, rotation: -8 }),
      doodle('heart', 780, 330, 90, 80, ROSE),
      doodle('flower', 870, 380, 80, 80, WHITE, { width: 4 }),
      doodle('flower', 170, 860, 64, 64, WHITE, { width: 4 }),
      doodle('heart', 240, 900, 46, 42, ROSE),
      txt('@tumarca', 80, 1240, 920, { fontFamily: PLAYFAIR, fontSize: 32, fill: WHITE, textAlign: 'center' }),
    ], true),
  },
  {
    id: 'rd-quien-soy', category: 'redes', name: 'Conoce quién soy', detail: 'Persona recortada con burbujas de chat y una nota de presentación', tags: ['sobre mí', 'presentación', 'burbujas', 'perfil'],
    build: () => scene(NIGHT, [
      ...bleed(T + 'bg-street.webp', { dim: 0.2 }),
      sticker(T + 'cv-woman-coffee.webp', 90, 260, 560, 1098, { edge: 0, shadowPreset: 'soft-card' }),
      txt('Conoce\nquién\nsoy', 560, 260, 480, { role: 'heading', fontFamily: SANS, fontWeight: 700, fontSize: 132, fill: ROSE, lineHeight: 0.92, shadow: { color: 'rgba(0,0,0,0.35)', blur: 18, offsetX: 0, offsetY: 6 } }),
      ...chip('amante del café ☕', 100, 150, { size: 36 }),
      ...chip('fan de la lectura 📖', 560, 700, { size: 32 }),
      ...chip('creadora de contenido', 520, 1060, { size: 32 }),
      rect(600, 820, 420, 190, WHITE, { radius: 18, shadow: { color: 'rgba(0,0,0,0.25)', blur: 20, offsetX: 0, offsetY: 8 }, name: 'Nota' }),
      txt('¡Hola, soy Brenda!', 624, 838, 380, { fontFamily: SANS, fontWeight: 700, fontSize: 30, textStyles: mix('¡Hola, soy Brenda!', [['¡Hola, soy Brenda!', { textBackgroundColor: ROSE }]]) }),
      txt('Tengo 26 años y me encanta compartir un poquito de mi mundo contigo.', 624, 890, 380, { role: 'body', fontFamily: SANS, fontSize: 25, lineHeight: 1.3 }),
      ...chip('📍 CAFETERÍA', 790, 1240, { size: 26, bg: 'rgba(255,255,255,0.88)' }),
    ], true),
  },
  {
    id: 'rd-estrategia', category: 'redes', name: 'Copia esta estrategia', detail: 'Mano con móvil recortada, flecha discontinua y llamada a la acción', tags: ['estrategia', 'redes', 'consejo', 'móvil'],
    build: () => scene(NIGHT, [
      ...bleed(T + 'bg-brick.webp', { dim: 0.3 }),
      doodle('sparkle', 80, 90, 64, 64, YEL),
      txt('TENDENCIAS', 60, 110, 960, { role: 'heading', fontFamily: ROUND, fontWeight: 700, fontSize: 150, fill: ROSE, textAlign: 'center' }),
      txt('EN REDES SOCIALES', 60, 290, 960, { role: 'kicker', fontFamily: ROUND, fontWeight: 600, fontSize: 66, fill: WHITE, textAlign: 'center', charSpacing: 40 }),
      doodle('underline', 240, 380, 600, 40, WHITE, { width: 5 }),
      doodle('sparkle', 900, 420, 60, 60, YEL),
      sticker(T + 'cv-hand-phone.webp', 180, 500, 430, 843, { rotation: -10 }),
      doodle('dashed-curve', 640, 560, 200, 300, WHITE, { width: 4, dash: true, rotation: 90 }),
      txt('COPIA ESTA\nESTRATEGIA', 620, 880, 420, { fontFamily: ROUND, fontWeight: 600, fontSize: 56, fill: WHITE, textAlign: 'center', lineHeight: 1 }),
      doodle('drops', 110, 560, 120, 120, WHITE, { width: 5 }),
      doodle('burstline', 70, 1120, 80, 80, WHITE, { width: 3 }),
      doodle('sparkle-line', 900, 1150, 70, 70, WHITE, { width: 4 }),
    ], true),
  },
  {
    id: 'rd-dia-cm', category: 'redes', name: 'Un día conmigo', detail: 'Taza y portátil recortados con brillos amarillos sobre escritorio oscuro', tags: ['día a día', 'detrás de cámaras', 'rutina', 'trabajo'],
    build: () => scene(NIGHT, [
      ...bleed(T + 'bg-dark-desk.webp', { dim: 0.4 }),
      txt('UN DÍA CONMIGO COMO', 60, 110, 960, { role: 'kicker', fontFamily: ROUND, fontWeight: 600, fontSize: 64, fill: WHITE, textAlign: 'center', rotation: -2 }),
      txt('COMMUNITY\nMANAGER', 60, 190, 960, { role: 'heading', fontFamily: ROUND, fontWeight: 700, fontSize: 124, fill: ROSE, textAlign: 'center', lineHeight: 0.95, rotation: -2 }),
      doodle('underline', 330, 450, 420, 40, WHITE, { width: 5, rotation: -2 }),
      sticker(T + 'cv-laptop.webp', 470, 700, 560, 421, { rotation: 8 }),
      sticker(T + 'cv-hand-coffee.webp', 30, 560, 560, 554, { rotation: -10 }),
      doodle('swoosh', 120, 500, 110, 90, WHITE, { width: 5, rotation: -30 }),
      doodle('sparkle', 900, 560, 70, 70, YEL),
      doodle('sparkle', 640, 600, 46, 46, YEL),
      doodle('heart', 160, 1180, 46, 42, WHITE),
      doodle('heart', 900, 1190, 40, 36, WHITE),
      txt('trabajo · café · ideas', 60, 1220, 960, { fontFamily: SCRAWL, fontSize: 52, fill: WHITE, textAlign: 'center' }),
    ], true),
  },
  {
    id: 'rd-aprende', category: 'redes', name: 'Aprende a diseñar', detail: 'Hojas verdes de fondo, café recortado, flores dibujadas y tu usuario en vertical', tags: ['curso', 'aprende', 'diseño', 'carrusel'],
    build: () => scene('#1d2a1f', [
      ...bleed(T + 'ph-monstera.webp', { dim: 0.55, tint: '#0f1a12' }),
      ...stack('APRENDE A DISEÑAR', 'CARRUSELES', 'CREATIVOS', 90, { bigSize: 136 }),
      doodle('flower', 60, 210, 90, 90, ROSE, { width: 5 }),
      doodle('flower', 930, 360, 80, 80, ROSE, { width: 5 }),
      sticker(T + 'cv-hand-coffee.webp', 120, 560, 720, 713, { rotation: 6 }),
      txt('@tumarca', 820, 700, 460, { fontFamily: ROUND, fontWeight: 600, fontSize: 48, fill: WHITE, rotation: 70 }),
      doodle('sparkle', 820, 580, 60, 60, YEL),
      doodle('dashed-curve', 880, 1060, 180, 260, WHITE, { width: 4, dash: true }),
    ], true),
  },
  {
    id: 'rd-elegante', category: 'redes', name: 'Tendencias del mes (elegante)', detail: 'Cursiva rosa, serif blanco en mayúsculas y lazos punteados', tags: ['tendencias', 'mes', 'elegante', 'moda'],
    build: () => scene(NIGHT, [
      ...bleed(T + 'bg-dark-desk.webp', { dim: 0.5 }),
      txt('Tendencias de', 80, 340, 920, { role: 'kicker', fontFamily: SCRIPT, fontSize: 120, fill: ROSE }),
      txt('REDES', 80, 480, 920, { role: 'heading', fontFamily: PLAYFAIR, fontWeight: 400, fontSize: 220, fill: WHITE, lineHeight: 1 }),
      txt('SOCIALES', 80, 700, 920, { fontFamily: PLAYFAIR, fontWeight: 400, fontSize: 150, fill: WHITE, lineHeight: 1 }),
      txt('para este mes', 300, 860, 600, { fontFamily: SCRIPT, fontSize: 80, fill: WHITE, rotation: -4 }),
      txt('@tumarca', 90, 1010, 400, { fontFamily: PLAYFAIR, fontSize: 30, fill: WHITE }),
      doodle('dashed-curve', -20, 1080, 320, 260, WHITE, { width: 4, dash: true, rotation: -10 }),
      doodle('dashed-curve', 800, 60, 260, 300, WHITE, { width: 4, dash: true, rotation: 160 }),
      doodle('sparkle', 820, 240, 70, 70, YEL),
      doodle('heart', 700, 1220, 50, 46, ROSE),
      doodle('sparkle', 100, 1180, 60, 60, YEL),
    ], true),
  },
  {
    id: 'rd-conecta', category: 'redes', name: 'Contenido que conecta', detail: 'Titular en tres líneas, texto curvo de apoyo y taza recortada en la esquina', tags: ['contenido', 'conectar', 'tutorial', 'marca'],
    build: () => scene(NIGHT, [
      ...bleed(T + 'bg-brick.webp', { dim: 0.35 }),
      txt('@tumarca', 80, 110, 400, { fontFamily: SANS, fontWeight: 600, fontSize: 30, fill: WHITE }),
      txt('CÓMO CREAR', 80, 170, 920, { role: 'kicker', fontFamily: ROUND, fontWeight: 600, fontSize: 90, fill: WHITE }),
      txt('CONTENIDO', 80, 270, 920, { role: 'heading', fontFamily: ROUND, fontWeight: 700, fontSize: 138, fill: ROSE }),
      txt('QUE CONECTA', 80, 420, 920, { fontFamily: ROUND, fontWeight: 600, fontSize: 90, fill: WHITE }),
      txt('TE ENSEÑO PASO A PASO', 720, 120, 420, { fontFamily: ROUND, fontWeight: 600, fontSize: 30, fill: WHITE, rotation: 40, charSpacing: 120 }),
      sticker(T + 'cv-hand-coffee.webp', 470, 650, 680, 673, { rotation: -14 }),
      doodle('sparkle', 640, 560, 60, 60, YEL),
      doodle('sparkle', 240, 640, 46, 46, YEL),
      doodle('dashed-curve', 60, 860, 360, 220, WHITE, { width: 4, dash: true, rotation: -6 }),
      doodle('swoosh', 380, 560, 110, 90, WHITE, { width: 5, rotation: -10 }),
    ], true),
  },
  {
    id: 'rd-photodump', category: 'redes', name: 'Photo dump del mes', detail: 'Foto cálida de fondo, polaroid con chincheta y titular redondo color crema', tags: ['photo dump', 'resumen', 'mes', 'polaroid'],
    build: () => scene(NIGHT, [
      ...bleed(T + 'ph-coffee.webp', { dim: 0.15 }),
      ...polaroid(T + 'ph-food.webp', 560, 90, 360, 360, { rot: 8, tapeOn: false }),
      rect(730, 64, 44, 44, RED, { radius: 22, stroke: INK, strokeWidth: 3, name: 'Chincheta' }),
      txt('Photo\ndump', 90, 560, 900, { role: 'heading', fontFamily: ROUND, fontWeight: 700, fontSize: 210, fill: '#fff4c9', lineHeight: 0.85, textAlign: 'center', shadow: { color: 'rgba(0,0,0,0.35)', blur: 22, offsetX: 0, offsetY: 6 } }),
      ...chip('DICIEMBRE', 640, 990, { bg: ROSE, size: 38, rot: -6 }),
      doodle('star', 120, 300, 80, 80, PINK),
      doodle('sparkle', 930, 600, 50, 50, WHITE),
      doodle('sparkle', 150, 1050, 40, 40, WHITE),
      doodle('heart', 880, 1180, 44, 40, ROSE),
      doodle('heart', 220, 1220, 36, 32, ROSE),
      tape(640, 1110, 220, -8),
      txt('los mejores momentos ✿', 120, 1230, 840, { fontFamily: SCRAWL, fontSize: 50, fill: WHITE, textAlign: 'center' }),
    ], true),
  },
];

