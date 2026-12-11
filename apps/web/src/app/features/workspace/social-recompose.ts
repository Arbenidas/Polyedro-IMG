import type { SocialArtDirection, SocialCanvasElement, SocialCanvasScene, SocialSlide } from '@polyedro/contracts';
import type { ScenePalette } from './social-scene.mutations';
import { util } from 'fabric/es';
import { remapTextStyles } from './text-style-remap';
import { editorialScene } from './social-layout';
import { mergeEdits } from './carousel-system';

/**
 * Rehace la lámina con la plantilla y el estilo pedidos sin perder lo que hizo
 * la persona: las piezas marcadas como editadas conservan posición y formato,
 * las capas propias (texto añadido, imágenes) se quedan y el formato de las
 * palabras que sobreviven a una reescritura se traslada al texto nuevo.
 */
export function recomposeSlide(slide: SocialSlide, index: number, total: number, p: ScenePalette, direction: SocialArtDirection, all?: SocialSlide[], brand = ''): SocialCanvasScene {
  const before = slide.scene;
  const next = mergeEdits(before, editorialScene(slide, index, total, p, direction, all, brand));
  if (!before) return next;
  const previous = new Map(before.elements.filter(e => e.type === 'text' && e.role && e.textStyles?.length).map(e => [e.id, e]));
  return { ...next, elements: next.elements.map(e => {
    const old = previous.get(e.id);
    if (!old || e.type !== 'text' || old.text === e.text) return e;
    return { ...e, textStyles: remapRuns(old, e.text ?? '') };
  }) };
}

function remapRuns(old: SocialCanvasElement, text: string): SocialCanvasElement['textStyles'] {
  const before = util.stylesFromArray(old.textStyles ?? [], old.text ?? '');
  let line = 0, column = 0;
  const styles = util.string.graphemeSplit(old.text ?? '').map(char => { if (char === '\n') { line++; column = 0; return {}; } return before[line]?.[column++] ?? {}; });
  const mapped = remapTextStyles(old.text ?? '', text, styles);
  const byLine: Record<number, Record<number, typeof mapped[number]>> = {};
  line = 0; column = 0;
  util.string.graphemeSplit(text).forEach((char, index) => { if (char === '\n') { line++; column = 0; } else { const style = mapped[index]; if (style && Object.keys(style).length) (byLine[line] ??= {})[column] = style; column++; } });
  return util.stylesToArray(byLine, text) as SocialCanvasElement['textStyles'];
}
