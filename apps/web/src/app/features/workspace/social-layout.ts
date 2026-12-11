import type { SocialArtDirection, SocialCanvasScene, SocialSlide } from '@polyedro/contracts';
import type { ScenePalette } from './social-scene.mutations';
import { CAROUSEL_STYLE_LIST } from '../carousel/carousel-styles';
import { composeSocialSlide } from '../carousel/carousel-bridge';

/** Estilos que ofrece la mesa de trabajo: los cuatro sistemas del carrusel v2. */
export const ART_DIRECTIONS: Array<{ id: SocialArtDirection; label: string; description: string }> =
  CAROUSEL_STYLE_LIST.map(style => ({ id: style.id, label: style.label, description: style.description }));

/**
 * Compone una lámina con el motor del carrusel v2. La paleta y el resto de
 * láminas ya no deciden nada: el estilo trae su propio sistema visual.
 */
export function editorialScene(slide: SocialSlide, index: number, total: number, _palette: ScenePalette, direction: SocialArtDirection = 'grid-stickers', _all?: SocialSlide[], brand = ''): SocialCanvasScene {
  return composeSocialSlide(slide, index, total, direction, brand);
}
