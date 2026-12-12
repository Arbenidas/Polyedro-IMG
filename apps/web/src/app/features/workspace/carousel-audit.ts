import type { SocialCanvasElement, SocialCanvasScene } from '@polyedro/contracts';
import { contrastRatio } from './carousel-color';
import { SAFE } from './carousel-system';

export type CarouselIssueKind = 'heading-size' | 'contrast' | 'margin' | 'overlap';
export type CarouselIssue = { slide: number; kind: CarouselIssueKind; message: string; elementId?: string };

const V1_STRICT_STYLES = new Set(['swiss', 'editorial', 'minimal', 'paper']);
const DECORATION = (role = '') => role === 'background' || role === 'template' || role === 'composition' || role === 'finish' || role.startsWith('deco:') || role === 'layout-decoration' || role === 'art-placeholder' || role === 'art-overlay';
const visibleText = (e: SocialCanvasElement) => e.type === 'text' && !e.hidden && !!e.text?.trim() && !DECORATION(e.role);
const intersects = (a: SocialCanvasElement, b: SocialCanvasElement, tolerance = 2) =>
  a.x + tolerance < b.x + b.width && b.x + tolerance < a.x + a.width && a.y + tolerance < b.y + b.height && b.y + tolerance < a.y + a.height;
const name = (e: SocialCanvasElement) => e.name ?? (e.role === 'heading' ? 'el título' : e.role === 'body' ? 'el texto' : e.role === 'kicker' ? 'el antetítulo' : `«${(e.text ?? '').slice(0, 24)}»`);

function isDecorativeImage(e: SocialCanvasElement, scene: SocialCanvasScene): boolean {
  if (DECORATION(e.role)) return true;
  if (e.role === 'plate' || e.role === 'cutout') return true;
  if (e.assetPath?.startsWith('/textures/')) return true;
  if (e.locked && (e.opacity ?? 1) < 0.7) return true;
  // Fondo fotográfico a sangre completa: está pensado para llevar texto encima.
  if (e.x <= 12 && e.y <= 12 && e.width >= scene.width - 24 && e.height >= scene.height - 24) return true;
  return false;
}

/** Comprueba si entre la imagen (imgIdx) y el texto (textIdx) existe una tarjeta/panel sólido que proteja la lectura. */
function hasOpaqueCardBetween(scene: SocialCanvasScene, imgIdx: number, textIdx: number): boolean {
  if (textIdx <= imgIdx) return false;
  const text = scene.elements[textIdx]!;
  const cx = text.x + text.width / 2;
  const cy = text.y + text.height / 2;
  for (let i = imgIdx + 1; i < textIdx; i++) {
    const mid = scene.elements[i]!;
    if (mid.hidden || (mid.opacity ?? 1) < 0.6) continue;
    if (mid.type !== 'rect' && mid.type !== 'circle' && mid.type !== 'ellipse') continue;
    if (!mid.fill || mid.fill === 'transparent') continue;
    if (cx >= mid.x && cx <= mid.x + mid.width && cy >= mid.y && cy <= mid.y + mid.height) return true;
  }
  return false;
}

