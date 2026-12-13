import type { CollageTemplate } from '../collage-templates';
import {
  BLUE, CREAM, GREEN, HAND, INK, KRAFT, LILAC, MINT, MONO, NEWS, NIGHT, ORANGE, PAPER, PINK, POSTER, RED, SANS, SERIF, SKY, TYPE, YEL,
  HARD, at, burst, card, cutout, doodle, dot, gridPaper, halftone, mix, pill, rect, scene, sticky, svgEl, tape, torn, txt, type E,
} from '../collage-kit';

const T = '/ui/templates/';
const C = '/ui/collage/';

const svg = (name: string, w: number, h: number, body: string, x: number, y: number, o: Partial<E> = {}) =>
  svgEl(name, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`, x, y, w, h, o);

/** Flecha recta de tinta con punta, de un punto a otro (en coordenadas del lienzo). */
function arrow(x1: number, y1: number, x2: number, y2: number, color = INK, width = 7, dashed = false): E {
  const x = Math.min(x1, x2) - 30, y = Math.min(y1, y2) - 30;
  const w = Math.abs(x2 - x1) + 60, h = Math.abs(y2 - y1) + 60;
  const ax = x1 - x, ay = y1 - y, bx = x2 - x, by = y2 - y;
  const ang = Math.atan2(by - ay, bx - ax), L = 26;
  const p1 = [bx - L * Math.cos(ang - 0.5), by - L * Math.sin(ang - 0.5)], p2 = [bx - L * Math.cos(ang + 0.5), by - L * Math.sin(ang + 0.5)];
  const dash = dashed ? ' stroke-dasharray="14 12"' : '';
  return svg('Flecha', w, h, `<path d="M${ax},${ay}L${bx},${by}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" fill="none"${dash}/><path d="M${p1[0]},${p1[1]}L${bx},${by}L${p2[0]},${p2[1]}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`, x, y);
}

/** Etiqueta centrada en una caja. */
const label = (text: string, x: number, y: number, w: number, o: Partial<E> = {}) => txt(text, x, y, w, { textAlign: 'center', ...o });

