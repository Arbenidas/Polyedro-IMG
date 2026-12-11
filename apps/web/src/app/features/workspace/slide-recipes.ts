import type { SocialCanvasElement, SocialCanvasScene } from '@polyedro/contracts';
import type { ScenePalette } from './social-scene.mutations';

export type SlideRecipeId =
  | 'cover-editorial'
  | 'cover-poster'
  | 'cover-split-frame'
  | 'cover-badge-stack'
  | 'steps-list'
  | 'compare-split'
  | 'checklist-card'
  | 'timeline-vertical'
  | 'bento-grid'
  | 'myth-reality'
  | 'big-stat'
  | 'kpi-trio'
  | 'bar-comparison'
  | 'formula-equation'
  | 'sticky-board'
  | 'photo-frame'
  | 'pull-quote'
  | 'editorial-collage'
  | 'closing-cta'
  | 'summary-takeaways';

export type SlideRecipeCategory = 'portada' | 'contenido' | 'datos' | 'visual' | 'cierre';

export type SlideRecipe = {
  id: SlideRecipeId;
  code: string;
  label: string;
  detail: string;
  category: SlideRecipeCategory;
  tag: string;
};

export const SLIDE_RECIPES: SlideRecipe[] = [
  // Portadas (4)
  { id: 'cover-editorial', code: '01', label: 'Portada editorial', detail: 'Titular fuerte + subtítulo + marco inferior', category: 'portada', tag: 'Portada' },
  { id: 'cover-poster', code: '02', label: 'Póster tipográfico', detail: 'Titular gigante + tira inclinada de acento', category: 'portada', tag: 'Portada' },
  { id: 'cover-split-frame', code: '03', label: 'Portada partida', detail: 'Columna editorial izquierda + imagen vertical', category: 'portada', tag: 'Portada' },
  { id: 'cover-badge-stack', code: '04', label: 'Portada con etiquetas', detail: 'Titular limpio + 3 píldoras temáticas + tarjeta', category: 'portada', tag: 'Portada' },
  // Contenido / Estructura (6)
  { id: 'steps-list', code: '05', label: '3 pasos / Lista', detail: 'Tres bloques numerados muy legibles', category: 'contenido', tag: 'Lista' },
  { id: 'compare-split', code: '06', label: 'Comparativa A vs B', detail: 'Dos columnas contrastadas lado a lado', category: 'contenido', tag: 'Comparativa' },
  { id: 'checklist-card', code: '07', label: 'Checklist práctica', detail: '4 puntos accionables con marca de verificación', category: 'contenido', tag: 'Checklist' },
  { id: 'timeline-vertical', code: '08', label: 'Línea de tiempo', detail: '3 hitos o fases conectados en eje vertical', category: 'contenido', tag: 'Proceso' },
  { id: 'bento-grid', code: '09', label: 'Bento 2×2', detail: 'Cuadrícula modular con 1 tarjeta destacada', category: 'contenido', tag: 'Bento' },
  { id: 'myth-reality', code: '10', label: 'Mito vs Realidad', detail: 'Dos bloques apilados con contraste claro', category: 'contenido', tag: 'Contraste' },
  // Datos y Evidencia (4)
  { id: 'big-stat', code: '11', label: 'Cifra protagonista', detail: 'Dato gigante en acento + contexto claro', category: 'datos', tag: 'Dato' },
  { id: 'kpi-trio', code: '12', label: 'Trío de métricas', detail: '3 KPIs en fila + lectura estratégica abajo', category: 'datos', tag: 'KPIs' },
  { id: 'bar-comparison', code: '13', label: 'Gráfico de barras', detail: '3 barras proporcionales con porcentajes', category: 'datos', tag: 'Gráfico' },
  { id: 'formula-equation', code: '14', label: 'Fórmula / Regla', detail: 'Ecuación visual A + B = Resultado', category: 'datos', tag: 'Fórmula' },
  // Visual y Narrativa (4)
  { id: 'sticky-board', code: '15', label: 'Tablero Post-it', detail: 'Titular + 3 notas adhesivas editables', category: 'visual', tag: 'Collage' },
  { id: 'photo-frame', code: '16', label: 'Imagen + Titular', detail: 'Marco protagonista arriba + titular abajo', category: 'visual', tag: 'Visual' },
  { id: 'pull-quote', code: '17', label: 'Cita destacada', detail: 'Frase editorial protagonista + autor', category: 'visual', tag: 'Cita' },
  { id: 'editorial-collage', code: '18', label: 'Collage + Tira papel', detail: 'Marco visual + tira rotada + post-it lateral', category: 'visual', tag: 'Collage' },
  // Cierre y Acción (2)
  { id: 'closing-cta', code: '19', label: 'Cierre / CTA', detail: 'Resumen final + botón destacado + firma', category: 'cierre', tag: 'Cierre' },
  { id: 'summary-takeaways', code: '20', label: 'Resumen (TL;DR)', detail: '3 aprendizajes rápidos + barra de cierre', category: 'cierre', tag: 'Resumen' },
];

const W = 1080;
const H = 1350;
const id = () => crypto.randomUUID();