/** Color sobre el que se lee una capa: la forma rellena más alta que tiene debajo, o el fondo. */
function backdrop(scene: SocialCanvasScene, index: number): string | null {
  const layer = scene.elements[index]!;
  const cx = layer.x + Math.min(layer.width, 40) / 2, cy = layer.y + Math.min(layer.height, 40) / 2;
  for (let i = index - 1; i >= 0; i--) {
    const under = scene.elements[i]!;
    if (under.hidden || (under.opacity ?? 1) < 0.5) continue;
    if (cx < under.x || cx > under.x + under.width || cy < under.y || cy > under.y + under.height) continue;
    // Una imagen (o el hueco de una imagen que la IA aún no pintó) no tiene un color fijo que medir.
    if (under.type === 'image' || under.role === 'image-slot') return null;
    if ((under.type === 'rect' || under.type === 'circle' || under.type === 'ellipse') && /^#[0-9a-f]{6}$/i.test(under.fill ?? '')) return under.fill!;
  }
  return scene.background;
}

/**
 * Revisión automática del carrusel: mismo tamaño de título en todas las
 * láminas, contraste suficiente, nada fuera de márgenes ni encimado.
 */
export function auditCarousel(scenes: SocialCanvasScene[]): CarouselIssue[] {
  const issues: CarouselIssue[] = [];
  const headings = scenes.map(scene => scene.elements.find(e => e.role === 'heading' && !e.hidden)?.fontSize).filter((size): size is number => !!size);
  const counts = new Map<number, number>();
  for (const size of headings) counts.set(size, (counts.get(size) ?? 0) + 1);
  const common = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0];

  scenes.forEach((scene, s) => {
    const slide = s + 1;
    // Solo las plantillas rígidas v1 usan márgenes SAFE estrictos; las composiciones
    // v2 y las dirigidas por IA permiten composición libre dentro de los bordes del lienzo.
    const strictSafe = !!scene.direction && V1_STRICT_STYLES.has(String(scene.direction));
    const heading = scene.elements.find(e => e.role === 'heading' && !e.hidden);
    if (heading?.fontSize && common && Math.round(heading.fontSize) !== Math.round(common))
      issues.push({ slide, kind: 'heading-size', elementId: heading.id, message: `El título mide ${Math.round(heading.fontSize)} px y el resto del carrusel ${Math.round(common)} px.` });

    scene.elements.forEach((layer, index) => {
      if (!visibleText(layer)) return;
      const color = backdrop(scene, index);
      if (color && /^#[0-9a-f]{6}$/i.test(layer.fill ?? '')) {
        const size = layer.fontSize ?? 32, bold = (layer.fontWeight ?? 400) >= 700;
        const minimum = size >= 40 || (bold && size >= 30) ? 3 : 4.5;
        const ratio = contrastRatio(layer.fill!, color);
        if (ratio < minimum) issues.push({ slide, kind: 'contrast', elementId: layer.id, message: `${capital(name(layer))} tiene contraste ${ratio.toFixed(1)}:1 (mínimo ${minimum}:1).` });
      }
      const out = strictSafe
        ? layer.x < SAFE.left - 2 || layer.x + layer.width > SAFE.right + 2 || layer.y < SAFE.top - 2 || layer.y + layer.height > SAFE.bottom + 2
        : layer.x < -4 || layer.x + layer.width > scene.width + 4 || layer.y < -4 || layer.y + layer.height > scene.height + 4;
      if (out) issues.push({ slide, kind: 'margin', elementId: layer.id, message: `${capital(name(layer))} se corta fuera del borde de la lámina.` });
    });

    const textEntries = scene.elements
      .map((el, idx) => ({ el, idx }))
      .filter(({ el }) => visibleText(el) && !(!strictSafe && el.rotation));
    for (let i = 0; i < textEntries.length; i++) for (let j = i + 1; j < textEntries.length; j++) {
      const a = textEntries[i]!.el, b = textEntries[j]!.el;
      if (a.anchor && a.anchor === b.anchor) continue;
      if (intersects(a, b, strictSafe ? 2 : 12)) issues.push({ slide, kind: 'overlap', elementId: b.id, message: `${capital(name(a))} se encima con ${name(b)}.` });
    }
    const imageEntries = scene.elements
      .map((el, idx) => ({ el, idx }))
      .filter(({ el }) => el.type === 'image' && !el.hidden && !isDecorativeImage(el, scene));
    for (const img of imageEntries) for (const txt of textEntries) {
      if (img.el.anchor && img.el.anchor === txt.el.anchor) continue;
      if (hasOpaqueCardBetween(scene, img.idx, txt.idx)) continue;
      if (intersects(img.el, txt.el, 8)) issues.push({ slide, kind: 'overlap', elementId: txt.el.id, message: `${capital(name(txt.el))} queda encima de una imagen.` });
    }
  });
  return issues;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