/** Diagramas: flujos, ciclos, matrices, embudos y mapas, armados con papel y tinta. */
export const DIAGRAM_TEMPLATES: CollageTemplate[] = [
  {
    id: 'dg-flujo', category: 'diagrama', name: 'Flujo de 4 pasos', detail: 'Cajas de papel en zigzag unidas por flechas de tinta', tags: ['flujo', 'proceso', 'pasos', 'workflow'],
    build: () => {
      const boxes = [[80, 330, YEL, 'IDEA', 'Anota todo'], [580, 450, PINK, 'BOCETO', 'Rápido y feo'], [80, 780, SKY, 'DISEÑO', 'Limpia y ordena'], [580, 900, MINT, 'PUBLICA', 'Y mide']] as const;
      return scene(PAPER, [
        gridPaper(0, 0, 1080, 1350, 'rgba(34,87,212,0.14)', 45),
        txt('DE LA IDEA AL POST', 80, 80, 920, { role: 'heading', fontFamily: POSTER, fontSize: 120, lineHeight: 0.92 }),
        txt('mi flujo, sin adornos', 84, 222, 600, { role: 'kicker', fontFamily: HAND, fontSize: 56, fill: RED }),
        arrow(500, 440, 580, 520), arrow(700, 680, 480, 790), arrow(500, 890, 580, 970),
        ...boxes.flatMap(([x, y, c, t, d], i) => [
          card(x, y, 420, 230, c, { rotation: i % 2 ? 1.5 : -1.5, name: `Caja ${i + 1}` }),
          dot(x - 26, y - 26, 80, INK, { name: `Círculo ${i + 1}` }),
          label(String(i + 1), x - 26, y - 14, 80, { fontFamily: POSTER, fontSize: 52, fill: CREAM, name: `Número ${i + 1}` }),
          label(t, x, y + 50, 420, { fontFamily: POSTER, fontSize: 74, rotation: i % 2 ? 1.5 : -1.5, name: `Paso ${i + 1}` }),
          label(d, x, y + 150, 420, { fontFamily: HAND, fontSize: 46, rotation: i % 2 ? 1.5 : -1.5, name: `Nota ${i + 1}` }),
        ]),
        cutout(C + 'pencil.webp', 120, 1130, 220, 209, { rotation: -20 }),
      ]);
    },
  },
  {
    id: 'dg-ciclo', category: 'diagrama', name: 'Ciclo que se repite', detail: 'Cuatro etapas alrededor de un círculo discontinuo', tags: ['ciclo', 'circular', 'repetir', 'hábito'],
    build: () => {
      const cx = 540, cy = 780, r = 330;
      const stages = [['CREA', YEL, -90], ['COMPARTE', PINK, 0], ['ESCUCHA', SKY, 90], ['MEJORA', MINT, 180]] as const;
      return scene(NIGHT, [
        txt('EL CICLO DEL\nCONTENIDO', 70, 70, 940, { role: 'heading', fontFamily: POSTER, fontSize: 124, fill: CREAM, lineHeight: 0.9, textAlign: 'center' }),
        svg('Círculo del ciclo', 2 * r + 40, 2 * r + 40, `<circle cx="${r + 20}" cy="${r + 20}" r="${r}" fill="none" stroke="${CREAM}" stroke-width="5" stroke-dasharray="20 18" opacity=".6"/>` + [-90, 0, 90, 180].map(a => {
          const o = r + 20, t1 = (a + 26) * Math.PI / 180, t2 = (a + 62) * Math.PI / 180;
          const p1 = [o + r * Math.cos(t1), o + r * Math.sin(t1)], p2 = [o + r * Math.cos(t2), o + r * Math.sin(t2)];
          const tx = -Math.sin(t2), ty = Math.cos(t2), nx = Math.cos(t2), ny = Math.sin(t2);
          const h1 = [p2[0] - 30 * tx + 18 * nx, p2[1] - 30 * ty + 18 * ny], h2 = [p2[0] - 30 * tx - 18 * nx, p2[1] - 30 * ty - 18 * ny];
          return `<path d="M${p1[0]},${p1[1]}A${r},${r} 0 0 1 ${p2[0]},${p2[1]}" stroke="${YEL}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M${h1[0]},${h1[1]}L${p2[0]},${p2[1]}L${h2[0]},${h2[1]}" stroke="${YEL}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
        }).join(''), cx - r - 20, cy - r - 20),
        ...stages.flatMap(([t, c, a], i) => {
          const x = cx + r * Math.cos(a * Math.PI / 180), y = cy + r * Math.sin(a * Math.PI / 180);
          return [
            dot(x - 115, y - 115, 230, c, { stroke: INK, strokeWidth: 5, shadow: HARD(8, '#000'), name: `Etapa ${i + 1}` }),
            label(t, x - 115, y - 30, 230, { fontFamily: POSTER, fontSize: t.length > 6 ? 44 : 54, name: `Texto ${i + 1}` }),
          ];
        }),
        cutout(C + 'spring.webp', 450, 650, 180, 250, { rotation: 8 }),
        txt('y vuelta a empezar', 300, 1240, 480, { fontFamily: HAND, fontSize: 54, fill: YEL, textAlign: 'center' }),
      ], true);
    },
  },
  {
    id: 'dg-venn', category: 'diagrama', name: 'Venn de tres', detail: 'Círculos que se mezclan con multiplicar y el punto dulce al centro', tags: ['venn', 'intersección', 'propósito', 'conjuntos'],
    build: () => scene(CREAM, [
      txt('TU PUNTO DULCE', 70, 70, 940, { role: 'heading', fontFamily: POSTER, fontSize: 130, textAlign: 'center' }),
      dot(150, 300, 520, PINK, { blendMode: 'multiply', name: 'Círculo 1' }),
      dot(410, 300, 520, SKY, { blendMode: 'multiply', name: 'Círculo 2' }),
      dot(280, 600, 520, YEL, { blendMode: 'multiply', name: 'Círculo 3' }),
      label('LO QUE\nSABES', 180, 440, 280, { fontFamily: POSTER, fontSize: 60, lineHeight: 0.95 }),
      label('LO QUE\nTE GUSTA', 620, 440, 280, { fontFamily: POSTER, fontSize: 60, lineHeight: 0.95 }),
      label('LO QUE\nPAGAN', 400, 920, 280, { fontFamily: POSTER, fontSize: 60, lineHeight: 0.95 }),
      ...burst(440, 600, 200, RED, 'TÚ', { ink: CREAM, size: 70, rot: -8 }),
      txt('Publica desde aquí.', 70, 1200, 940, { fontFamily: SERIF, fontStyle: 'italic', fontSize: 66, textAlign: 'center' }),
    ]),
  },
  {
    id: 'dg-piramide', category: 'diagrama', name: 'Pirámide de prioridades', detail: 'Cuatro franjas de papel apiladas de la base a la punta', tags: ['pirámide', 'jerarquía', 'prioridad', 'niveles'],
    build: () => {
      const levels = [['VENTA', RED, CREAM], ['CONFIANZA', ORANGE, INK], ['VALOR GRATIS', YEL, INK], ['ATENCIÓN', PAPER, INK]] as const;
      const baseY = 330, lh = 200;
      const tri = (i: number) => { const w0 = 160 + i * 220, w1 = 160 + (i + 1) * 220, d = (w1 - w0) / 2 + 4; return { w: w1 + 8, d: `M${d},4L${d + w0},4L${w1 + 4},${lh - 8}L4,${lh - 8}Z` }; };
      return scene(BLUE, [
        halftone(0, 900, 1080, 450, 'rgba(255,255,255,0.18)', { size: 6, gap: 18 }),
        txt('LA PIRÁMIDE\nDEL CONTENIDO', 70, 60, 940, { role: 'heading', fontFamily: POSTER, fontSize: 110, fill: CREAM, lineHeight: 0.9, textAlign: 'center' }),
        ...levels.flatMap(([t, c, ink], i) => [
          svg(`Nivel ${4 - i}`, tri(i).w, lh, `<path d="${tri(i).d}" fill="${c}" stroke="${INK}" stroke-width="5"/>`, (1080 - tri(i).w) / 2, baseY + i * lh - 4, { shadow: HARD(8) }),
          label(t, 0, baseY + i * lh + 60, 1080, { fontFamily: POSTER, fontSize: i === 0 ? 46 : 62, fill: ink, name: `Etiqueta ${4 - i}` }),
        ]),
        txt('empieza por abajo ↑', 640, 1180, 400, { fontFamily: HAND, fontSize: 54, fill: YEL }),
      ]);
    },
  },
  {
    id: 'dg-embudo', category: 'diagrama', name: 'Embudo con cifras', detail: 'Franjas que se estrechan y porcentajes a máquina', tags: ['embudo', 'funnel', 'conversión', 'ventas'],
    build: () => {
      const rows = [['Te ven', '10.000', PINK], ['Te siguen', '800', LILAC], ['Te escriben', '60', SKY], ['Compran', '12', MINT]] as const;
      return scene(KRAFT, [
        txt('EL EMBUDO\nREAL', 70, 60, 600, { role: 'heading', fontFamily: POSTER, fontSize: 140, lineHeight: 0.88 }),
        cutout(T + 'cut-magnifier.webp', 700, 70, 300, 300, { rotation: 12 }),
        ...rows.flatMap(([t, n, c], i) => {
          const w = 940 - i * 150, x = (1080 - w) / 2, y = 410 + i * 195;
          return [
            torn(x, y, w, 175, c, { seed: 70 + i, name: `Franja ${i + 1}` }),
            txt(t, x + 36, y + 58, w - 260, { fontFamily: SERIF, fontSize: 50, name: `Etapa ${i + 1}` }),
            txt(n, x + w - 250, y + 42, 214, { fontFamily: POSTER, fontSize: 84, textAlign: 'right', name: `Cifra ${i + 1}` }),
          ];
        }),
        ...sticky(600, 1200, 400, 120, YEL, 'cuida los 60 de abajo', { rot: 3, size: 44 }),
      ]);
    },
  },
  {
    id: 'dg-matriz', category: 'diagrama', name: 'Matriz 2×2', detail: 'Cuatro cuadrantes de colores con ejes a mano y notas', tags: ['matriz', 'prioridad', 'cuadrantes', 'eisenhower'],
    build: () => {
      const q = [[120, 330, MINT, 'HAZLO YA'], [570, 330, YEL, 'AGÉNDALO'], [120, 760, PINK, 'DELÉGALO'], [570, 760, NEWS, 'BÓRRALO']] as const;
      return scene(PAPER, [
        txt('¿QUÉ HAGO PRIMERO?', 70, 70, 940, { role: 'heading', fontFamily: POSTER, fontSize: 110, textAlign: 'center' }),
        ...q.flatMap(([x, y, c, t], i) => [
          rect(x, y, 410, 400, c, { stroke: INK, strokeWidth: 4, name: `Cuadrante ${i + 1}` }),
          label(t, x, y + 160, 410, { fontFamily: POSTER, fontSize: 68, name: `Etiqueta ${i + 1}` }),
        ]),
        arrow(90, 1190, 90, 300, INK, 8), arrow(90, 1190, 1020, 1190, INK, 8),
        txt('URGENTE →', 560, 1210, 460, { fontFamily: HAND, fontSize: 52, textAlign: 'right' }),
        txt('IMPORTANTE', 30, 980, 300, { fontFamily: HAND, fontSize: 52, rotation: -90 }),
        doodle('star', 430, 340, 60, 60, RED),
        doodle('cross', 930, 1080, 54, 54, RED, { width: 8 }),
      ]);
    },
  },
  {
    id: 'dg-linea', category: 'diagrama', name: 'Línea de tiempo', detail: 'Hitos colgados de una cuerda con fotos polaroid y fechas', tags: ['línea de tiempo', 'historia', 'hitos', 'cronología'],
    build: () => {
      const items = [[90, 2019, 'Primer post', YEL], [340, 2021, 'Primer cliente', PINK], [590, 2023, 'Mi estudio', SKY], [840, 2026, 'Hoy', MINT]] as const;
      return scene(NEWS, [
        txt('CÓMO LLEGUÉ\nHASTA AQUÍ', 70, 70, 940, { role: 'heading', fontFamily: POSTER, fontSize: 128, lineHeight: 0.9 }),
        svg('Cuerda', 1080, 140, `<path d="M0,40 Q270,120 540,60 T1080,70" stroke="${INK}" stroke-width="6" fill="none"/>`, 0, 520),
        ...items.flatMap(([x, yr, t, c], i) => {
          const y = 560 + (i % 2) * 40, r = i % 2 ? 4 : -4;
          return [
            rect(x, y, 200, 250, c, { rotation: r, shadow: HARD(6), stroke: INK, strokeWidth: 3, name: `Tarjeta ${i + 1}` }),
            dot(x + 82, y - 22, 36, RED, { stroke: INK, strokeWidth: 3, name: 'Chincheta' }),
            txt(String(yr), x + 10, y + 40, 180, { fontFamily: POSTER, fontSize: 64, textAlign: 'center', rotation: r, name: `Año ${i + 1}` }),
            txt(t, x + 10, y + 140, 180, { fontFamily: HAND, fontSize: 44, textAlign: 'center', lineHeight: 0.95, rotation: r, name: `Hito ${i + 1}` }),
          ];
        }),
        torn(70, 930, 940, 300, PAPER, { rotation: -1, seed: 91 }),
        txt('Siete años, cuatro momentos.\nCuéntame el tuyo en comentarios.', 120, 1000, 860, { role: 'body', fontFamily: SERIF, fontSize: 52, lineHeight: 1.15, rotation: -1 }),
      ]);
    },
  },
  {
    id: 'dg-mapa', category: 'diagrama', name: 'Mapa mental', detail: 'Idea central en ráfaga con ramas a mano y notas adhesivas', tags: ['mapa mental', 'ideas', 'lluvia de ideas', 'brainstorm'],
    build: () => {
      const notes = [[70, 260, YEL, 'Historias de clientes', -4], [720, 250, PINK, 'Errores que cometí', 3], [60, 960, SKY, 'Herramientas', 3], [720, 980, MINT, 'Detrás de cámaras', -3], [400, 1130, LILAC, 'Preguntas frecuentes', 1]] as const;
      const cx = 540, cy = 690;
      return scene(PAPER, [
        gridPaper(0, 0, 1080, 1350, 'rgba(21,19,15,0.08)', 40),
        txt('¿DE QUÉ PUBLICO?', 70, 70, 940, { role: 'heading', fontFamily: POSTER, fontSize: 110, textAlign: 'center' }),
        ...notes.map(([x, y]) => {
          const nx = x + 150, ny = y + 100;
          const qx = (cx + nx) / 2 + 40, qy = (cy + ny) / 2 - 40;
          const x0 = Math.min(cx, nx, qx) - 10, y0 = Math.min(cy, ny, qy) - 10, bw = Math.max(cx, nx, qx) + 10 - x0, bh = Math.max(cy, ny, qy) + 10 - y0;
          return svg('Rama', bw, bh, `<path d="M${cx - x0},${cy - y0} Q${qx - x0},${qy - y0} ${nx - x0},${ny - y0}" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`, x0, y0);
        }),
        ...burst(cx - 180, cy - 180, 360, RED, 'MI\nCONTENIDO', { ink: CREAM, size: 54, rot: -6 }),
        ...notes.flatMap(([x, y, c, t, r]) => sticky(x, y, 300, 200, c, t, { rot: r, size: 42 })),
      ]);
    },
  },
  {
    id: 'dg-decision', category: 'diagrama', name: 'Árbol de decisión', detail: 'Pregunta en rombo con caminos sí y no hacia dos finales', tags: ['decisión', 'árbol', 'sí o no', 'diagrama de flujo'],
    build: () => scene(YEL, [
      txt('¿LO PUBLICO\nO NO?', 70, 60, 940, { role: 'heading', fontFamily: POSTER, fontSize: 130, textAlign: 'center', lineHeight: 0.9 }),
      svg('Rombo', 520, 360, `<path d="M260,6L514,180L260,354L6,180Z" fill="${PAPER}" stroke="${INK}" stroke-width="6"/>`, 280, 360, { shadow: HARD(8) }),
      label('¿Le sirve a\nalguien?', 330, 460, 420, { fontFamily: SERIF, fontSize: 56, lineHeight: 1 }),
      arrow(330, 640, 230, 860, INK, 8), arrow(750, 640, 850, 860, INK, 8),
      ...pill(120, 700, 150, 70, GREEN, 'SÍ', { ink: CREAM, font: POSTER, size: 40, rot: -6 }),
      ...pill(820, 700, 150, 70, RED, 'NO', { ink: CREAM, font: POSTER, size: 40, rot: 6 }),
      card(60, 880, 440, 330, MINT, { rotation: -2 }),
      label('PUBLÍCALO', 60, 930, 440, { fontFamily: POSTER, fontSize: 76, rotation: -2 }),
      label('aunque no sea perfecto', 60, 1060, 440, { fontFamily: HAND, fontSize: 46, rotation: -2 }),
      card(580, 880, 440, 330, PINK, { rotation: 2 }),
      label('GUÁRDALO', 580, 930, 440, { fontFamily: POSTER, fontSize: 76, rotation: 2 }),
      label('y reescríbelo mañana', 580, 1060, 440, { fontFamily: HAND, fontSize: 46, rotation: 2 }),
    ]),
  },
  {
    id: 'dg-barras', category: 'diagrama', name: 'Gráfico de papel', detail: 'Barras de papel rasgado con cifras y una cinta en cada una', tags: ['gráfico', 'barras', 'datos', 'crecimiento'],
    build: () => {
      const bars = [['ENE', 180, SKY], ['MAR', 300, LILAC], ['MAY', 430, PINK], ['JUL', 620, ORANGE], ['SEP', 800, RED]] as const;
      const base = 1180;
      return scene(CREAM, [
        txt('MIS SEGUIDORES\nEN 2026', 70, 60, 940, {
          role: 'heading', fontFamily: POSTER, fontSize: 120, lineHeight: 0.9,
          textStyles: mix('MIS SEGUIDORES\nEN 2026', [['2026', { fill: RED }]]),
        }),
        rect(60, base, 960, 6, INK, { name: 'Eje' }),
        ...bars.flatMap(([m, h, c], i) => {
          const x = 90 + i * 190;
          return [
            torn(x, base - h, 150, h, c, { seed: 120 + i, name: `Barra ${m}` }),
            tape(x + 15, base - h - 20, 120, i % 2 ? 6 : -6),
            label(`${Math.round(h * 2.4)}`, x - 10, base - h - 90, 170, { fontFamily: POSTER, fontSize: 52, name: `Valor ${m}` }),
            label(m, x, base + 24, 150, { fontFamily: MONO, fontSize: 40, name: `Mes ${m}` }),
          ];
        }),
        txt('+344%', 90, 420, 320, { fontFamily: HAND, fontSize: 110, fill: GREEN, rotation: -8 }),
        doodle('arrow', 150, 560, 260, 150, GREEN, { rotation: -22, width: 8 }),
      ]);
    },
  },
  {
    id: 'dg-maquina', category: 'diagrama', name: 'Entra → sale', detail: 'Lo que entra, la máquina que lo procesa y lo que sale', tags: ['entrada', 'salida', 'sistema', 'proceso'],
    build: () => scene(MINT, [
      halftone(0, 0, 1080, 400, 'rgba(21,19,15,0.18)', { size: 5, gap: 16 }),
      txt('ASÍ FUNCIONA\nMI MÉTODO', 70, 60, 940, { role: 'heading', fontFamily: POSTER, fontSize: 120, lineHeight: 0.9, textAlign: 'center' }),
      ...sticky(50, 420, 280, 220, YEL, 'Una pregunta de un cliente', { rot: -5, size: 40 }),
      ...sticky(50, 700, 280, 220, PINK, 'Lo que aprendí esa semana', { rot: 4, size: 40 }),
      arrow(340, 640, 420, 660, INK, 8),
      card(420, 460, 300, 420, NIGHT, { rotation: 0 }),
      cutout(C + 'bulb.webp', 480, 500, 180, 234, { rotation: -6 }),
      label('LA\nMÁQUINA', 420, 760, 300, { fontFamily: POSTER, fontSize: 52, fill: YEL, lineHeight: 0.95 }),
      arrow(730, 660, 800, 660, INK, 8),
      rect(800, 500, 230, 330, PAPER, { stroke: INK, strokeWidth: 4, shadow: HARD(8), rotation: 3, name: 'Resultado' }),
      label('1 POST\nÚTIL', 800, 580, 230, { fontFamily: POSTER, fontSize: 64, lineHeight: 0.95, rotation: 3 }),
      doodle('sparkle', 960, 450, 70, 70, RED),
      txt('Escribir · Recortar · Ilustrar', 70, 1000, 940, { fontFamily: TYPE, fontSize: 44, textAlign: 'center' }),
      txt('todos los martes, sin falta', 70, 1110, 940, { fontFamily: HAND, fontSize: 58, textAlign: 'center' }),
    ]),
  },
  {
    id: 'dg-escalera', category: 'diagrama', name: 'Escalones al objetivo', detail: 'Peldaños de colores que suben con una persona señalando la meta', tags: ['escalera', 'progreso', 'niveles', 'meta'],
    build: () => {
      const steps = [['Aprende', SKY], ['Practica', LILAC], ['Enseña', PINK], ['Cobra', YEL]] as const;
      return scene(NIGHT, [
        txt('4 ESCALONES', 70, 70, 940, { role: 'heading', fontFamily: POSTER, fontSize: 140, fill: CREAM }),
        txt('para vivir de lo que sabes', 74, 240, 900, { role: 'kicker', fontFamily: SERIF, fontStyle: 'italic', fontSize: 58, fill: YEL }),
        ...steps.flatMap(([t, c], i) => {
          const w = 230, x = 60 + i * 200, h = 230 + i * 165, y = 1350 - h;
          return [
            rect(x, y, w, h, c, { stroke: INK, strokeWidth: 4, name: `Escalón ${i + 1}` }),
            label(String(i + 1), x, y + 20, w, { fontFamily: POSTER, fontSize: 80, name: `Número ${i + 1}` }),
            label(t, x, y + 110, w, { fontFamily: HAND, fontSize: 50, name: `Escalón texto ${i + 1}` }),
          ];
        }),
        cutout(T + 'cut-woman.webp', 690, 340, 190, 292),
        doodle('crown', 880, 380, 130, 84, YEL, { rotation: 12 }),
        doodle('sparkle', 950, 520, 60, 60, CREAM),
      ], true);
    },
  },
];

