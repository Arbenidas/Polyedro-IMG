import type { SocialCanvasElement, SocialCanvasScene, SocialSlide } from '@polyedro/contracts';
import type { ScenePalette } from './social-scene.mutations';
import { contrastRatio } from './carousel-color';
import { syncCarouselFromScene } from '../carousel/carousel-bridge';

export const CANVAS = { width: 1080, height: 1350 } as const;
/** Área segura de lectura: usada por la revisión automática y conectores. */
export const SAFE = { left: 88, right: 992, top: 96, bottom: 1254 } as const;

/** El color de texto con contraste suficiente sobre `background`. */
export function readable(preferred: string, background: string, palette: ScenePalette, minimum = 4.5): string {
  if (contrastRatio(preferred, background) >= minimum) return preferred;
  const options = [palette.ink, palette.background, '#111111', '#ffffff'];
  return options.reduce((best, color) => contrastRatio(color, background) > contrastRatio(best, background) ? color : best, options[0]!);
}

/** Recalcula las flechas a partir de la posición actual de sus nodos. */
export function routeConnectors(scene: SocialCanvasScene): SocialCanvasScene {
  const byId = new Map(scene.elements.map(e => [e.id, e]));
  const lines = new Map<string, SocialCanvasElement>();
  const elements = scene.elements.map(element => {
    if (!element.connector) return element;
    const from = byId.get(element.connector.from), to = byId.get(element.connector.to);
    if (!from || !to) return element;
    const route = connectorPoints(from, to);
    const next = { ...element, x: route.x1, y: route.y1, width: route.x2 - route.x1, height: route.y2 - route.y1 };
    if (element.role) lines.set(element.role.replace(/^edge:/, ''), next);
    return next;
  });
  return {
    ...scene, elements: elements.map(element => {
      if (!element.role?.startsWith('edge-label:') || element.edited) return element;
      const line = lines.get(element.role.slice('edge-label:'.length));
      if (!line) return element;
      const vertical = Math.abs(line.height) >= Math.abs(line.width);
      const mx = line.x + line.width / 2, my = line.y + line.height / 2;
      const x = vertical ? (mx + 16 + element.width <= SAFE.right ? mx + 16 : mx - 16 - element.width) : mx - element.width / 2;
      return { ...element, x: Math.max(SAFE.left, Math.min(SAFE.right - element.width, x)), y: vertical ? my - element.height / 2 : my - element.height - 10 };
    }),
  };
}

export function connectorPoints(from: { x: number; y: number; width: number; height: number }, to: { x: number; y: number; width: number; height: number }) {
  const gap = 10;
  const a = { x: from.x + from.width / 2, y: from.y + from.height / 2 }, b = { x: to.x + to.width / 2, y: to.y + to.height / 2 };
  const dx = b.x - a.x, dy = b.y - a.y;
  if (Math.abs(dy) * (from.width + to.width) >= Math.abs(dx) * (from.height + to.height)) {
    const down = dy >= 0;
    return { x1: a.x, y1: down ? from.y + from.height + gap : from.y - gap, x2: b.x, y2: down ? to.y - gap : to.y + to.height + gap };
  }
  const right = dx >= 0;
  return { x1: right ? from.x + from.width + gap : from.x - gap, y1: a.y, x2: right ? to.x - gap : to.x + to.width + gap, y2: b.y };
}

/**
 * Conserva lo que hizo la persona al regenerar o cambiar de estilo: las piezas
 * de plantilla marcadas como editadas mantienen posición, tamaño y formato, y
 * las capas propias (texto añadido, imágenes) se quedan.
 */
