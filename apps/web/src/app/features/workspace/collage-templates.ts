import { Injectable } from '@angular/core';
import type { SocialCanvasScene } from '@polyedro/contracts';
import { PERSONAL_TEMPLATES } from './templates/personal';
import { EXPLAIN_TEMPLATES } from './templates/explain';
import { DIAGRAM_TEMPLATES } from './templates/diagram';
import { PRODUCT_TEMPLATES } from './templates/product';
import { SOCIAL_TEMPLATES } from './templates/social';
import { TECH_TEMPLATES } from './templates/tech';
import { PRINT_TEMPLATES } from './templates/print';

export type CollageTemplateCategory = 'redes' | 'personal' | 'explica' | 'diagrama' | 'producto' | 'tecnologia' | 'imprenta';

/** Plantilla por capas: un diseño completo con su paleta, tipografía y piezas de collage. */
export type CollageTemplate = {
  id: string;
  category: CollageTemplateCategory;
  name: string;
  detail: string;
  tags: string[];
  build: () => SocialCanvasScene;
};

export const COLLAGE_CATEGORIES: Array<{ id: CollageTemplateCategory; label: string; hint: string }> = [
  { id: 'redes', label: 'Redes', hint: 'Fotos, recortes con borde blanco y garabatos' },
  { id: 'personal', label: 'Marca personal', hint: 'Preséntate, opina y cuenta tu historia' },
  { id: 'explica', label: 'Explicar un tema', hint: 'Definiciones, pasos, mitos y resúmenes' },
  { id: 'diagrama', label: 'Diagramas', hint: 'Flujos, ciclos, matrices y mapas' },
  { id: 'producto', label: 'Productos', hint: 'Lanzamientos, ofertas, fichas y reseñas' },
  { id: 'tecnologia', label: 'Tecnología', hint: 'IA, código, gadgets, apps y seguridad' },
  { id: 'imprenta', label: 'Imprenta', hint: 'Risografía, linóleo, bitmap y fotocopia' },
];

export const COLLAGE_TEMPLATES: CollageTemplate[] = [
  ...SOCIAL_TEMPLATES,
  ...PERSONAL_TEMPLATES,
  ...EXPLAIN_TEMPLATES,
  ...DIAGRAM_TEMPLATES,
  ...PRODUCT_TEMPLATES,
  ...TECH_TEMPLATES,
  ...PRINT_TEMPLATES,
];

export const collageTemplate = (id: string) => COLLAGE_TEMPLATES.find(t => t.id === id);

/** Búsqueda sin tildes por nombre, detalle, etiquetas y categoría. */
export function searchCollageTemplates(query: string, category: CollageTemplateCategory | 'all' = 'all') {
  const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const words = norm(query).split(/\s+/).filter(Boolean);
  return COLLAGE_TEMPLATES.filter(t => {
    if (category !== 'all' && t.category !== category) return false;
    const label = COLLAGE_CATEGORIES.find(c => c.id === t.category)?.label ?? '';
    const hay = norm([t.name, t.detail, label, ...t.tags].join(' '));
    return words.every(w => hay.includes(w));
  });
}

/** Miniaturas ya dibujadas (showroom y panel del editor): se dibujan una sola vez por sesión. */
@Injectable({ providedIn: 'root' })
export class TemplateThumbCache {
  readonly small = new Map<string, string>();
  readonly large = new Map<string, string>();
}
