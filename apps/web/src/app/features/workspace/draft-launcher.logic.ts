export type DraftStage = "research" | "save" | "queued" | "generating" | "done" | "failed" | "cancelled";

const PHASES: Record<string, string> = {
  preparing: "Preparando la ficha…",
  generating: "Redactando el borrador…",
  validating: "Revisando contenido y fuentes…",
  saving: "Guardando la pieza…",
};

/** Una frase por etapa, la misma en la tarjeta de progreso y en el botón que la arrancó. */
export function draftDetail(stage: DraftStage, phase?: string): string {
  switch (stage) {
    case "research": return "Investigando el tema y sus fuentes…";
    case "save": return "Preparando el tema…";
    case "queued": return "En espera para comenzar…";
    case "generating": return (phase && PHASES[phase]) || "Redactando el borrador…";
    case "done": return "Borrador listo.";
    case "cancelled": return "Se canceló el borrador.";
    default: return "No se pudo crear el borrador.";
  }
}

/** Pantallas desde las que tiene sentido abrir el editor sin preguntar al terminar. */
export function isAutoOpenUrl(url: string, brandId: string): boolean {
  const path = url.split(/[?#]/)[0] ?? "";
  const base = `/brands/${brandId}/`;
  if (!path.startsWith(base)) return false;
  const rest = path.slice(base.length);
  return /^(estudio$|radar(\/|$)|topics\/|ideas\/new$|scripts\/new$|biblioteca$)/.test(rest) && !rest.startsWith("radar/virales");
}
