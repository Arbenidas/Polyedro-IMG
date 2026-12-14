import type { CollageTemplate } from '../collage-templates';
import {
  BLUE, CREAM, HAND, INK, KRAFT, LILAC, MINT, MONO, NEWS, NIGHT, ORANGE, PAPER, PINK, POSTER, RED, SANS, SERIF, SKY, TYPE, YEL,
  HARD, SOFT, burst, card, cutout, doodle, dot, halftone, mix, photo, pill, polaroid, rect, scene, sticky, svgEl, tape, torn, txt, type E,
} from '../collage-kit';

const T = '/ui/templates/';
const C = '/ui/collage/';
const P = '/showrooms/showroom-productos/img/uno/';
const CAT = '/showrooms/showroom-catalogo/img/input/';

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
  {
    id: 'pr-uno-portada', category: 'producto', name: 'Un producto · Portada', detail: 'Foto a sangre con titular limpio arriba, precio destacado y aire editorial', tags: ['catálogo', 'producto', 'portada', 'editorial', 'precio'],
    build: () => scene('#F4F1EA', [
      photo(P + 'onda-buds-1.jpg', 0, 0, 1080, 1350, { name: 'Foto del producto' }),
      rect(0, 0, 1080, 560, 'rgba(244,241,234,0.78)', { name: 'Velo superior' }),
      txt('TU MARCA · NUEVO', 70, 74, 620, { role: 'kicker', fontFamily: MONO, fontSize: 28, charSpacing: 140, fill: '#2B3A2E' }),
      txt('01 / 06', 840, 74, 170, { fontFamily: MONO, fontSize: 26, textAlign: 'right', fill: '#2B3A2E', name: 'Folio' }),
      txt('Silencio cuando\nlo necesitas', 70, 140, 940, {
        role: 'heading', fontFamily: SANS, fontWeight: 800, fontSize: 94, lineHeight: 0.96, fill: INK,
        textStyles: mix('Silencio cuando\nlo necesitas', [['lo necesitas', { fill: '#4E7A56' }]]),
      }),
      txt('Cancelación de ruido activa y 30 h de batería.', 70, 360, 760, { role: 'body', fontFamily: SANS, fontSize: 34, fill: '#2C2A26' }),
      txt('$59', 70, 430, 260, { fontFamily: SANS, fontWeight: 800, fontSize: 64, fill: '#4E7A56', name: 'Precio' }),
      txt('Desliza →', 760, 448, 250, { fontFamily: MONO, fontSize: 28, textAlign: 'right', fill: INK, name: 'Desliza' }),
    ]),
  },
  {
    id: 'pr-uno-revista', category: 'producto', name: 'Un producto · Revista (A)', detail: 'Foto grande arriba con marco limpio, título, precio y especificaciones abajo', tags: ['catálogo', 'producto', 'revista', 'ficha', 'specs'],
    build: () => scene('#F5F2EB', [
      txt('TU MARCA', 70, 58, 480, { role: 'kicker', fontFamily: SANS, fontWeight: 700, fontSize: 32, fill: INK }),
      txt('02 / 06', 840, 62, 170, { fontFamily: MONO, fontSize: 26, textAlign: 'right', fill: '#6B665E', name: 'Folio' }),
      photo(P + 'barro-taza-2.jpg', 70, 130, 940, 780, { radius: 22, name: 'Foto principal' }),
      txt('Torneada a mano', 70, 955, 680, { role: 'heading', fontFamily: SANS, fontWeight: 800, fontSize: 68, fill: INK }),
      txt('$24', 770, 950, 240, { fontFamily: SANS, fontWeight: 800, fontSize: 72, textAlign: 'right', fill: '#D94E2A', name: 'Precio' }),
      txt('Gres esmaltado en pequeños lotes. Cada taza sale del torno con forma única.', 70, 1050, 880, { role: 'body', fontFamily: SANS, fontSize: 32, lineHeight: 1.3, fill: '#4A4640' }),
      rect(70, 1170, 940, 2, 'rgba(21,19,15,0.2)', { name: 'Separador' }),
      txt('CAPACIDAD · 350 ml     MATERIAL · Gres     LAVAVAJILLAS · Sí', 70, 1205, 940, { fontFamily: MONO, fontSize: 24, fill: '#57534E', name: 'Specs' }),
    ]),
  },
  {
    id: 'pr-uno-columna', category: 'producto', name: 'Un producto · Columna (B)', detail: 'Mitad izquierda texto, precio y tabla de specs; mitad derecha foto a sangre', tags: ['catálogo', 'producto', 'columna', 'specs', 'cosmética'],
    build: () => scene('#F4EFE6', [
      photo(P + 'lua-serum-4.jpg', 470, 0, 610, 1350, { name: 'Foto lateral' }),
      rect(0, 0, 490, 1350, '#F4EFE6', { name: 'Columna izquierda' }),
      txt('TU MARCA', 56, 74, 380, { role: 'kicker', fontFamily: SERIF, fontSize: 38, fill: INK }),
      rect(56, 150, 70, 4, '#B86B35', { name: 'Acento' }),
      txt('Lo que\nlleva dentro', 56, 210, 400, { role: 'heading', fontFamily: SERIF, fontSize: 74, lineHeight: 1.02, fill: INK }),
      txt('Niacinamida 5% y ácido hialurónico puro. Sin perfume añadido.', 56, 420, 390, { role: 'body', fontFamily: SANS, fontSize: 30, lineHeight: 1.35, fill: '#4A433B' }),
      txt('$28', 56, 610, 360, { fontFamily: SANS, fontWeight: 800, fontSize: 82, fill: '#B86B35', name: 'Precio' }),
      rect(56, 740, 380, 2, 'rgba(21,19,15,0.18)', { name: 'Línea 1' }),
      txt('Tamaño · 30 ml', 56, 768, 380, { fontFamily: MONO, fontSize: 25, fill: INK, name: 'Spec 1' }),
      rect(56, 825, 380, 2, 'rgba(21,19,15,0.18)', { name: 'Línea 2' }),
      txt('Piel · Todas', 56, 853, 380, { fontFamily: MONO, fontSize: 25, fill: INK, name: 'Spec 2' }),
      rect(56, 910, 380, 2, 'rgba(21,19,15,0.18)', { name: 'Línea 3' }),
      txt('Uso · Noche', 56, 938, 380, { fontFamily: MONO, fontSize: 25, fill: INK, name: 'Spec 3' }),
      txt('@tumarca · 04 / 06', 56, 1230, 380, { fontFamily: MONO, fontSize: 24, fill: '#6E655B', name: 'Pie' }),
    ]),
  },
  {
    id: 'pr-uno-sobre-foto', category: 'producto', name: 'Un producto · Sobre la foto (C)', detail: 'Foto a sangre en primer plano con titular blanco bold y precio grande abajo', tags: ['catálogo', 'producto', 'foto', 'oscuro', 'editorial'],
    build: () => scene(NIGHT, [
      photo(P + 'lua-serum-3.jpg', 0, 0, 1080, 1350, { name: 'Foto primer plano' }),
      rect(0, 820, 1080, 530, 'rgba(18,15,12,0.68)', { name: 'Velo inferior' }),
      txt('TU MARCA', 70, 68, 420, { role: 'kicker', fontFamily: SERIF, fontSize: 38, fill: CREAM }),
      txt('03 / 06', 840, 74, 170, { fontFamily: MONO, fontSize: 26, textAlign: 'right', fill: CREAM, name: 'Folio' }),
      txt('Textura ligera', 70, 920, 680, { role: 'heading', fontFamily: SANS, fontWeight: 800, fontSize: 82, lineHeight: 0.98, fill: '#FFFFFF' }),
      txt('$28', 770, 915, 240, { fontFamily: SANS, fontWeight: 800, fontSize: 82, textAlign: 'right', fill: '#FFFFFF', name: 'Precio' }),
      txt('Se absorbe en segundos, sin dejar sensación grasa.', 70, 1040, 880, { role: 'body', fontFamily: SANS, fontSize: 34, fill: '#E8E2D8' }),
      txt('@tumarca', 70, 1220, 400, { fontFamily: MONO, fontSize: 26, fill: '#C9C0B5', name: 'Usuario' }),
    ]),
  },
  {
    id: 'pr-uno-ficha-final', category: 'producto', name: 'Un producto · Ficha final', detail: 'Lámina de cierre con nombre, foto limpia al centro, precio gigante y CTA WhatsApp', tags: ['catálogo', 'producto', 'cierre', 'ficha', 'whatsapp'],
    build: () => scene('#F7F5F0', [
      txt('TU MARCA', 70, 58, 420, { role: 'kicker', fontFamily: SANS, fontWeight: 700, fontSize: 30, fill: INK }),
      txt('06 / 06', 840, 60, 170, { fontFamily: MONO, fontSize: 26, textAlign: 'right', fill: '#6B665E', name: 'Folio' }),
      txt('Taza Mar', 70, 125, 940, { role: 'heading', fontFamily: SANS, fontWeight: 800, fontSize: 108, textAlign: 'center', fill: INK }),
      photo(P + 'barro-taza-1.jpg', 210, 275, 660, 620, { radius: 28, name: 'Foto del producto' }),
      txt('$24', 80, 955, 280, { fontFamily: SANS, fontWeight: 800, fontSize: 96, fill: '#D94E2A', name: 'Precio' }),
      txt('CAPACIDAD\n350 ml', 390, 975, 190, { fontFamily: MONO, fontSize: 26, lineHeight: 1.35, fill: INK, name: 'Spec 1' }),
      txt('MATERIAL\nGres', 610, 975, 190, { fontFamily: MONO, fontSize: 26, lineHeight: 1.35, fill: INK, name: 'Spec 2' }),
      txt('ENVÍO\n24–48 h', 820, 975, 190, { fontFamily: MONO, fontSize: 26, lineHeight: 1.35, fill: INK, name: 'Spec 3' }),
      ...pill(210, 1140, 660, 108, '#D94E2A', 'PÍDELO POR WHATSAPP →', { ink: '#FFFFFF', font: SANS, size: 38 }),
    ]),
  },
  {
    id: 'pr-streetwear-drop', category: 'producto', name: 'Catálogo · Drop Streetwear', detail: 'Foto urbana a sangre, titular condensado en bloque morado, precio y tallas', tags: ['streetwear', 'ropa', 'tenis', 'catálogo', 'urbano'],
    build: () => scene('#15131A', [
      photo('/showrooms/showroom-zona-urbanas/img/capas-zu-camisas-1.jpg', 0, 0, 1080, 1350, { name: 'Foto de prenda' }),
      rect(0, 760, 1080, 590, 'rgba(21,19,26,0.78)', { name: 'Velo inferior' }),
      ...pill(70, 70, 320, 74, '#7C5CFF', 'NUEVO DROP', { ink: '#FFFFFF', font: POSTER, size: 42 }),
      card(70, 810, 940, 440, '#7C5CFF', { radius: 24, name: 'Tarjeta streetwear' }),
      txt('CAMISAS URBANAS', 110, 845, 860, { role: 'heading', fontFamily: POSTER, fontSize: 108, fill: '#FFFFFF', lineHeight: 0.95 }),
      txt('Algodón pesado 260 g · Corte boxy oversize · Tallas S a XL', 110, 975, 860, { role: 'body', fontFamily: SANS, fontSize: 32, fill: '#F3EEFF' }),
      txt('$35', 110, 1075, 240, { fontFamily: POSTER, fontSize: 112, fill: '#FFF3A6', name: 'Precio' }),
      ...pill(560, 1095, 410, 96, '#15131A', 'PEDIR POR DM →', { ink: '#FFFFFF', font: POSTER, size: 44 }),
    ]),
  },
  {
    id: 'pr-denim-portada', category: 'producto', name: 'Moda · Portada colección', detail: 'Foto de modelo a sangre, tarjeta azul marino abajo y 4 miniaturas de cortes', tags: ['moda', 'ropa', 'denim', 'catálogo', 'colección', 'portada'],
    build: () => scene('#1B2B4B', [
      photo(CAT + 'denim-baggy.jpg', 0, 0, 1080, 1350, { name: 'Foto principal' }),
      ...pill(64, 64, 320, 74, '#1B2B4B', 'DENIM / LAB', { ink: '#FFFFFF', font: MONO, size: 32 }),
      card(64, 860, 952, 410, '#1B2B4B', { radius: 24, name: 'Tarjeta colección' }),
      txt('NUEVA COLECCIÓN', 108, 900, 500, { role: 'kicker', fontFamily: SANS, fontWeight: 700, fontSize: 24, charSpacing: 120, fill: '#B8C7E0' }),
      txt('ENCUENTRA TU FIT', 108, 945, 520, { role: 'heading', fontFamily: POSTER, fontSize: 82, lineHeight: 0.96, fill: '#FFFFFF' }),
      txt('Cuatro cortes, un mismo denim.', 108, 1045, 500, { role: 'body', fontFamily: SANS, fontSize: 30, fill: '#DCE4F2' }),
      txt('@tumarca · Desliza para ver los 4 cortes →', 108, 1200, 520, { fontFamily: MONO, fontSize: 22, fill: '#9EB3D6', name: 'Pie' }),
      photo(CAT + 'denim-recto.jpg', 660, 895, 155, 165, { radius: 12, name: 'Miniatura 1' }),
      photo(CAT + 'denim-baggy.jpg', 830, 895, 155, 165, { radius: 12, name: 'Miniatura 2' }),
      photo(CAT + 'denim-cargo.jpg', 660, 1075, 155, 165, { radius: 12, name: 'Miniatura 3' }),
      photo(CAT + 'denim-chino.jpg', 830, 1075, 155, 165, { radius: 12, name: 'Miniatura 4' }),
    ]),
  },
  {
    id: 'pr-denim-tallas', category: 'producto', name: 'Moda · Ficha con tallas', detail: 'Prenda arriba, tarjeta azul marino con etiqueta de fit, precio grande y tallas', tags: ['moda', 'ropa', 'denim', 'tallas', 'precio', 'ficha'],
    build: () => scene('#1B2B4B', [
      photo(CAT + 'denim-recto.jpg', 0, 0, 1080, 1350, { name: 'Foto de prenda' }),
      ...pill(64, 64, 320, 74, '#1B2B4B', 'DENIM / LAB', { ink: '#FFFFFF', font: MONO, size: 32 }),
      card(64, 830, 952, 440, '#1B2B4B', { radius: 24, name: 'Tarjeta de ficha' }),
      txt('ENCUENTRA TU FIT', 108, 868, 520, { role: 'kicker', fontFamily: SANS, fontWeight: 700, fontSize: 22, charSpacing: 120, fill: '#B8C7E0' }),
      ...pill(108, 912, 230, 52, '#F4B63D', 'FIT RECTO', { ink: '#15130F', font: POSTER, size: 30 }),
      txt('Jean Recto Clásico', 108, 984, 560, { role: 'heading', fontFamily: SANS, fontWeight: 800, fontSize: 58, fill: '#FFFFFF' }),
      txt('Denim 13 oz, tiro medio y pierna recta.', 108, 1062, 560, { role: 'body', fontFamily: SANS, fontSize: 28, fill: '#DCE4F2' }),
      card(710, 895, 260, 175, '#FFFFFF', { radius: 16, name: 'Caja precio' }),
      txt('$49', 710, 922, 260, { fontFamily: POSTER, fontSize: 118, textAlign: 'center', fill: '#1B2B4B', name: 'Precio' }),
      txt('TALLAS', 108, 1168, 120, { fontFamily: MONO, fontSize: 24, fill: '#B8C7E0', name: 'Etiqueta tallas' }),
      ...pill(230, 1152, 68, 56, '#DCE4F2', '28', { ink: '#1B2B4B', font: SANS, size: 28 }),
      ...pill(310, 1152, 68, 56, '#DCE4F2', '30', { ink: '#1B2B4B', font: SANS, size: 28 }),
      ...pill(390, 1152, 68, 56, '#DCE4F2', '32', { ink: '#1B2B4B', font: SANS, size: 28 }),
      ...pill(470, 1152, 68, 56, '#DCE4F2', '34', { ink: '#1B2B4B', font: SANS, size: 28 }),
      ...pill(550, 1152, 68, 56, '#DCE4F2', '36', { ink: '#1B2B4B', font: SANS, size: 28 }),
      txt('02 / 06', 820, 1168, 150, { fontFamily: MONO, fontSize: 24, textAlign: 'right', fill: '#B8C7E0', name: 'Folio' }),
    ]),
  },
  {
    id: 'pr-norte-ficha', category: 'producto', name: 'Tech · Ficha técnica con cuotas', detail: 'Foto de dispositivo, tarjeta oscura, precio naranja, 3 specs y CTA en cuotas', tags: ['tecnología', 'laptop', 'ficha', 'specs', 'cuotas', 'catálogo'],
    build: () => scene('#0E172A', [
      photo(CAT + 'norte-book14.jpg', 0, 0, 1080, 1350, { name: 'Foto del dispositivo' }),
      ...pill(64, 64, 260, 74, '#0E172A', '▲ NORTE', { ink: '#FFFFFF', font: SANS, size: 32 }),
      card(64, 750, 952, 525, '#0E172A', { radius: 26, name: 'Tarjeta técnica' }),
      txt('FICHA TÉCNICA', 106, 788, 420, { role: 'kicker', fontFamily: MONO, fontSize: 24, charSpacing: 120, fill: '#94A3B8' }),
      txt('Norte Book 14', 106, 828, 560, { role: 'heading', fontFamily: SANS, fontWeight: 800, fontSize: 66, fill: '#FFFFFF' }),
      txt('o 12 cuotas de $74,92 sin interés', 106, 908, 560, { fontFamily: SANS, fontSize: 28, fill: '#CBD5E1', name: 'Cuotas' }),
      txt('Laptop de 1,2 kg con 16 GB de RAM y SSD de 512 GB.', 106, 950, 860, { role: 'body', fontFamily: SANS, fontSize: 26, fill: '#94A3B8' }),
      ...pill(690, 800, 285, 110, '#FF5A2C', '$899', { ink: '#FFFFFF', font: SANS, size: 62 }),
      card(106, 1005, 275, 112, '#FFFFFF', { radius: 14, name: 'Spec 1 caja' }),
      txt('RAM\n16 GB', 128, 1020, 230, { fontFamily: SANS, fontWeight: 700, fontSize: 30, lineHeight: 1.2, fill: '#0E172A', name: 'Spec 1' }),
      card(402, 1005, 275, 112, '#FFFFFF', { radius: 14, name: 'Spec 2 caja' }),
      txt('SSD\n512 GB', 424, 1020, 230, { fontFamily: SANS, fontWeight: 700, fontSize: 30, lineHeight: 1.2, fill: '#0E172A', name: 'Spec 2' }),
      card(698, 1005, 275, 112, '#FFFFFF', { radius: 14, name: 'Spec 3 caja' }),
      txt('Batería\n14 h', 720, 1020, 230, { fontFamily: SANS, fontWeight: 700, fontSize: 30, lineHeight: 1.2, fill: '#0E172A', name: 'Spec 3' }),
      ...pill(106, 1142, 868, 98, '#2563EB', 'Comprar en cuotas · 12 sin interés →', { ink: '#FFFFFF', font: SANS, size: 34 }),
    ]),
  },
  {
    id: 'pr-norte-oferta', category: 'producto', name: 'Tech · Oferta con descuento', detail: 'Foto de gadget, círculo azul de descuento, tarjeta oscura, precio oferta y 3 specs', tags: ['tecnología', 'tablet', 'oferta', 'descuento', 'specs', 'catálogo'],
    build: () => scene('#0E172A', [
      photo(CAT + 'norte-tab.jpg', 0, 0, 1080, 1350, { name: 'Foto del gadget' }),
      ...pill(64, 64, 260, 74, '#0E172A', '▲ NORTE', { ink: '#FFFFFF', font: SANS, size: 32 }),
      dot(780, 56, 236, '#2563EB', { name: 'Círculo descuento' }),
      txt('-13%', 780, 130, 236, { fontFamily: SANS, fontWeight: 800, fontSize: 74, textAlign: 'center', fill: '#FFFFFF', name: 'Descuento' }),
      card(64, 780, 952, 495, '#0E172A', { radius: 26, name: 'Tarjeta oferta' }),
      txt('OFERTA DE LA SEMANA', 106, 816, 480, { role: 'kicker', fontFamily: MONO, fontSize: 24, charSpacing: 120, fill: '#94A3B8' }),
      txt('Norte Tab 11', 106, 856, 440, { role: 'heading', fontFamily: SANS, fontWeight: 800, fontSize: 62, fill: '#FFFFFF' }),
      ...pill(530, 852, 210, 84, '#FF5A2C', '$349', { ink: '#FFFFFF', font: SANS, size: 48 }),
      txt('Antes $399', 760, 876, 210, { fontFamily: SANS, fontSize: 30, fill: '#94A3B8', name: 'Precio anterior' }),
      txt('Tablet de 11" con lápiz incluido.', 106, 945, 860, { role: 'body', fontFamily: SANS, fontSize: 28, fill: '#CBD5E1' }),
      card(106, 1002, 275, 106, '#FFFFFF', { radius: 14, name: 'Spec 1 caja' }),
      txt('Pantalla\n11" 2K', 128, 1016, 230, { fontFamily: SANS, fontWeight: 700, fontSize: 28, lineHeight: 1.2, fill: '#0E172A', name: 'Spec 1' }),
      card(402, 1002, 275, 106, '#FFFFFF', { radius: 14, name: 'Spec 2 caja' }),
      txt('Lápiz\nIncluido', 424, 1016, 230, { fontFamily: SANS, fontWeight: 700, fontSize: 28, lineHeight: 1.2, fill: '#0E172A', name: 'Spec 2' }),
      card(698, 1002, 275, 106, '#FFFFFF', { radius: 14, name: 'Spec 3 caja' }),
      txt('Batería\n10 h', 720, 1016, 230, { fontFamily: SANS, fontWeight: 700, fontSize: 28, lineHeight: 1.2, fill: '#0E172A', name: 'Spec 3' }),
      ...pill(106, 1134, 868, 98, '#2563EB', 'Llévala con lápiz incluido · 12 cuotas →', { ink: '#FFFFFF', font: SANS, size: 32 }),
    ]),
  },
  {
    id: 'pr-zu-camisa', category: 'producto', name: 'Streetwear · Ficha prenda', detail: 'Foto limpia de prenda, círculo morado de precio, barra negra y tallas S M L XL', tags: ['streetwear', 'ropa', 'camiseta', 'tallas', 'precio', 'catálogo'],
    build: () => scene('#EAE8E4', [
      photo(CAT + 'zu-firsthope.jpg', 0, 0, 1080, 1280, { name: 'Foto de prenda' }),
      ...pill(830, 56, 180, 54, '#15131A', '03 / 06', { ink: '#FFFFFF', font: MONO, size: 24 }),
      dot(790, 130, 210, '#8B6EFF', { name: 'Círculo precio' }),
      txt('PRECIO\n$28', 790, 178, 210, { fontFamily: SANS, fontWeight: 800, fontSize: 44, lineHeight: 1.05, textAlign: 'center', fill: '#FFFFFF', name: 'Precio' }),
      rect(56, 940, 210, 42, '#8B6EFF', { name: 'Etiqueta' }),
      txt('CAMISETA', 70, 948, 190, { role: 'kicker', fontFamily: MONO, fontSize: 22, fill: '#FFFFFF' }),
      rect(56, 982, 620, 100, '#15131A', { name: 'Barra nombre' }),
      txt('FIRST HOPE', 80, 996, 580, { role: 'heading', fontFamily: POSTER, fontSize: 82, fill: '#FFFFFF', lineHeight: 1 }),
      rect(56, 1082, 760, 54, '#FFFFFF', { name: 'Barra descripción' }),
      txt('Oversize de algodón pesado con estampado gráfico.', 74, 1094, 720, { role: 'body', fontFamily: SANS, fontSize: 25, fill: '#15131A' }),
      ...pill(56, 1152, 130, 52, '#15131A', 'TALLAS', { ink: '#FFFFFF', font: MONO, size: 22 }),
      ...pill(200, 1152, 62, 52, '#FFFFFF', 'S', { ink: '#15131A', font: SANS, size: 26 }),
      ...pill(274, 1152, 62, 52, '#FFFFFF', 'M', { ink: '#15131A', font: SANS, size: 26 }),
      ...pill(348, 1152, 62, 52, '#FFFFFF', 'L', { ink: '#15131A', font: SANS, size: 26 }),
      ...pill(422, 1152, 68, 52, '#FFFFFF', 'XL', { ink: '#15131A', font: SANS, size: 26 }),
      rect(0, 1265, 1080, 85, '#8B6EFF', { name: 'Cinta inferior' }),
      txt('TU TIENDA · STREETWEAR · PEDIDOS POR WHATSAPP', 40, 1292, 1000, { fontFamily: MONO, fontSize: 24, textAlign: 'center', fill: '#FFFFFF', name: 'Pie' }),
    ]),
  },
  {
    id: 'pr-zu-tenis', category: 'producto', name: 'Streetwear · Ficha tenis', detail: 'Foto de tenis en tienda, precio circular morado, bloque negro y cinta inferior', tags: ['streetwear', 'tenis', 'sneakers', 'precio', 'catálogo'],
    build: () => scene('#15131A', [
      photo(CAT + 'zu-nb9060.jpg', 0, 0, 1080, 1280, { name: 'Foto de tenis' }),
      ...pill(830, 56, 180, 54, '#15131A', '03 / 06', { ink: '#FFFFFF', font: MONO, size: 24 }),
      dot(790, 130, 210, '#8B6EFF', { name: 'Círculo precio' }),
      txt('PRECIO\n$70', 790, 178, 210, { fontFamily: SANS, fontWeight: 800, fontSize: 44, lineHeight: 1.05, textAlign: 'center', fill: '#FFFFFF', name: 'Precio' }),
      rect(56, 975, 160, 42, '#8B6EFF', { name: 'Etiqueta' }),
      txt('TENIS', 70, 983, 140, { role: 'kicker', fontFamily: MONO, fontSize: 22, fill: '#FFFFFF' }),
      rect(56, 1017, 560, 102, '#15131A', { name: 'Barra modelo' }),
      txt('NB 9060', 80, 1030, 520, { role: 'heading', fontFamily: POSTER, fontSize: 86, fill: '#FFFFFF', lineHeight: 1 }),
      rect(56, 1119, 820, 58, '#FFFFFF', { name: 'Barra detalle' }),
      txt('Suela chunky, malla y gamuza en blanco, negro y azul.', 74, 1134, 780, { role: 'body', fontFamily: SANS, fontSize: 26, fill: '#15131A' }),
      rect(0, 1265, 1080, 85, '#8B6EFF', { name: 'Cinta inferior' }),
      txt('TU TIENDA · STREETWEAR · PEDIDOS POR WHATSAPP', 40, 1292, 1000, { fontFamily: MONO, fontSize: 24, textAlign: 'center', fill: '#FFFFFF', name: 'Pie' }),
    ]),
  },
  {
    id: 'pr-zu-grid', category: 'producto', name: 'Streetwear · Grilla 2×2 («¿Cuál te llevas?»)', detail: 'Cierre de catálogo con 4 productos en grilla 2×2, precios morados y CTA WhatsApp', tags: ['streetwear', 'catálogo', 'cierre', 'comparativa', 'grid', 'whatsapp'],
    build: () => scene('#15131A', [
      txt('06 / 06', 840, 62, 170, { fontFamily: MONO, fontSize: 26, textAlign: 'right', fill: '#C4B5FD', name: 'Folio' }),
      rect(64, 150, 660, 104, '#FFFFFF', { name: 'Bloque título 1' }),
      txt('¿CUÁL TE', 88, 164, 620, { role: 'heading', fontFamily: POSTER, fontSize: 88, fill: '#15131A', lineHeight: 1 }),
      rect(64, 260, 520, 104, '#8B6EFF', { name: 'Bloque título 2' }),
      txt('LLEVAS?', 88, 274, 480, { fontFamily: POSTER, fontSize: 88, fill: '#FFFFFF', lineHeight: 1, name: 'Título línea 2' }),
      photo(CAT + 'zu-emblema.jpg', 64, 410, 460, 310, { radius: 14, name: 'Producto 1' }),
      ...pill(84, 650, 120, 52, '#8B6EFF', '$28', { ink: '#FFFFFF', font: SANS, size: 28 }),
      photo(CAT + 'zu-firsthope.jpg', 556, 410, 460, 310, { radius: 14, name: 'Producto 2' }),
      ...pill(576, 650, 120, 52, '#8B6EFF', '$28', { ink: '#FFFFFF', font: SANS, size: 28 }),
      photo(CAT + 'zu-forever.jpg', 64, 750, 460, 310, { radius: 14, name: 'Producto 3' }),
      ...pill(84, 990, 120, 52, '#8B6EFF', '$28', { ink: '#FFFFFF', font: SANS, size: 28 }),
      photo(CAT + 'zu-hellstar.jpg', 556, 750, 460, 310, { radius: 14, name: 'Producto 4' }),
      ...pill(576, 990, 120, 52, '#8B6EFF', '$35', { ink: '#FFFFFF', font: SANS, size: 28 }),
      card(64, 1105, 952, 110, '#FFFFFF', { radius: 14, name: 'Caja CTA' }),
      txt('Pide la tuya por WhatsApp · Envíos a todo el país', 96, 1142, 740, { role: 'body', fontFamily: SANS, fontWeight: 700, fontSize: 30, fill: '#15131A' }),
      ...pill(850, 1126, 140, 68, '#8B6EFF', 'IR →', { ink: '#FFFFFF', font: POSTER, size: 36 }),
      rect(0, 1265, 1080, 85, '#8B6EFF', { name: 'Cinta inferior' }),
      txt('TU TIENDA · STREETWEAR · PEDIDOS POR WHATSAPP', 40, 1292, 1000, { fontFamily: MONO, fontSize: 24, textAlign: 'center', fill: '#FFFFFF', name: 'Pie' }),
    ]),
  },
];