export function mergeEdits(previous: SocialCanvasScene | undefined, next: SocialCanvasScene): SocialCanvasScene {
  if (!previous) return next;
  const counts = new Map<string, number>();
  for (const e of previous.elements) if (e.role) counts.set(e.role, (counts.get(e.role) ?? 0) + 1);
  const byRole = new Map(previous.elements.filter(e => e.role && counts.get(e.role) === 1).map(e => [e.role!, e]));
  const ids = new Map<string, string>();
  const elements = next.elements.map(element => {
    const old = element.role ? byRole.get(element.role) : undefined;
    if (!old || old.type !== element.type) return element;
    ids.set(element.id, old.id);
    if (!old.edited) return { ...element, id: old.id, ...(old.hidden ? { hidden: true } : {}) };
    const sameText = old.text === element.text;
    return {
      ...element, id: old.id, edited: true, x: old.x, y: old.y, width: old.width, height: old.height,
      rotation: old.rotation, opacity: old.opacity, hidden: old.hidden, locked: old.locked,
      ...(element.type === 'text' ? { fontSize: old.fontSize, fontFamily: old.fontFamily, fontWeight: old.fontWeight, fontStyle: old.fontStyle, fill: old.fill, textAlign: old.textAlign, lineHeight: old.lineHeight, charSpacing: old.charSpacing, underline: old.underline, textStyles: sameText ? old.textStyles : element.textStyles } : { fill: old.fill, stroke: old.stroke }),
    };
  });
  const remap = (value?: string) => (value && ids.get(value)) ?? value;
  const mapped = elements.map(e => ({ ...e, ...(e.anchor ? { anchor: remap(e.anchor) } : {}), ...(e.connector ? { connector: { from: remap(e.connector.from)!, to: remap(e.connector.to)! } } : {}) }));
  const templateRoles = new Set(next.elements.map(e => e.role).filter(Boolean));
  const discarded = new Set(['art-placeholder', 'layout-decoration', 'template', 'art-overlay']);
  const v2 = ['grid-stickers', 'bento-dark', 'neo-brutal', 'swiss-orange'].includes(String(next.direction ?? ''));
  const userLayer = (e: SocialCanvasElement) => !e.role || e.role.startsWith('custom') || ['generated', 'illustration', 'logo'].includes(e.role);
  const own = v2 ? previous.elements.filter(e => userLayer(e) && !(e.role && templateRoles.has(e.role)))
    : previous.elements.filter(e => e.role?.startsWith('custom') || (!e.role && e.type !== 'rect' && e.type !== 'circle' && e.type !== 'ellipse' && e.type !== 'line') || (!!e.role && !templateRoles.has(e.role) && !discarded.has(e.role) && (e.type === 'image' || e.type === 'svg')));
  const images = own.filter(e => e.type === 'image' && e.role !== 'logo');
  let result = mapped;
  if (images.length) result = result.filter(e => e.role !== 'art-placeholder');
  const firstText = result.findIndex(e => e.type === 'text');
  result = [...result.slice(0, firstText < 0 ? result.length : firstText), ...own.filter(e => e.type !== 'text'), ...result.slice(firstText < 0 ? result.length : firstText), ...own.filter(e => e.type === 'text')];
  return routeConnectors({ ...next, elements: result });
}

/**
 * Lleva a los datos de la lámina lo que la persona escribió en el lienzo, para
 * que regenerar o cambiar de estilo use su texto y no el de la IA.
 */
export function syncSlideFromScene(slide: SocialSlide, scene: SocialCanvasScene): void {
  if (slide.carousel) { syncCarouselFromScene(slide, scene); return; }
  const text = (role: string) => scene.elements.find(e => e.role === role && e.type === 'text')?.text;
  const edited = (rendered: string | undefined, original = '') => rendered !== undefined && rendered !== original && rendered !== original.toUpperCase();
  for (const role of ['heading', 'example'] as const) { const value = text(role); if (value !== undefined) slide[role] = value; }
  const kicker = text('kicker');
  if (edited(kicker, slide.kicker)) slide.kicker = kicker;
  const body = text('body');
  if (slide.layout === 'quote') { const plain = body?.replace(/^—\s*/, ''); if (edited(plain, slide.body)) slide.body = plain!; }
  else if (body !== undefined) slide.body = body;
  slide.visual?.items?.forEach((item, i) => {
    const label = text('item-label-' + i), detail = text('item-detail-' + i);
    if (edited(label, item.label)) item.label = label!;
    if (detail !== undefined) item.detail = detail;
  });
  if (slide.stat) { const value = text('stat-value'), caption = text('stat-caption'); if (value !== undefined) slide.stat.value = value; if (edited(caption, slide.stat.caption)) slide.stat.caption = caption; }
  if (slide.diagram) {
    for (const node of slide.diagram.nodes) { const label = text('node-label:' + node.id), detail = text('node-detail:' + node.id); if (label !== undefined) node.label = label; if (detail !== undefined) node.detail = detail; }
    for (const edge of slide.diagram.edges) { const label = text(`edge-label:${edge.from}:${edge.to}`); if (label !== undefined) edge.label = label; }
  }
}
