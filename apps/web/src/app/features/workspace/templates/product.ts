import type { CollageTemplate } from '../collage-templates';
import {
  BLUE, CREAM, GREEN, HAND, INK, KRAFT, LILAC, MINT, MONO, NEWS, NIGHT, ORANGE, PAPER, PINK, POSTER, RED, SANS, SERIF, SKY, TYPE, YEL,
  HARD, SOFT, burst, card, cutout, doodle, dot, halftone, mix, photo, pill, polaroid, rect, scene, sticky, svgEl, tape, torn, txt, type E,
} from '../collage-kit';

const T = '/ui/templates/';
const C = '/ui/collage/';

const svg = (name: string, w: number, h: number, body: string, x: number, y: number, o: Partial<E> = {}) =>
  svgEl(name, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`, x, y, w, h, o);

/** Etiqueta de precio colgante, con agujero y cordel. */
function priceTag(x: number, y: number, w: number, h: number, color: string, price: string, rot = -10): E[] {
  const body = `<path d="M${h / 2},4L${w - 4},4L${w - 4},${h - 4}L${h / 2},${h - 4}L4,${h / 2}Z" fill="${color}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="${h / 2 + 4}" cy="${h / 2}" r="12" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>`;
  const tag = svg('Etiqueta de precio', w, h, body, x, y, { rotation: rot, shadow: HARD(6) });
  const off = { x: x + (h * 0.9) * Math.cos(rot * Math.PI / 180) - 22 * Math.sin(rot * Math.PI / 180) * -1, y: y + (h * 0.9) * Math.sin(rot * Math.PI / 180) + 22 * Math.cos(rot * Math.PI / 180) };
  return [tag, txt(price, off.x, off.y, w - h, { fontFamily: POSTER, fontSize: h * 0.52, textAlign: 'center', rotation: rot, anchor: tag.id, name: 'Precio' })];
}

/** Cupón con borde de tijera discontinuo. */
function coupon(x: number, y: number, w: number, h: number, color: string, o: Partial<E> = {}): E {
  const body = `<rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="14" fill="${color}"/><rect x="22" y="22" width="${w - 44}" height="${h - 44}" rx="8" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="18 12"/>`;
  return svg('Cupón', w, h, body, x, y, { shadow: SOFT, ...o });
}

/** Cinta diagonal de esquina ("MÁS VENDIDO"). */
function ribbon(x: number, y: number, w: number, color: string): E {
  return svg('Cinta', w, 80, `<path d="M0,0L${w},0L${w - 30},40L${w},80L0,80L30,40Z" fill="${color}" stroke="${INK}" stroke-width="4"/>`, x, y);
}

const stars = (x: number, y: number, n: number, size = 70, color = YEL) =>
  Array.from({ length: n }, (_, i) => doodle('star', x + i * (size + 12), y, size, size, color, { name: `Estrella ${i + 1}` }));

