import type { OutputKind } from "@polyedro/contracts";

/**
 * Un solo nombre por tipo de pieza en toda la app. Antes convivían
 * «Publicación», «Social» y «Carrusel» para lo mismo, y «Guion» con «Video corto».
 */
export const OUTPUT_KIND_LABELS: Record<OutputKind, string> = { script: "Video", social: "Carrusel", blog: "Artículo" };
export const OUTPUT_KIND_ORDER: ReadonlyArray<OutputKind> = ["script", "social", "blog"];

export function outputKindLabel(kind: string): string {
  return OUTPUT_KIND_LABELS[kind as OutputKind] ?? kind;
}
