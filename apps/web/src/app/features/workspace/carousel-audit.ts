import type { SocialCanvasElement, SocialCanvasScene } from '@polyedro/contracts';
import { contrastRatio } from './carousel-color';
import { SAFE } from './carousel-system';

export type CarouselIssueKind = 'heading-size' | 'contrast' | 'margin' | 'overlap';
export type CarouselIssue = { slide: number; kind: CarouselIssueKind; message: string; elementId?: string };

const V2_STYLES = new Set(['grid-stickers', 'bento-dark', 'neo-brutal', 'swiss-orange']);
const DECORATION = (role = '') => role === 'background' || role === 'template' || role.startsWith('deco:') || role === 'layout-decoration' || role === 'art-placeholder' || role === 'art-overlay';
const visibleText = (e: SocialCanvasElement) => e.type === 'text' && !e.hidden && !!e.text?.trim() && !DECORATION(e.role);
const intersects = (a: SocialCanvasElement, b: SocialCanvasElement, tolerance = 2) =>
  a.x + tolerance < b.x + b.width && b.x + tolerance < a.x + a.width && a.y + tolerance < b.y + b.height && b.y + tolerance < a.y + a.height;
const name = (e: SocialCanvasElement) => e.name ?? (e.role === 'heading' ? 'el título' : e.role === 'body' ? 'el texto' : e.role === 'kicker' ? 'el antetítulo' : `«${(e.text ?? '').slice(0, 24)}»`);

/** Color sobre el que se lee una capa: la forma rellena más alta que tiene debajo, o el fondo. */
function backdrop(scene: SocialCanvasScene, index: number): string | null {
  const layer = scene.elements[index]!;
  const cx = layer.x + Math.min(layer.width, 40) / 2, cy = layer.y + Math.min(layer.height, 40) / 2;
  for (let i = index - 1; i >= 0; i--) {
    const under = scene.elements[i]!;
    if (under.hidden || (under.opacity ?? 1) < 0.5) continue;
    if (cx < under.x || cx > under.x + under.width || cy < under.y || cy > under.y + under.height) continue;
    if (under.type === 'image') return null;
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
    // Carrusel v2: cada estilo tiene sus márgenes y algunas superposiciones son a propósito
    // (el sticker sobre el titular, el texto sobre la foto, el objeto que tapa el titular).
    const v2 = V2_STYLES.has(String(scene.direction ?? ''));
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
      const out = v2
        ? layer.x < -2 || layer.x + layer.width > scene.width + 2 || layer.y < -2 || layer.y + layer.height > scene.height + 2
        : layer.x < SAFE.left - 2 || layer.x + layer.width > SAFE.right + 2 || layer.y < SAFE.top - 2 || layer.y + layer.height > SAFE.bottom + 2;
      if (out) issues.push({ slide, kind: 'margin', elementId: layer.id, message: `${capital(name(layer))} sale de los márgenes de la lámina.` });
    });

    const texts = scene.elements.filter(e => visibleText(e) && !(v2 && e.rotation));
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      if (intersects(texts[i]!, texts[j]!, v2 ? 10 : 2)) issues.push({ slide, kind: 'overlap', elementId: texts[j]!.id, message: `${capital(name(texts[i]!))} se encima con ${name(texts[j]!)}.` });
    }
    const images = scene.elements.filter(e => e.type === 'image' && !e.hidden && e.role !== 'template' && e.role !== 'composition' && !(v2 && (e.role === 'plate' || e.role === 'cutout')));
    for (const image of images) for (const text of texts) {
      if (intersects(image, text, 4)) issues.push({ slide, kind: 'overlap', elementId: text.id, message: `${capital(name(text))} queda encima de una imagen.` });
    }
  });
  return issues;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