/** Productos: lanzamientos, ofertas, fichas, reseñas y catálogos. */
export const PRODUCT_TEMPLATES: CollageTemplate[] = [
  {
    id: 'pr-nuevo', category: 'producto', name: 'Lanzamiento ¡nuevo!', detail: 'Producto recortado en grande, ráfaga y etiqueta de precio', tags: ['lanzamiento', 'nuevo', 'producto', 'precio'],
    build: () => scene(YEL, [
      halftone(0, 700, 1080, 650, 'rgba(227,57,42,0.35)', { size: 8, gap: 22 }),
      txt('NUEVO', 40, 30, 1000, { name: 'Sombra del titular', fontFamily: POSTER, fontSize: 330, fill: RED, lineHeight: 1, textAlign: 'center' }),
      txt('NUEVO', 52, 18, 1000, { role: 'heading', fontFamily: POSTER, fontSize: 330, fill: PAPER, lineHeight: 1, textAlign: 'center', textStroke: { color: INK, width: 6 } }),
      cutout(T + 'cut-sneaker.webp', 60, 420, 960, 442, { rotation: -10 }),
      ...burst(760, 300, 260, RED, 'ACABA DE\nLLEGAR', { ink: CREAM, size: 42, rot: 12 }),
      txt('Zapatilla Nube 2', 80, 960, 640, { fontFamily: SERIF, fontSize: 78 }),
      txt('Suela de espuma, ligera como el aire.', 84, 1060, 600, { role: 'body', fontFamily: TYPE, fontSize: 34, lineHeight: 1.3 }),
      ...priceTag(700, 1050, 330, 150, PAPER, '$89'),
    ]),
  },
  {
    id: 'pr-ficha', category: 'producto', name: 'Ficha técnica', detail: 'Producto al centro con flechas a mano hacia cada detalle', tags: ['ficha', 'características', 'specs', 'detalles'],
    build: () => {
      const notes = [[60, 330, 'Vidrio\nreciclado', 390, 470], [740, 300, 'Tapón de\ncorcho', 560, 360], [60, 860, '500 ml', 420, 880], [740, 900, 'Hecho a\nmano', 600, 960]] as const;
      return scene(NEWS, [
        txt('FICHA DEL PRODUCTO', 70, 70, 940, { role: 'kicker', fontFamily: MONO, fontSize: 34, charSpacing: 160, textAlign: 'center' }),
        txt('Botella Río', 70, 130, 940, { role: 'heading', fontFamily: SERIF, fontSize: 120, textAlign: 'center' }),
        dot(290, 400, 500, SKY, { name: 'Fondo del producto' }),
        cutout(T + 'cut-bottle.webp', 420, 290, 240, 686, { rotation: 4 }),
        ...notes.flatMap(([x, y, t, tx, ty], i) => [
          txt(t, x, y, 280, { fontFamily: HAND, fontSize: 56, lineHeight: 0.95, textAlign: x > 500 ? 'left' : 'right', name: `Detalle ${i + 1}` }),
          doodle(x > 500 ? 'arrow-left' : 'arrow', x > 500 ? tx + 10 : x + 280, Math.min(y, ty) + 40, Math.abs((x > 500 ? x : x + 280) - tx), 70, RED, { width: 5 }),
        ]),
        rect(70, 1150, 940, 4, INK, { name: 'Filete' }),
        txt('$24  ·  envío en 48 h', 70, 1190, 940, { fontFamily: POSTER, fontSize: 70, textAlign: 'center' }),
      ]);
    },
  },
  {
    id: 'pr-oferta', category: 'producto', name: 'Oferta con cupón', detail: 'Descuento gigante en cupón recortable y tijeras', tags: ['oferta', 'descuento', 'cupón', 'rebajas'],
    build: () => scene(RED, [
      halftone(-60, -60, 700, 700, 'rgba(255,255,255,0.2)', { size: 7, gap: 20 }),
      txt('SOLO ESTE FINDE', 70, 90, 940, { role: 'kicker', fontFamily: TYPE, fontSize: 48, fill: CREAM, textAlign: 'center' }),
      coupon(80, 220, 920, 680, CREAM, { rotation: -3 }),
      txt('-30%', 100, 300, 880, { role: 'heading', fontFamily: POSTER, fontSize: 340, textAlign: 'center', lineHeight: 1, rotation: -3 }),
      txt('EN TODA LA TIENDA', 110, 700, 880, { fontFamily: POSTER, fontSize: 72, textAlign: 'center', fill: RED, rotation: -3 }),
      cutout(C + 'scissors.webp', 780, 860, 260, 149, { rotation: -20 }),
      ...pill(250, 1050, 580, 110, INK, 'CÓDIGO: FINDE30', { ink: YEL, font: MONO, size: 50, rot: 2 }),
      txt('válido hasta el domingo a medianoche', 70, 1220, 940, { fontFamily: HAND, fontSize: 50, fill: CREAM, textAlign: 'center' }),
    ]),
  },
  {
    id: 'pr-resena', category: 'producto', name: 'Reseña de clienta', detail: 'Cita grande, cinco estrellas y foto redonda de quien opina', tags: ['reseña', 'testimonio', 'opinión', 'cliente'],
    build: () => scene(PINK, [
      txt('“', 40, -60, 400, { name: 'Comillas', fontFamily: SERIF, fontSize: 560, fill: RED, lineHeight: 1 }),
      ...stars(90, 330, 5, 78, INK),
      txt('Lo uso todos los días. Es lo mejor que he comprado este año, y lo regalé dos veces.', 80, 450, 920, {
        role: 'heading', fontFamily: SERIF, fontSize: 76, lineHeight: 1.05,
        textStyles: mix('Lo uso todos los días. Es lo mejor que he comprado este año, y lo regalé dos veces.', [['lo regalé dos veces.', { fontStyle: 'italic', fill: RED }]]),
      }),
      photo(T + 'ph-woman.webp', 80, 960, 260, 260, { round: true }),
      txt('Lucía M.', 380, 1010, 500, { fontFamily: POSTER, fontSize: 70 }),
      txt('clienta desde 2024 · compra verificada', 384, 1110, 600, { fontFamily: TYPE, fontSize: 30 }),
      doodle('heart', 900, 980, 110, 100, RED),
    ]),
  },
  {
    id: 'pr-catalogo', category: 'producto', name: 'Catálogo 2×2', detail: 'Cuatro productos en papeles de color con precios a mano', tags: ['catálogo', 'colección', 'tienda', 'precios'],
    build: () => {
      const items = [[T + 'cut-bottle.webp', 'Botella', '$24', SKY, 0.35], [T + 'cut-flower.webp', 'Flor seca', '$12', PINK, 0.55], [T + 'cut-phone.webp', 'Funda', '$18', MINT, 0.68], [T + 'cut-trophy.webp', 'Trofeo', '$40', YEL, 0.91]] as const;
      return scene(PAPER, [
        txt('LA COLECCIÓN\nDE OTOÑO', 70, 60, 940, { role: 'heading', fontFamily: POSTER, fontSize: 110, lineHeight: 0.9 }),
        ...items.flatMap(([src, n, p, c, ratio], i) => {
          const x = 70 + (i % 2) * 480, y = 330 + Math.floor(i / 2) * 500, h = 300, w = Math.round(h * ratio);
          return [
            torn(x, y, 460, 470, c, { seed: 150 + i, rotation: i % 2 ? 1.5 : -1.5 }),
            cutout(src, x + (460 - w) / 2, y + 30, w, h),
            txt(n, x + 30, y + 360, 260, { fontFamily: SERIF, fontSize: 52, name: `Nombre ${i + 1}` }),
            txt(p, x + 280, y + 350, 150, { fontFamily: HAND, fontSize: 70, fill: RED, textAlign: 'right', name: `Precio ${i + 1}` }),
          ];
        }),
      ]);
    },
  },
  {
    id: 'pr-uso', category: 'producto', name: 'Cómo se usa', detail: 'Tres viñetas tipo cómic con números en círculo', tags: ['cómo usar', 'instrucciones', 'pasos', 'tutorial'],
    build: () => {
      const panels = [[T + 'ph-coffee.webp', 'Muele', 'el grano justo antes'], [T + 'ph-food.webp', 'Prepara', 'agua a 92 °C'], [T + 'ph-desk.webp', 'Disfruta', 'sin prisas']] as const;
      return scene(ORANGE, [
        txt('CÓMO SE USA', 70, 60, 940, { role: 'heading', fontFamily: POSTER, fontSize: 140, textAlign: 'center' }),
        ...panels.flatMap(([src, t, d], i) => {
          const y = 260 + i * 350;
          return [
            rect(70, y, 940, 320, PAPER, { stroke: INK, strokeWidth: 5, name: `Viñeta ${i + 1}` }),
            photo(src, 90, y + 20, 420, 280),
            dot(470, y - 20, 100, YEL, { stroke: INK, strokeWidth: 5, name: `Círculo ${i + 1}` }),
            txt(String(i + 1), 470, y, 100, { fontFamily: POSTER, fontSize: 60, textAlign: 'center', name: `Número ${i + 1}` }),
            txt(t, 560, y + 80, 420, { fontFamily: POSTER, fontSize: 84, name: `Paso ${i + 1}` }),
            txt(d, 560, y + 190, 420, { fontFamily: HAND, fontSize: 52, name: `Detalle ${i + 1}` }),
          ];
        }),
      ]);
    },
  },
  {
    id: 'pr-artesanal', category: 'producto', name: 'Hecho a mano', detail: 'Foto cálida en polaroid, papel kraft y etiqueta con cordel', tags: ['artesanal', 'hecho a mano', 'local', 'kraft'],
    build: () => scene(KRAFT, [
      ...polaroid(T + 'ph-coffee.webp', 70, 130, 420, 600, { rot: -5, caption: 'tostado el lunes' }),
      txt('Hecho a mano,\nen pequeños lotes.', 570, 190, 460, { role: 'heading', fontFamily: SERIF, fontSize: 64, lineHeight: 1.02 }),
      doodle('loop', 600, 470, 300, 90, RED, { width: 5 }),
      torn(560, 600, 460, 330, CREAM, { rotation: 3, seed: 160 }),
      txt('Café de altura, tostado por nosotros cada semana. Nada se queda en la bodega más de 7 días.', 590, 640, 400, { role: 'body', fontFamily: TYPE, fontSize: 30, lineHeight: 1.35, rotation: 3 }),
      ...priceTag(110, 1000, 360, 170, PAPER, '$14', -6),
      txt('la bolsa de 250 g', 140, 1200, 400, { fontFamily: HAND, fontSize: 46 }),
      ...sticky(620, 1040, 380, 200, YEL, 'pídelo por mensaje', { rot: 4, size: 50 }),
    ]),
  },
  {
    id: 'pr-planes', category: 'producto', name: 'Tres planes', detail: 'Columnas de precio con cinta de «más elegido» en el centro', tags: ['planes', 'precios', 'suscripción', 'paquetes'],
    build: () => {
      const plans = [['BÁSICO', '$9', ['1 diseño', 'Soporte por correo'], SKY], ['PRO', '$29', ['5 diseños', 'Revisión en vivo', 'Plantillas'], YEL], ['EQUIPO', '$79', ['Ilimitado', '3 personas', 'Prioridad'], PINK]] as const;
      return scene(NIGHT, [
        txt('ELIGE TU PLAN', 70, 70, 940, { role: 'heading', fontFamily: POSTER, fontSize: 130, fill: CREAM, textAlign: 'center' }),
        ...plans.flatMap(([n, p, f, c], i) => {
          const x = 50 + i * 335, y = i === 1 ? 300 : 360, h = i === 1 ? 900 : 820;
          return [
            card(x, y, 310, h, c, { name: `Plan ${n}` }),
            txt(n, x, y + 50, 310, { fontFamily: POSTER, fontSize: 56, textAlign: 'center', name: `Nombre ${n}` }),
            txt(p, x, y + 140, 310, { fontFamily: SERIF, fontSize: 130, textAlign: 'center', name: `Precio ${n}` }),
            txt('al mes', x, y + 300, 310, { fontFamily: HAND, fontSize: 44, textAlign: 'center' }),
            txt(f.map(v => '✓ ' + v).join('\n'), x + 30, y + 400, 260, { fontFamily: SANS, fontSize: 32, lineHeight: 1.6, name: `Incluye ${n}` }),
          ];
        }),
        ribbon(330, 260, 420, RED),
        txt('MÁS ELEGIDO', 330, 278, 420, { fontFamily: POSTER, fontSize: 44, fill: CREAM, textAlign: 'center' }),
      ], true);
    },
  },
  {
    id: 'pr-lujo', category: 'producto', name: 'Lookbook elegante', detail: 'Foto a sangre, serif fino y mucho aire', tags: ['lujo', 'elegante', 'lookbook', 'minimal'],
    build: () => scene('#f1ece4', [
      photo(T + 'ph-bottle.webp', 0, 0, 640, 1350),
      rect(640, 0, 440, 1350, '#f1ece4', { name: 'Panel' }),
      txt('N.º 07', 690, 100, 340, { role: 'kicker', fontFamily: MONO, fontSize: 30, charSpacing: 200 }),
      txt('Esencia\nde\nlluvia', 690, 360, 360, { role: 'heading', fontFamily: SERIF, fontStyle: 'italic', fontSize: 110, lineHeight: 0.95 }),
      rect(690, 760, 120, 3, INK, { name: 'Filete' }),
      txt('Notas de cedro, musgo y piedra mojada. 50 ml.', 690, 800, 330, { role: 'body', fontFamily: SANS, fontSize: 30, lineHeight: 1.45 }),
      txt('$120', 690, 1150, 330, { fontFamily: SERIF, fontSize: 72 }),
      tape(520, 60, 220, 8),
    ]),
  },
  {
    id: 'pr-antes', category: 'producto', name: 'Antes y después', detail: 'Dos mitades con flecha central y etiquetas en cinta', tags: ['antes', 'después', 'resultado', 'transformación'],
    build: () => scene(PAPER, [
      photo(T + 'ph-desk.webp', 0, 0, 540, 1350, { name: 'Antes', imageFilter: 'bw-contrast' }),
      photo(T + 'ph-desk.webp', 540, 0, 540, 1350, { name: 'Después' }),
      rect(530, 0, 20, 1350, PAPER, { name: 'Separador' }),
      ...pill(60, 80, 220, 80, INK, 'ANTES', { ink: CREAM, font: POSTER, size: 44, rot: -4 }),
      ...pill(800, 80, 240, 80, YEL, 'DESPUÉS', { font: POSTER, size: 44, rot: 4 }),
      dot(440, 580, 200, RED, { stroke: INK, strokeWidth: 6, name: 'Botón' }),
      txt('→', 440, 600, 200, { fontFamily: POSTER, fontSize: 120, fill: CREAM, textAlign: 'center' }),
      torn(80, 1040, 920, 220, CREAM, { rotation: -1, seed: 170 }),
      txt('Organizador de escritorio: 7 días después', 120, 1110, 840, { role: 'heading', fontFamily: SERIF, fontSize: 56, rotation: -1 }),
    ]),
  },
  {
    id: 'pr-envio', category: 'producto', name: 'Envío gratis', detail: 'Cartel cobalto con cohete y letras gigantes en dos tonos', tags: ['envío', 'gratis', 'promoción', 'entrega'],
    build: () => scene(BLUE, [
      halftone(500, 0, 580, 900, 'rgba(246,194,28,0.35)', { size: 8, gap: 22 }),
      txt('ENVÍO\nGRATIS', 60, 120, 900, {
        role: 'heading', fontFamily: POSTER, fontSize: 290, fill: CREAM, lineHeight: 0.86,
        textStyles: mix('ENVÍO\nGRATIS', [['GRATIS', { fill: YEL }]]),
      }),
      cutout(T + 'cut-rocket.webp', 800, 560, 230, 404, { rotation: 18 }),
      doodle('rays', 800, 1010, 180, 160, YEL, { width: 6 }),
      txt('en pedidos desde $40', 70, 820, 620, { fontFamily: SERIF, fontStyle: 'italic', fontSize: 70, fill: CREAM }),
      ...pill(70, 1080, 520, 110, YEL, 'COMPRA EN LA BIO ↗', { font: POSTER, size: 50, rot: -2 }),
    ]),
  },
  {
    id: 'pr-pack', category: 'producto', name: 'Arma tu pack', detail: 'Productos sumados con signos gigantes y el total con descuento', tags: ['pack', 'combo', 'regalo', 'bundle'],
    build: () => scene(LILAC, [
      txt('EL PACK REGALO', 70, 70, 940, { role: 'heading', fontFamily: POSTER, fontSize: 130, textAlign: 'center' }),
      dot(40, 330, 330, PAPER, { stroke: INK, strokeWidth: 4, name: 'Fondo 1' }),
      cutout(T + 'cut-bottle.webp', 150, 350, 102, 290),
      txt('+', 360, 400, 100, { fontFamily: POSTER, fontSize: 160, textAlign: 'center' }),
      dot(460, 330, 330, PAPER, { stroke: INK, strokeWidth: 4, name: 'Fondo 2' }),
      cutout(T + 'cut-flower.webp', 545, 350, 160, 290),
      txt('+', 790, 400, 100, { fontFamily: POSTER, fontSize: 160, textAlign: 'center' }),
      cutout(T + 'cut-trophy.webp', 860, 380, 200, 220, { rotation: 8 }),
      txt('=', 70, 700, 940, { fontFamily: POSTER, fontSize: 180, textAlign: 'center', lineHeight: 1 }),
      card(170, 920, 740, 300, YEL, { rotation: -2 }),
      txt('$76', 200, 950, 340, { name: 'Precio anterior', fontFamily: POSTER, fontSize: 100, fill: 'rgba(21,19,15,0.55)', textAlign: 'center', rotation: -2 }),
      doodle('cross', 250, 950, 240, 110, RED, { width: 7 }),
      txt('$59', 520, 930, 360, { role: 'body', fontFamily: POSTER, fontSize: 180, fill: RED, textAlign: 'center', rotation: -2 }),
      txt('ahorras $17 · envuelto para regalo', 70, 1250, 940, { fontFamily: HAND, fontSize: 50, textAlign: 'center' }),
    ]),
  },
];