function isDark(hex: string): boolean {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  const n = parseInt(m[1]!, 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 125;
}

function contrastInkOn(hex: string): string {
  return isDark(hex) ? '#FFFFFF' : '#161514';
}

function folio(index: number, total: number, palette: ScenePalette): SocialCanvasElement {
  return {
    id: id(),
    type: 'text',
    role: 'folio',
    name: 'Folio',
    text: `${String(index + 1).padStart(2, '0')} / ${String(Math.max(1, total)).padStart(2, '0')}`,
    x: W - 240,
    y: H - 68,
    width: 164,
    height: 28,
    fontSize: 21,
    fontWeight: 600,
    fontFamily: 'Share Tech Mono',
    fill: palette.muted,
    textAlign: 'right',
    opacity: 0.78,
    charSpacing: 60,
  };
}

/**
 * Construye una lámina completa y 100 % editable a partir de una de las 20 recetas
 * del showroom, adaptándose automáticamente a cualquier paleta y tipografía activa.
 */
export function buildRecipeScene(
  recipeId: SlideRecipeId,
  palette: ScenePalette,
  options: {
    displayFont?: string;
    texture?: 'paper-cream-grain' | 'cutting-mat-green' | 'none';
    index?: number;
    total?: number;
    brand?: string;
  } = {},
): SocialCanvasScene {
  const display = options.displayFont || 'Space Grotesk Variable';
  const bodyFont = 'Space Grotesk Variable';
  const index = options.index ?? 0;
  const total = options.total ?? 1;
  const dark = isDark(palette.background);
  const borderCol = dark ? 'rgba(255,255,255,0.14)' : 'rgba(22,21,20,0.12)';
  const accentInk = contrastInkOn(palette.accent);
  const brandHandle = options.brand ? `@${options.brand.replace(/^@/, '')}` : '@tu_marca';
  const els: SocialCanvasElement[] = [];

  if (options.texture && options.texture !== 'none') {
    els.push({
      id: id(),
      type: 'image',
      role: 'template',
      name: options.texture === 'cutting-mat-green' ? 'Fondo tapete verde' : 'Fondo papel crema',
      x: 0, y: 0, width: W, height: H,
      assetPath: `/textures/${options.texture}.jpg`,
      imageFit: 'cover',
      locked: true,
    });
  }

  switch (recipeId) {
    // 01
    case 'cover-editorial': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'GUÍA PRÁCTICA · TEMA CLAVE', x: 84, y: 92, width: 680, height: 34, fontSize: 23, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular principal', text: 'Tu gran idea en una frase directa', x: 84, y: 162, width: 912, height: 290, fontSize: 102, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 0.98, charSpacing: -20 },
        { id: id(), type: 'rect', role: 'custom', name: 'Barra acento', x: 84, y: 478, width: 148, height: 10, fill: palette.accent, radius: 5 },
        { id: id(), type: 'text', role: 'body', name: 'Subtítulo', text: 'Resume en dos líneas por qué esto importa hoy y qué aprenderá quien deslice.', x: 84, y: 520, width: 840, height: 110, fontSize: 36, fontWeight: 500, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.28 },
        { id: id(), type: 'rect', role: 'custom', name: 'Tarjeta visual', x: 84, y: 680, width: 912, height: 530, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 26, shadow: { color: 'rgba(0,0,0,0.14)', blur: 28, offsetX: 0, offsetY: 14 } },
        { id: id(), type: 'text', role: 'custom', name: 'Nota visual', text: 'Coloca aquí una imagen IA, gráfico o captura destacada', x: 160, y: 915, width: 760, height: 70, fontSize: 28, fontWeight: 600, fontFamily: bodyFont, fill: palette.muted, textAlign: 'center' },
      );
      break;
    }

    // 02
    case 'cover-poster': {
      const stripId = id();
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'EDICIÓN ESPECIAL · 2026', x: 84, y: 96, width: 912, height: 34, fontSize: 23, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.muted, textAlign: 'center', charSpacing: 90 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular póster', text: 'DISEÑA\nCON MENOS\nRUIDO', x: 76, y: 210, width: 928, height: 540, fontSize: 156, fontWeight: 900, fontFamily: display, fill: palette.ink, textAlign: 'center', lineHeight: 0.92, charSpacing: -30 },
        { id: stripId, type: 'rect', role: 'custom', name: 'Tira destacada', x: 140, y: 760, width: 800, height: 112, fill: palette.accent, radius: 10, rotation: -2.2, shadowPreset: 'sticky-note' },
        { id: id(), type: 'text', role: 'custom', anchor: stripId, name: 'Texto tira', text: 'EL SISTEMA EN 5 MINUTOS', x: 170, y: 794, width: 740, height: 52, rotation: -2.2, fontSize: 42, fontWeight: 800, fontFamily: display, fill: accentInk, textAlign: 'center', charSpacing: 20 },
        { id: id(), type: 'text', role: 'body', name: 'Bajante', text: 'Desliza para ver las reglas prácticas que hacen que cualquier lámina se vea profesional.', x: 140, y: 960, width: 800, height: 130, fontSize: 34, fontWeight: 500, fontFamily: bodyFont, fill: palette.muted, textAlign: 'center', lineHeight: 1.35 },
        { id: id(), type: 'text', role: 'custom', name: 'Firma', text: brandHandle, x: 140, y: 1175, width: 800, height: 34, fontSize: 24, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.muted, textAlign: 'center', charSpacing: 60 },
      );
      break;
    }

    // 03
    case 'cover-split-frame': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'CASO DE ESTUDIO', x: 76, y: 112, width: 450, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Por qué este detalle cambia todo', x: 76, y: 186, width: 450, height: 420, fontSize: 82, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.0 },
        { id: id(), type: 'rect', role: 'custom', name: 'Separador', x: 76, y: 640, width: 110, height: 8, fill: palette.accent, radius: 4 },
        { id: id(), type: 'text', role: 'body', name: 'Resumen', text: 'Una explicación clara y visual en menos de 60 segundos.', x: 76, y: 682, width: 430, height: 190, fontSize: 34, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.36 },
        { id: id(), type: 'rect', role: 'custom', name: 'Botón desliza', x: 76, y: 1080, width: 280, height: 74, fill: palette.accent, radius: 37 },
        { id: id(), type: 'text', role: 'custom', name: 'Texto botón', text: 'Desliza →', x: 76, y: 1101, width: 280, height: 36, fontSize: 28, fontWeight: 700, fontFamily: display, fill: accentInk, textAlign: 'center' },
        { id: id(), type: 'rect', role: 'custom', name: 'Marco vertical', x: 556, y: 92, width: 448, height: 1120, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 28, shadow: { color: 'rgba(0,0,0,0.16)', blur: 30, offsetX: 0, offsetY: 16 } },
        { id: id(), type: 'text', role: 'custom', name: 'Nota imagen', text: 'Imagen vertical\no recorte IA', x: 590, y: 610, width: 380, height: 90, fontSize: 30, fontWeight: 600, fontFamily: bodyFont, fill: palette.muted, textAlign: 'center', lineHeight: 1.3 },
      );
      break;
    }

    // 04
    case 'cover-badge-stack': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'MAPA RÁPIDO', x: 84, y: 96, width: 520, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.muted, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Todo lo que necesitas dominar esta semana', x: 84, y: 156, width: 912, height: 290, fontSize: 88, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.0 },
      );
      const pills = [
        { x: 84, w: 280, text: '01 · Fundamentos', accent: true },
        { x: 384, w: 270, text: '02 · Ejemplos', accent: false },
        { x: 674, w: 322, text: '03 · Checklist', accent: false },
      ];
      pills.forEach((p, idx) => {
        els.push(
          { id: id(), type: 'rect', role: 'custom', name: `Etiqueta ${idx + 1}`, x: p.x, y: 492, width: p.w, height: 68, fill: p.accent ? palette.accent : palette.panel, stroke: p.accent ? palette.accent : borderCol, strokeWidth: 2, radius: 34 },
          { id: id(), type: 'text', role: 'custom', name: `Texto etiqueta ${idx + 1}`, text: p.text, x: p.x + 12, y: 511, width: p.w - 24, height: 34, fontSize: 24, fontWeight: 700, fontFamily: bodyFont, fill: p.accent ? accentInk : palette.ink, textAlign: 'center' },
        );
      });
      els.push(
        { id: id(), type: 'rect', role: 'custom', name: 'Tarjeta síntesis', x: 84, y: 616, width: 912, height: 590, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 28, shadow: { color: 'rgba(0,0,0,0.14)', blur: 28, offsetX: 0, offsetY: 14 } },
        { id: id(), type: 'text', role: 'custom', name: 'Subtítulo tarjeta', text: 'QUÉ VAS A ENCONTRAR', x: 136, y: 674, width: 700, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 60 },
        { id: id(), type: 'text', role: 'body', name: 'Descripción', text: 'Un recorrido sin relleno con ideas accionables, métricas reales y plantillas listas para aplicar en tu flujo de trabajo.', x: 136, y: 736, width: 808, height: 240, fontSize: 42, fontWeight: 500, fontFamily: bodyFont, fill: palette.ink, lineHeight: 1.3 },
        { id: id(), type: 'text', role: 'custom', name: 'Pie tarjeta', text: 'Lectura estimada: 2 min · Guarda esta guía', x: 136, y: 1096, width: 808, height: 36, fontSize: 25, fontWeight: 500, fontFamily: bodyFont, fill: palette.muted },
      );
      break;
    }

    // 05
    case 'steps-list': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'PASO A PASO', x: 84, y: 92, width: 520, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Tres claves para aplicarlo hoy', x: 84, y: 144, width: 912, height: 150, fontSize: 70, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.04 },
      );
      const items = [
        { num: '01', title: 'Define una sola idea por lámina', desc: 'Menos texto hace que el mensaje se recuerde el doble.' },
        { num: '02', title: 'Apóyate en un punto focal claro', desc: 'Una cifra, un recorte o un esquema guía la mirada.' },
        { num: '03', title: 'Cierra con una acción concreta', desc: 'Invita a guardar, comentar o aplicar el paso siguiente.' },
      ];
      items.forEach((item, i) => {
        const y = 344 + i * 288;
        els.push(
          { id: id(), type: 'rect', role: 'custom', name: `Tarjeta paso ${item.num}`, x: 84, y, width: 912, height: 254, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 22 },
          { id: id(), type: 'rect', role: 'custom', name: `Insignia ${item.num}`, x: 118, y: y + 40, width: 86, height: 86, fill: palette.accent, radius: 18 },
          { id: id(), type: 'text', role: 'custom', name: `Número ${item.num}`, text: item.num, x: 118, y: y + 60, width: 86, height: 48, fontSize: 36, fontWeight: 800, fontFamily: 'Share Tech Mono', fill: accentInk, textAlign: 'center' },
          { id: id(), type: 'text', role: 'custom', name: `Título paso ${item.num}`, text: item.title, x: 236, y: y + 42, width: 724, height: 64, fontSize: 38, fontWeight: 700, fontFamily: display, fill: palette.ink, lineHeight: 1.12 },
          { id: id(), type: 'text', role: 'custom', name: `Texto paso ${item.num}`, text: item.desc, x: 236, y: y + 122, width: 724, height: 96, fontSize: 30, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.32 },
        );
      });
      break;
    }

    // 06
    case 'compare-split': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'COMPARATIVA', x: 84, y: 92, width: 520, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Enfoque clásico vs. nuevo enfoque', x: 84, y: 148, width: 912, height: 170, fontSize: 70, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.04 },
        { id: id(), type: 'rect', role: 'custom', name: 'Tarjeta izquierda', x: 84, y: 360, width: 438, height: 830, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 24 },
        { id: id(), type: 'rect', role: 'custom', name: 'Barra izquierda', x: 118, y: 396, width: 92, height: 8, fill: palette.muted, radius: 4 },
        { id: id(), type: 'text', role: 'custom', name: 'Título A', text: 'Antes', x: 118, y: 428, width: 370, height: 56, fontSize: 44, fontWeight: 800, fontFamily: display, fill: palette.ink },
        { id: id(), type: 'text', role: 'custom', name: 'Lista A', text: '• Mucho trabajo manual repetitivo.\n\n• Resultados inconsistentes entre piezas.\n\n• Difícil de iterar rápido.', x: 118, y: 520, width: 370, height: 580, fontSize: 32, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.38 },
        { id: id(), type: 'rect', role: 'custom', name: 'Tarjeta derecha', x: 558, y: 360, width: 438, height: 830, fill: palette.panel, stroke: palette.accent, strokeWidth: 3, radius: 24, shadow: { color: 'rgba(0,0,0,0.16)', blur: 28, offsetX: 0, offsetY: 14 } },
        { id: id(), type: 'rect', role: 'custom', name: 'Barra derecha', x: 592, y: 396, width: 92, height: 8, fill: palette.accent, radius: 4 },
        { id: id(), type: 'text', role: 'custom', name: 'Título B', text: 'Ahora', x: 592, y: 428, width: 370, height: 56, fontSize: 44, fontWeight: 800, fontFamily: display, fill: palette.accent },
        { id: id(), type: 'text', role: 'custom', name: 'Lista B', text: '• Recetas listas para personalizar.\n\n• Coherencia visual en todo el carrusel.\n\n• Edita y publica en minutos.', x: 592, y: 520, width: 370, height: 580, fontSize: 32, fontWeight: 500, fontFamily: bodyFont, fill: palette.ink, lineHeight: 1.38 },
      );
      break;
    }

    // 07
    case 'checklist-card': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'CHECKLIST ANTES DE PUBLICAR', x: 84, y: 92, width: 680, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Verifica estos 4 puntos clave', x: 84, y: 146, width: 912, height: 145, fontSize: 72, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.04 },
        { id: id(), type: 'rect', role: 'custom', name: 'Tarjeta checklist', x: 84, y: 326, width: 912, height: 874, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 28, shadow: { color: 'rgba(0,0,0,0.14)', blur: 28, offsetX: 0, offsetY: 14 } },
      );
      const checks = [
        { t: 'Gancho claro en los primeros 3 segundos', d: 'El titular debe entenderse sin leer el resto.' },
        { t: 'Un solo mensaje principal por lámina', d: 'Evita párrafos largos o listas interminables.' },
        { t: 'Contraste alto y tipografía legible en móvil', d: 'Comprueba cómo se lee en pantalla pequeña.' },
        { t: 'Cierre con invitación concreta', d: 'Indica qué hacer al terminar de deslizar.' },
      ];
      checks.forEach((c, i) => {
        const y = 374 + i * 202;
        els.push(
          { id: id(), type: 'circle', role: 'custom', name: `Check ${i + 1}`, x: 132, y: y + 10, width: 58, height: 58, fill: palette.accent },
          { id: id(), type: 'text', role: 'custom', name: `Marca ${i + 1}`, text: '✓', x: 132, y: y + 20, width: 58, height: 38, fontSize: 32, fontWeight: 800, fontFamily: bodyFont, fill: accentInk, textAlign: 'center' },
          { id: id(), type: 'text', role: 'custom', name: `Punto ${i + 1}`, text: c.t, x: 220, y, width: 730, height: 52, fontSize: 34, fontWeight: 700, fontFamily: display, fill: palette.ink, lineHeight: 1.15 },
          { id: id(), type: 'text', role: 'custom', name: `Detalle ${i + 1}`, text: c.d, x: 220, y: y + 60, width: 730, height: 68, fontSize: 28, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.3 },
        );
      });
      break;
    }

    // 08
    case 'timeline-vertical': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'HOJA DE RUTA', x: 84, y: 92, width: 520, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Cómo evoluciona en 3 fases', x: 84, y: 144, width: 912, height: 145, fontSize: 72, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.04 },
        { id: id(), type: 'rect', role: 'custom', name: 'Eje vertical', x: 142, y: 390, width: 6, height: 700, fill: palette.accent, radius: 3, opacity: 0.45 },
      );
      const phases = [
        { tag: 'FASE 01 · DÍA 1', title: 'Diagnóstico y objetivo', desc: 'Identifica qué pieza tiene mayor impacto y recorta todo lo secundario.' },
        { tag: 'FASE 02 · SEMANA 1', title: 'Sistema repetible', desc: 'Usa recetas base y paleta consistente para producir el doble sin fricción.' },
        { tag: 'FASE 03 · MES 1', title: 'Iteración con datos', desc: 'Conserva los formatos que generan más guardados y descarta el resto.' },
      ];
      phases.forEach((p, i) => {
        const y = 350 + i * 288;
        els.push(
          { id: id(), type: 'circle', role: 'custom', name: `Nodo ${i + 1}`, x: 121, y: y + 36, width: 48, height: 48, fill: palette.accent, stroke: palette.background, strokeWidth: 6 },
          { id: id(), type: 'rect', role: 'custom', name: `Fase ${i + 1}`, x: 204, y, width: 792, height: 248, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 22 },
          { id: id(), type: 'text', role: 'custom', name: `Etiqueta fase ${i + 1}`, text: p.tag, x: 240, y: y + 28, width: 710, height: 28, fontSize: 20, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 60 },
          { id: id(), type: 'text', role: 'custom', name: `Título fase ${i + 1}`, text: p.title, x: 240, y: y + 66, width: 710, height: 52, fontSize: 38, fontWeight: 700, fontFamily: display, fill: palette.ink },
          { id: id(), type: 'text', role: 'custom', name: `Descripción fase ${i + 1}`, text: p.desc, x: 240, y: y + 128, width: 710, height: 96, fontSize: 29, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.32 },
        );
      });
      break;
    }

    // 09
    case 'bento-grid': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'ARQUITECTURA MODULAR', x: 84, y: 92, width: 620, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Cuatro pilares en un vistazo', x: 84, y: 146, width: 912, height: 140, fontSize: 70, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.04 },
        // Top-left (acento)
        { id: id(), type: 'rect', role: 'custom', name: 'Bento 1', x: 84, y: 334, width: 440, height: 420, fill: palette.accent, radius: 26, shadow: { color: 'rgba(0,0,0,0.18)', blur: 26, offsetX: 0, offsetY: 14 } },
        { id: id(), type: 'text', role: 'custom', name: 'Num 1', text: '01', x: 120, y: 374, width: 120, height: 40, fontSize: 26, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: accentInk, opacity: 0.85 },
        { id: id(), type: 'text', role: 'custom', name: 'Título 1', text: 'Velocidad', x: 120, y: 444, width: 368, height: 60, fontSize: 44, fontWeight: 800, fontFamily: display, fill: accentInk },
        { id: id(), type: 'text', role: 'custom', name: 'Texto 1', text: 'Parte de una receta lista en vez de una hoja en blanco.', x: 120, y: 526, width: 368, height: 180, fontSize: 30, fontWeight: 500, fontFamily: bodyFont, fill: accentInk, opacity: 0.92, lineHeight: 1.32 },
        // Top-right
        { id: id(), type: 'rect', role: 'custom', name: 'Bento 2', x: 556, y: 334, width: 440, height: 420, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 26 },
        { id: id(), type: 'text', role: 'custom', name: 'Num 2', text: '02', x: 592, y: 374, width: 120, height: 40, fontSize: 26, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent },
        { id: id(), type: 'text', role: 'custom', name: 'Título 2', text: 'Consistencia', x: 592, y: 444, width: 368, height: 60, fontSize: 44, fontWeight: 800, fontFamily: display, fill: palette.ink },
        { id: id(), type: 'text', role: 'custom', name: 'Texto 2', text: 'Misma paleta, jerarquía y ritmo en cada lámina.', x: 592, y: 526, width: 368, height: 180, fontSize: 30, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.32 },
        // Bottom-left
        { id: id(), type: 'rect', role: 'custom', name: 'Bento 3', x: 84, y: 786, width: 440, height: 420, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 26 },
        { id: id(), type: 'text', role: 'custom', name: 'Num 3', text: '03', x: 120, y: 826, width: 120, height: 40, fontSize: 26, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent },
        { id: id(), type: 'text', role: 'custom', name: 'Título 3', text: 'Claridad', x: 120, y: 896, width: 368, height: 60, fontSize: 44, fontWeight: 800, fontFamily: display, fill: palette.ink },
        { id: id(), type: 'text', role: 'custom', name: 'Texto 3', text: 'Cada bloque respira y guía la lectura sin esfuerzo.', x: 120, y: 978, width: 368, height: 180, fontSize: 30, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.32 },
        // Bottom-right
        { id: id(), type: 'rect', role: 'custom', name: 'Bento 4', x: 556, y: 786, width: 440, height: 420, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 26 },
        { id: id(), type: 'text', role: 'custom', name: 'Num 4', text: '04', x: 592, y: 826, width: 120, height: 40, fontSize: 26, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent },
        { id: id(), type: 'text', role: 'custom', name: 'Título 4', text: 'Flexibilidad', x: 592, y: 896, width: 368, height: 60, fontSize: 44, fontWeight: 800, fontFamily: display, fill: palette.ink },
        { id: id(), type: 'text', role: 'custom', name: 'Texto 4', text: 'Cambia colores, tipografías o assets en un solo clic.', x: 592, y: 978, width: 368, height: 180, fontSize: 30, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.32 },
      );
      break;
    }

    // 10
    case 'myth-reality': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'DESMONTANDO IDEAS', x: 84, y: 92, width: 560, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.muted, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Lo que se cree vs. lo que funciona', x: 84, y: 146, width: 912, height: 160, fontSize: 70, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.04 },
        // Mito
        { id: id(), type: 'rect', role: 'custom', name: 'Tarjeta mito', x: 84, y: 348, width: 912, height: 386, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 26 },
        { id: id(), type: 'rect', role: 'custom', name: 'Píldora mito', x: 128, y: 392, width: 164, height: 48, fill: palette.muted, radius: 24, opacity: 0.22 },
        { id: id(), type: 'text', role: 'custom', name: 'Texto mito tag', text: '✕ MITO', x: 128, y: 404, width: 164, height: 28, fontSize: 21, fontWeight: 800, fontFamily: 'Share Tech Mono', fill: palette.muted, textAlign: 'center', charSpacing: 40 },
        { id: id(), type: 'text', role: 'custom', name: 'Texto mito', text: '«Necesitas diseñar cada publicación desde cero para que se vea original.»', x: 128, y: 472, width: 824, height: 210, fontSize: 42, fontWeight: 600, fontFamily: display, fill: palette.muted, lineHeight: 1.24 },
        // Realidad
        { id: id(), type: 'rect', role: 'custom', name: 'Tarjeta realidad', x: 84, y: 774, width: 912, height: 420, fill: palette.panel, stroke: palette.accent, strokeWidth: 3, radius: 26, shadow: { color: 'rgba(0,0,0,0.18)', blur: 30, offsetX: 0, offsetY: 16 } },
        { id: id(), type: 'rect', role: 'custom', name: 'Píldora realidad', x: 128, y: 818, width: 224, height: 48, fill: palette.accent, radius: 24 },
        { id: id(), type: 'text', role: 'custom', name: 'Texto realidad tag', text: '✓ REALIDAD', x: 128, y: 830, width: 224, height: 28, fontSize: 21, fontWeight: 800, fontFamily: 'Share Tech Mono', fill: accentInk, textAlign: 'center', charSpacing: 40 },
        { id: id(), type: 'text', role: 'body', name: 'Texto realidad', text: 'Los mejores equipos usan sistemas de plantillas sólidas y dedican su energía a la idea, los datos y el visual principal.', x: 128, y: 900, width: 824, height: 240, fontSize: 42, fontWeight: 700, fontFamily: display, fill: palette.ink, lineHeight: 1.22 },
      );
      break;
    }

    // 11
    case 'big-stat': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'EL DATO QUE IMPORTA', x: 84, y: 100, width: 640, height: 34, fontSize: 23, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.muted, charSpacing: 70 },
        { id: id(), type: 'rect', role: 'custom', name: 'Tarjeta cifra', x: 84, y: 190, width: 912, height: 470, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 30, shadow: { color: 'rgba(0,0,0,0.14)', blur: 28, offsetX: 0, offsetY: 14 } },
        { id: id(), type: 'text', role: 'custom', name: 'Cifra principal', text: '84 %', x: 120, y: 270, width: 840, height: 240, fontSize: 210, fontWeight: 800, fontFamily: display, fill: palette.accent, textAlign: 'center', lineHeight: 0.95, charSpacing: -30 },
        { id: id(), type: 'text', role: 'custom', name: 'Etiqueta de cifra', text: 'DE LOS EQUIPOS MEJORA AL SIMPLIFICAR SU PROCESO', x: 140, y: 545, width: 800, height: 54, fontSize: 24, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.muted, textAlign: 'center', charSpacing: 45 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Qué significa este número en la práctica', x: 84, y: 720, width: 912, height: 150, fontSize: 62, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.06 },
        { id: id(), type: 'text', role: 'body', name: 'Explicación', text: 'Añade aquí un ejemplo concreto o el hallazgo principal que respalda la cifra sin saturar la lámina.', x: 84, y: 900, width: 880, height: 180, fontSize: 36, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.35 },
      );
      break;
    }

    // 12
    case 'kpi-trio': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'RESULTADOS MEDIBLES', x: 84, y: 96, width: 620, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Tres métricas que demuestran el impacto', x: 84, y: 150, width: 912, height: 165, fontSize: 70, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.04 },
      );
      const kpis = [
        { val: '3.2×', label: 'Más rápido\nde producir', hi: true },
        { val: '95 %', label: 'Consistencia\nvisual', hi: false },
        { val: '+48 %', label: 'Guardados\npor pieza', hi: false },
      ];
      kpis.forEach((k, i) => {
        const x = 84 + i * 314;
        els.push(
          { id: id(), type: 'rect', role: 'custom', name: `KPI ${i + 1}`, x, y: 374, width: 284, height: 356, fill: k.hi ? palette.accent : palette.panel, stroke: k.hi ? palette.accent : borderCol, strokeWidth: 2, radius: 24, shadow: { color: 'rgba(0,0,0,0.14)', blur: 24, offsetX: 0, offsetY: 12 } },
          { id: id(), type: 'text', role: 'custom', name: `Valor KPI ${i + 1}`, text: k.val, x: x + 16, y: 446, width: 252, height: 110, fontSize: 82, fontWeight: 900, fontFamily: display, fill: k.hi ? accentInk : palette.accent, textAlign: 'center', lineHeight: 1.0 },
          { id: id(), type: 'text', role: 'custom', name: `Etiqueta KPI ${i + 1}`, text: k.label, x: x + 22, y: 586, width: 240, height: 96, fontSize: 27, fontWeight: 600, fontFamily: bodyFont, fill: k.hi ? accentInk : palette.ink, textAlign: 'center', lineHeight: 1.28 },
        );
      });
      els.push(
        { id: id(), type: 'rect', role: 'custom', name: 'Conclusión', x: 84, y: 780, width: 912, height: 400, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 26 },
        { id: id(), type: 'text', role: 'custom', name: 'Etiqueta conclusión', text: 'LECTURA CLAVE', x: 132, y: 828, width: 600, height: 30, fontSize: 21, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 60 },
        { id: id(), type: 'text', role: 'body', name: 'Texto conclusión', text: 'Cuando estandarizas la estructura visual, cada publicación requiere menos correcciones y comunica mejor desde el primer segundo.', x: 132, y: 882, width: 816, height: 240, fontSize: 38, fontWeight: 500, fontFamily: bodyFont, fill: palette.ink, lineHeight: 1.34 },
      );
      break;
    }

    // 13
    case 'bar-comparison': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'COMPARATIVA DE RENDIMIENTO', x: 84, y: 96, width: 680, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Dónde se concentra el mayor impacto', x: 84, y: 150, width: 912, height: 165, fontSize: 70, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.04 },
        { id: id(), type: 'rect', role: 'custom', name: 'Tarjeta gráfico', x: 84, y: 356, width: 912, height: 830, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 28 },
      );
      const bars = [
        { label: 'Carrusel con sistema visual', pct: '88 %', width: 720, hi: true },
        { label: 'Pieza única con dato clave', pct: '64 %', width: 525, hi: false },
        { label: 'Texto largo sin jerarquía', pct: '27 %', width: 220, hi: false },
      ];
      bars.forEach((b, i) => {
        const y = 420 + i * 240;
        els.push(
          { id: id(), type: 'text', role: 'custom', name: `Barra etiqueta ${i + 1}`, text: b.label, x: 136, y, width: 640, height: 46, fontSize: 34, fontWeight: 700, fontFamily: display, fill: palette.ink },
          { id: id(), type: 'text', role: 'custom', name: `Porcentaje ${i + 1}`, text: b.pct, x: 780, y, width: 164, height: 46, fontSize: 36, fontWeight: 800, fontFamily: 'Share Tech Mono', fill: b.hi ? palette.accent : palette.muted, textAlign: 'right' },
          { id: id(), type: 'rect', role: 'custom', name: `Pista ${i + 1}`, x: 136, y: y + 66, width: 808, height: 54, fill: palette.background, radius: 14 },
          { id: id(), type: 'rect', role: 'custom', name: `Barra ${i + 1}`, x: 136, y: y + 66, width: b.width, height: 54, fill: b.hi ? palette.accent : palette.muted, radius: 14, opacity: b.hi ? 1 : 0.45 },
        );
      });
      break;
    }

    // 14
    case 'formula-equation': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'LA FÓRMULA', x: 84, y: 96, width: 520, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Cómo se construye una pieza memorable', x: 84, y: 150, width: 912, height: 165, fontSize: 70, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.04 },
        { id: id(), type: 'rect', role: 'custom', name: 'Factor A', x: 84, y: 374, width: 912, height: 184, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 24 },
        { id: id(), type: 'text', role: 'custom', name: 'Texto Factor A', text: 'Una idea concreta y verificada', x: 130, y: 440, width: 820, height: 56, fontSize: 42, fontWeight: 700, fontFamily: display, fill: palette.ink, textAlign: 'center' },
        { id: id(), type: 'text', role: 'custom', name: 'Signo más', text: '+', x: 480, y: 572, width: 120, height: 76, fontSize: 72, fontWeight: 800, fontFamily: display, fill: palette.accent, textAlign: 'center', lineHeight: 1 },
        { id: id(), type: 'rect', role: 'custom', name: 'Factor B', x: 84, y: 660, width: 912, height: 184, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 24 },
        { id: id(), type: 'text', role: 'custom', name: 'Texto Factor B', text: 'Jerarquía visual limpia + recorte focal', x: 130, y: 726, width: 820, height: 56, fontSize: 42, fontWeight: 700, fontFamily: display, fill: palette.ink, textAlign: 'center' },
        { id: id(), type: 'text', role: 'custom', name: 'Signo igual', text: '=', x: 480, y: 858, width: 120, height: 76, fontSize: 72, fontWeight: 800, fontFamily: display, fill: palette.accent, textAlign: 'center', lineHeight: 1 },
        { id: id(), type: 'rect', role: 'custom', name: 'Resultado', x: 84, y: 948, width: 912, height: 230, fill: palette.accent, radius: 26, shadow: { color: 'rgba(0,0,0,0.2)', blur: 28, offsetX: 0, offsetY: 14 } },
        { id: id(), type: 'text', role: 'body', name: 'Texto resultado', text: 'Contenido que se guarda, se entiende y se comparte', x: 132, y: 1006, width: 816, height: 120, fontSize: 46, fontWeight: 800, fontFamily: display, fill: accentInk, textAlign: 'center', lineHeight: 1.16 },
      );
      break;
    }

    // 15
    case 'sticky-board': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'RESUMEN VISUAL', x: 84, y: 92, width: 560, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Notas rápidas para recordar', x: 84, y: 144, width: 912, height: 150, fontSize: 76, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.02 },
      );
      const notes = [
        { x: 96, y: 360, w: 420, h: 350, rot: -3, bg: '#C7EFE0', text: 'Idea clave #1:\nExplica el concepto con un ejemplo cotidiano.' },
        { x: 560, y: 410, w: 420, h: 350, rot: 2.5, bg: '#FBC7D1', text: 'Idea clave #2:\nDestaca el error más común al empezar.' },
        { x: 290, y: 790, w: 490, h: 350, rot: -1.5, bg: '#BFE4FF', text: 'Idea clave #3:\nLa regla práctica que cualquiera puede aplicar.' },
      ];
      notes.forEach((n, i) => {
        const noteId = id();
        const tapeW = Math.round(n.w * 0.4), tapeH = Math.round(tapeW * 0.28);
        els.push(
          { id: noteId, type: 'rect', role: 'custom', name: `Post-it ${i + 1}`, x: n.x, y: n.y, width: n.w, height: n.h, fill: n.bg, radius: 4, rotation: n.rot, shadowPreset: 'sticky-note' },
          { id: id(), type: 'image', role: 'custom', anchor: noteId, name: 'Cinta adhesiva', x: n.x + Math.round((n.w - tapeW) / 2), y: n.y - Math.round(tapeH * 0.42), width: tapeW, height: tapeH, rotation: n.rot - 2, assetPath: '/textures/masking-tape.jpg', imageFit: 'cover', blendMode: 'multiply', opacity: 0.78 },
          { id: id(), type: 'text', role: 'custom', anchor: noteId, name: 'Texto post-it', text: n.text, x: n.x + 36, y: n.y + 80, width: n.w - 72, height: n.h - 140, rotation: n.rot, fontSize: 40, fontWeight: 700, fontFamily: 'Caveat', fill: '#1B1917', lineHeight: 1.18, textAlign: 'center' },
        );
      });
      break;
    }

    // 16
    case 'photo-frame': {
      els.push(
        { id: id(), type: 'rect', role: 'custom', name: 'Marco de imagen', x: 76, y: 80, width: 928, height: 670, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 28, shadow: { color: 'rgba(0,0,0,0.16)', blur: 28, offsetX: 0, offsetY: 14 } },
        { id: id(), type: 'text', role: 'custom', name: 'Indicador imagen', text: 'Inserta una imagen de la galería, sube una foto o créala con IA', x: 160, y: 388, width: 760, height: 70, fontSize: 28, fontWeight: 600, fontFamily: bodyFont, fill: palette.muted, textAlign: 'center' },
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'CASO VISUAL', x: 84, y: 794, width: 520, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Un titular breve que acompañe la imagen', x: 84, y: 844, width: 912, height: 170, fontSize: 68, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.05 },
        { id: id(), type: 'text', role: 'body', name: 'Párrafo', text: 'Dos líneas de contexto claro para que la imagen se entienda de inmediato.', x: 84, y: 1044, width: 880, height: 140, fontSize: 34, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.35 },
      );
      break;
    }

    // 17
    case 'pull-quote': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'IDEA CENTRAL', x: 84, y: 100, width: 520, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.muted, charSpacing: 70 },
        { id: id(), type: 'rect', role: 'custom', name: 'Tarjeta cita', x: 84, y: 200, width: 912, height: 940, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 32, shadow: { color: 'rgba(0,0,0,0.14)', blur: 32, offsetX: 0, offsetY: 16 } },
        { id: id(), type: 'text', role: 'custom', name: 'Comillas', text: '“', x: 136, y: 240, width: 180, height: 180, fontSize: 220, fontWeight: 800, fontFamily: 'Instrument Serif', fill: palette.accent, lineHeight: 0.85 },
        { id: id(), type: 'text', role: 'heading', name: 'Cita principal', text: 'La claridad visual no es decoración: es la forma más rápida de explicar algo complejo.', x: 146, y: 420, width: 788, height: 430, fontSize: 66, fontWeight: 700, fontFamily: display, fill: palette.ink, lineHeight: 1.14 },
        { id: id(), type: 'rect', role: 'custom', name: 'Separador', x: 146, y: 920, width: 112, height: 6, fill: palette.accent, radius: 3 },
        { id: id(), type: 'text', role: 'body', name: 'Autor o fuente', text: 'NOMBRE DEL AUTOR · CONTEXTO O FUENTE', x: 146, y: 954, width: 788, height: 46, fontSize: 24, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.muted, charSpacing: 50 },
      );
      break;
    }

    // 18
    case 'editorial-collage': {
      const stripId = id();
      const noteId = id();
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'ESTUDIO DE COLLAGE', x: 84, y: 90, width: 620, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.muted, charSpacing: 70 },
        { id: id(), type: 'rect', role: 'custom', name: 'Marco collage', x: 84, y: 210, width: 760, height: 740, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 22, rotation: -1.5, shadow: { color: 'rgba(0,0,0,0.16)', blur: 28, offsetX: 0, offsetY: 16 } },
        { id: id(), type: 'text', role: 'custom', name: 'Espacio recorte', text: 'Añade aquí tu foto o recorte IA', x: 140, y: 540, width: 640, height: 60, fontSize: 30, fontWeight: 600, fontFamily: bodyFont, fill: palette.muted, textAlign: 'center', rotation: -1.5 },
        { id: stripId, type: 'rect', role: 'custom', name: 'Tira editorial', x: 110, y: 150, width: 720, height: 112, fill: palette.accent, radius: 6, rotation: 1.8, shadowPreset: 'sticky-note' },
        { id: id(), type: 'text', role: 'heading', anchor: stripId, name: 'Titular tira', text: 'COMPOSICIÓN CON CARÁCTER', x: 136, y: 184, width: 668, height: 50, rotation: 1.8, fontSize: 44, fontWeight: 800, fontFamily: display, fill: accentInk, textAlign: 'center' },
        { id: noteId, type: 'rect', role: 'custom', name: 'Post-it lateral', x: 644, y: 740, width: 352, height: 310, fill: '#F7DF64', radius: 4, rotation: 3.2, shadowPreset: 'sticky-note' },
        { id: id(), type: 'image', role: 'custom', anchor: noteId, name: 'Cinta adhesiva', x: 750, y: 720, width: 140, height: 40, rotation: 1, assetPath: '/textures/masking-tape.jpg', imageFit: 'cover', blendMode: 'multiply', opacity: 0.78 },
        { id: id(), type: 'text', role: 'custom', anchor: noteId, name: 'Texto post-it', text: 'Apunte clave:\nCombina foto + nota escrita a mano.', x: 676, y: 816, width: 288, height: 170, rotation: 3.2, fontSize: 38, fontWeight: 700, fontFamily: 'Caveat', fill: '#1B1917', textAlign: 'center', lineHeight: 1.18 },
        { id: id(), type: 'text', role: 'body', name: 'Pie editorial', text: 'Edita la tira, la nota o reemplaza la imagen central desde la galería.', x: 84, y: 1096, width: 560, height: 110, fontSize: 30, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, lineHeight: 1.35 },
      );
      break;
    }

    // 19
    case 'closing-cta': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'PARA LLEVARTE', x: 84, y: 210, width: 912, height: 36, fontSize: 24, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, textAlign: 'center', charSpacing: 80 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular de cierre', text: 'Guarda esta guía para tu próximo proyecto', x: 96, y: 286, width: 888, height: 280, fontSize: 88, fontWeight: 800, fontFamily: display, fill: palette.ink, textAlign: 'center', lineHeight: 1.02 },
        { id: id(), type: 'text', role: 'body', name: 'Subtítulo de cierre', text: 'Compártela con alguien de tu equipo o déjame en comentarios qué tema quieres ver después.', x: 140, y: 604, width: 800, height: 150, fontSize: 36, fontWeight: 400, fontFamily: bodyFont, fill: palette.muted, textAlign: 'center', lineHeight: 1.36 },
        { id: id(), type: 'rect', role: 'custom', name: 'Botón CTA', x: 250, y: 824, width: 580, height: 108, fill: palette.accent, radius: 54, shadow: { color: 'rgba(0,0,0,0.2)', blur: 24, offsetX: 0, offsetY: 12 } },
        { id: id(), type: 'text', role: 'custom', name: 'Texto CTA', text: 'Guardar y compartir →', x: 280, y: 856, width: 520, height: 50, fontSize: 36, fontWeight: 800, fontFamily: display, fill: accentInk, textAlign: 'center' },
        { id: id(), type: 'text', role: 'custom', name: 'Firma', text: brandHandle, x: 180, y: 1030, width: 720, height: 40, fontSize: 26, fontWeight: 600, fontFamily: 'Share Tech Mono', fill: palette.muted, textAlign: 'center', charSpacing: 50 },
      );
      break;
    }

    // 20
    case 'summary-takeaways': {
      els.push(
        { id: id(), type: 'text', role: 'kicker', name: 'Etiqueta', text: 'EN RESUMEN · TL;DR', x: 84, y: 96, width: 620, height: 32, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: palette.accent, charSpacing: 70 },
        { id: id(), type: 'text', role: 'heading', name: 'Titular', text: 'Quédate con estas 3 ideas', x: 84, y: 150, width: 912, height: 130, fontSize: 74, fontWeight: 800, fontFamily: display, fill: palette.ink, lineHeight: 1.04 },
      );
      const takeaways = [
        'Empieza siempre por una estructura probada en lugar de una página en blanco.',
        'Mantén el mismo ambiente, paleta y tipografía en todas las láminas.',
        'Reutiliza recortes y assets mejorados con IA desde la galería compartida.',
      ];
      takeaways.forEach((line, i) => {
        const y = 330 + i * 214;
        els.push(
          { id: id(), type: 'rect', role: 'custom', name: `Bloque resumen ${i + 1}`, x: 84, y, width: 912, height: 182, fill: palette.panel, stroke: borderCol, strokeWidth: 2, radius: 22 },
          { id: id(), type: 'rect', role: 'custom', name: `Barra ${i + 1}`, x: 84, y: y + 28, width: 10, height: 126, fill: palette.accent, radius: 5 },
          { id: id(), type: 'text', role: 'custom', name: `Idea ${i + 1}`, text: line, x: 130, y: y + 44, width: 824, height: 108, fontSize: 34, fontWeight: 600, fontFamily: bodyFont, fill: palette.ink, lineHeight: 1.3 },
        );
      });
      els.push(
        { id: id(), type: 'rect', role: 'custom', name: 'Barra final', x: 84, y: 1014, width: 912, height: 154, fill: palette.accent, radius: 24, shadow: { color: 'rgba(0,0,0,0.18)', blur: 24, offsetX: 0, offsetY: 12 } },
        { id: id(), type: 'text', role: 'body', name: 'CTA final', text: '¿Cuál de estas recetas usarías primero? Comenta abajo.', x: 128, y: 1054, width: 640, height: 80, fontSize: 31, fontWeight: 700, fontFamily: display, fill: accentInk, lineHeight: 1.24 },
        { id: id(), type: 'text', role: 'custom', name: 'Marca', text: brandHandle, x: 770, y: 1076, width: 192, height: 34, fontSize: 22, fontWeight: 700, fontFamily: 'Share Tech Mono', fill: accentInk, textAlign: 'right' },
      );
      break;
    }
  }

  if (total > 1) els.push(folio(index, total, palette));

  return {
    version: 1,
    width: W,
    height: H,
    background: palette.background,
    elements: els,
    ...(recipeId === 'photo-frame' ? { artFrame: { x: 76, y: 80, width: 928, height: 670 } } : {}),
  };
}
