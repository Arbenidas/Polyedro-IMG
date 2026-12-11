import type { SocialCanvasElement, SocialCanvasScene } from "@polyedro/contracts";

export type ScenePalette = { background: string; ink: string; muted: string; accent: string; panel: string };
export type SceneTextField = "heading" | "body" | "kicker" | "example";
export type SceneTextValues = Partial<Record<SceneTextField, string | undefined>>;

const FIELD_ROLES: SceneTextField[] = ["heading", "body", "kicker", "example"];

function hexLuminance(hex: string): number | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1]!, 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function hexSaturation(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0;
  const n = parseInt(m[1]!, 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

/** Reescribe el color de fondo y de cada capa de forma inteligente por rol, luminancia y saturación,
 *  respetando post-its y capas con texto anclado sobre notas de color. */
export function recolorScene(scene: SocialCanvasScene, _from: ScenePalette, to: ScenePalette): SocialCanvasScene {
  const stickyIds = new Set(
    scene.elements
      .filter(el => el.type === "rect" && /post-it|nota adhesiva/i.test(el.name ?? ""))
      .map(el => el.id),
  );
  const targetDark = (hexLuminance(to.background) ?? 240) < 125;

  const mapColor = (hex: string | undefined, role: "text" | "shape" | "accent" | "card"): string | undefined => {
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex.trim())) return hex;
    const sat = hexSaturation(hex);
    const lum = hexLuminance(hex) ?? 128;
    if (role === "card") return sat > 0.35 ? to.accent : to.panel;
    if (role === "accent" || sat > 0.32) return to.accent;
    if (role === "text") {
      // Grises intermedios -> muted; texto principal (muy oscuro o muy claro) -> ink
      if (lum > 78 && lum < 185) return to.muted;
      return to.ink;
    }
    // Formas / líneas neutras
    if (lum > 78 && lum < 190) return to.muted;
    return targetDark ? to.panel : to.ink;
  };

  return {
    ...scene,
    background: to.background,
    elements: scene.elements.map((element) => {
      // Conservar post-its y sus textos anclados para que no pierdan contraste
      if (stickyIds.has(element.id) || (element.anchor && stickyIds.has(element.anchor))) return element;
      if (element.type === "image") return element;

      if (element.type === "text") {
        const isMutedRole = element.role === "folio" || (element.opacity ?? 1) < 0.82;
        const nextFill = isMutedRole ? to.muted : mapColor(element.fill, "text");
        return {
          ...element,
          ...(element.fill !== undefined ? { fill: nextFill } : {}),
          ...(element.textStyles ? {
            textStyles: element.textStyles.map(run => ({
              ...run,
              style: { ...run.style, ...(run.style.fill !== undefined ? { fill: mapColor(run.style.fill, "accent") } : {}) },
            })),
          } : {}),
        };
      }

      if (element.type === "rect" || element.type === "circle" || element.type === "ellipse") {
        const isCard = /tarjeta|panel|card|marco/i.test(element.name ?? "");
        return {
          ...element,
          ...(element.fill !== undefined ? { fill: mapColor(element.fill, isCard ? "card" : "shape") } : {}),
          ...(element.stroke !== undefined ? { stroke: mapColor(element.stroke, "shape") } : {}),
        };
      }

      if (element.type === "line") {
        return {
          ...element,
          ...(element.stroke !== undefined ? { stroke: mapColor(element.stroke, "shape") } : {}),
        };
      }

      return element;
    }),
  };
}

/** Cambia la familia tipográfica en todas las capas de texto editoriales
 *  (conservando notas a mano como Caveat). */
export function remapSceneFonts(scene: SocialCanvasScene, face: string): SocialCanvasScene {
  const preserve = new Set(["Caveat"]);
  const isMonoFace = /mono/i.test(face);
  return {
    ...scene,
    elements: scene.elements.map((element) => {
      if (element.type !== "text") return element;
      if (element.fontFamily && preserve.has(element.fontFamily)) return element;
      if (!isMonoFace && element.role === "folio") return element;
      return { ...element, fontFamily: face };
    }),
  };
}

/** Empareja el texto de los campos de la lámina con las capas de la escena.
 *  Es la sincronización que hace editable el titular/cuerpo sin tocar el resto
 *  de la composición. */
export function syncSceneText(scene: SocialCanvasScene, values: SceneTextValues): SocialCanvasScene {
  let changed = false;
  const elements = scene.elements.map((element) => {
    const role = element.role as SceneTextField | undefined;
    if (!role || !FIELD_ROLES.includes(role)) return element;
    const next = values[role];
    if (next === undefined || element.text === next) return element;
    changed = true;
    return { ...element, text: next };
  });
  return changed ? { ...scene, elements } : scene;
}

/** Renumera el folio de una lámina tras mover, añadir o borrar. */
export function refreshSceneFolio(scene: SocialCanvasScene, index: number, total: number): SocialCanvasScene {
  const label = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  let changed = false;
  const elements = scene.elements.map((element) => {
    if (element.role !== "folio" || element.text === label) return element;
    changed = true;
    return { ...element, text: label };
  });
  return changed ? { ...scene, elements } : scene;
}

export function addLayer(scene: SocialCanvasScene, layer: SocialCanvasElement): SocialCanvasScene {
  return { ...scene, elements: [...scene.elements, layer] };
}

/** Inserta una imagen por debajo del primer texto para no tapar el titular. */
export function insertLayerBeforeText(scene: SocialCanvasScene, layer: SocialCanvasElement): SocialCanvasScene {
  // Una imagen real ocupa el hueco: el marcador de posición ya no hace falta.
  const elements = scene.elements.filter((element) => layer.type !== "image" || element.role !== "art-placeholder");
  const firstText = elements.findIndex((element) => element.type === "text");
  elements.splice(firstText < 0 ? elements.length : firstText, 0, layer);
  return { ...scene, elements };
}

/** Cambios que cuentan como edición de la persona (el texto en sí viaja a los campos de la lámina). */
const EDIT_KEYS: Array<keyof SocialCanvasElement> = ["x", "y", "width", "height", "rotation", "fontSize", "fontFamily", "fontWeight", "fontStyle", "fill", "textAlign", "lineHeight", "charSpacing", "textStyles", "stroke"];
export function updateLayer(scene: SocialCanvasScene, id: string, patch: Partial<SocialCanvasElement>): SocialCanvasScene {
  const edited = EDIT_KEYS.some((key) => key in patch);
  return { ...scene, elements: scene.elements.map((element) => (element.id === id ? { ...element, ...patch, ...(edited && element.role && element.role !== "custom" ? { edited: true } : {}) } : element)) };
}

export function removeLayerById(scene: SocialCanvasScene, id: string): SocialCanvasScene {
  return { ...scene, elements: scene.elements.filter((element) => element.id !== id) };
}

/** Mueve una capa un puesto hacia delante (+1) o hacia atrás (-1) en el orden. */
export function reorderLayer(scene: SocialCanvasScene, id: string, delta: number): SocialCanvasScene {
  const elements = [...scene.elements];
  const from = elements.findIndex((element) => element.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= elements.length) return scene;
  [elements[from], elements[to]] = [elements[to]!, elements[from]!];
  return { ...scene, elements };
}

/** Coloca una capa en primer plano absoluto (por encima del titular y adornos). */
export function bringLayerToFront(scene: SocialCanvasScene, id: string): SocialCanvasScene {
  const target = scene.elements.find((element) => element.id === id);
  if (!target) return scene;
  return { ...scene, elements: [...scene.elements.filter((element) => element.id !== id), target] };
}

/** Coloca una capa justo detrás del primer bloque de texto (y encima del fondo/texturas). */
export function sendLayerBehindText(scene: SocialCanvasScene, id: string): SocialCanvasScene {
  const target = scene.elements.find((element) => element.id === id);
  if (!target) return scene;
  const without = scene.elements.filter((element) => element.id !== id);
  const firstText = without.findIndex((element) => element.type === "text");
  const floor = without.reduce((acc, el, idx) => (el.role?.startsWith("background") || (el.type === "rect" && el.width >= scene.width) ? idx + 1 : acc), 0);
  const insertAt = firstText >= 0 ? Math.max(floor, firstText) : without.length;
  without.splice(insertAt, 0, target);
  return { ...scene, elements: without };
}

/** Reordena una capa arrastrándola a la posición de otra capa destino. */
export function moveLayerBefore(scene: SocialCanvasScene, draggedId: string, targetId: string): SocialCanvasScene {
  if (draggedId === targetId) return scene;
  const elements = [...scene.elements];
  const from = elements.findIndex((element) => element.id === draggedId);
  const to = elements.findIndex((element) => element.id === targetId);
  if (from < 0 || to < 0) return scene;
  const [item] = elements.splice(from, 1);
  elements.splice(to, 0, item!);
  return { ...scene, elements };
}

/** Cambia el fondo y las placas a sangre que compartían el color anterior. */
export function setSceneBackground(scene: SocialCanvasScene, color: string): SocialCanvasScene {
  return {
    ...scene,
    background: color,
    elements: scene.elements.map((element) =>
      element.type === "rect" && element.width === 1080 && element.height === 1350
        ? { ...element, fill: color }
        : element,
    ),
  };
}

/** Copia una escena con identificadores nuevos para duplicar una lámina. */
export function cloneSceneWithNewIds(scene: SocialCanvasScene): SocialCanvasScene {
  return { ...scene, elements: scene.elements.map((element) => ({ ...element, id: crypto.randomUUID() })) };
}

export function sceneHasTextRole(scene: SocialCanvasScene, role: string): boolean {
  return scene.elements.some((element) => element.role === role);
}
