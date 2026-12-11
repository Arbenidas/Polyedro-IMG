/*
 * Los cuatro sistemas visuales del carrusel.
 *
 * Un estilo no es una paleta: decide el fondo y su textura, las caras y la
 * escala tipográfica, cómo es una tarjeta (borde, radio, sombra dura o
 * resplandor), cómo es un sticker, cómo se dibujan los íconos y las líneas, y
 * cómo se resalta una palabra. Las recetas leen estos datos y nunca deciden un
 * color o un tamaño por su cuenta.
 */
import type { CarouselStyleId } from "./carousel.model";
import type { IconPaint } from "./carousel-icons";

export type Face = {
  family: string;
  weight: number;
  /** Fabric: milésimas de em. */
  spacing?: number;
  upper?: boolean;
  italic?: boolean;
  lineHeight?: number;
};

export type Shadow = { color: string; blur: number; offsetX: number; offsetY: number };

export type CardLook = { fill: string; stroke?: string; strokeWidth?: number; radius: number; shadow?: Shadow };

export type CarouselStyle = {
  id: CarouselStyleId;
  label: string;
  description: string;
  canvas: {
    background: string;
    texture: "graph" | "dots" | "glow" | "none";
    textureColor: string;
    /** Marco exterior (neo-brutal): color y grosor. */
    frame?: { color: string; width: number };
    /** Resplandores del bento: color, centro y radio relativos al lienzo. */
    glows?: Array<{ color: string; cx: number; cy: number; r: number; opacity: number }>;
  };
  margin: number;
  ink: string;
  muted: string;
  /** Color de acento principal y secundario. */
  accent: string;
  accent2: string;
  fonts: {
    display: Face;
    /** Subtítulo de la portada. */
    subtitle: Face;
    heading: Face;
    body: Face;
    label: Face;
    number: Face;
  };
  scale: {
    /** Tamaños de título de portada, de mayor a menor. */
    hero: number[];
    title: number[];
    subtitle: number;
    heading: number;
    body: number;
    caption: number;
    label: number;
  };
  /** Cómo se arma un título: suelto o dentro de una caja (neo-brutal). */
  titleBox?: CardLook & { pad: number };
  /** Alineación general del texto. */
  align: "left" | "center";
  sticker: {
    kind: "tag" | "pill" | "text";
    fills: string[];
    ink: string;
    face: Face;
    radius: number;
    rotation: number[];
    stroke?: string;
    strokeWidth?: number;
    shadow?: Shadow;
  };
  /** Cómo se presentan dos columnas o una lista de bloques. */
  panels: "divider" | "cards" | "rules";
  cards: CardLook[];
  icon: IconPaint & { alt?: IconPaint };
  /** Dibujos con íconos o abstractos (puntos y líneas, suizo). */
  pictogram: "icons" | "abstract";
  line: { color: string; width: number; dash?: number[]; dots: boolean; arrow: boolean };
  highlight: { kind: "marker" | "color"; color: string };
  swipe: { kind: "text" | "pill"; label: string; face: Face; fill?: string; ink?: string; shadow?: Shadow };
  folio: boolean;
};

const INTER = "Inter";
const TIGHT = "Inter Tight";
const SERIF = "Instrument Serif";
const ANTON = "Anton";

export const CAROUSEL_STYLES: Record<CarouselStyleId, CarouselStyle> = {
  "grid-stickers": {
    id: "grid-stickers",
    label: "Cuadrícula + stickers",
    description: "Papel milimetrado, titular gigante y stickers inclinados.",
    canvas: { background: "#F6F5F1", texture: "graph", textureColor: "rgba(20,20,20,0.075)" },
    margin: 84,
    ink: "#111111",
    muted: "#2B2B2B",
    accent: "#FF2E93",
    accent2: "#B8F22C",
    fonts: {
      display: { family: INTER, weight: 900, spacing: -45, upper: true, lineHeight: 0.92 },
      subtitle: { family: SERIF, weight: 400, lineHeight: 1.08 },
      heading: { family: INTER, weight: 800, spacing: -25, lineHeight: 1.02 },
      body: { family: INTER, weight: 500, spacing: -10, lineHeight: 1.22 },
      label: { family: INTER, weight: 700, spacing: 40, upper: true, lineHeight: 1.1 },
      number: { family: INTER, weight: 900, spacing: -40, lineHeight: 1 },
    },
    scale: { hero: [176, 164, 150, 138, 126, 116], title: [104, 96, 88, 80, 72, 66], subtitle: 58, heading: 46, body: 31, caption: 30, label: 22 },
    align: "left",
    sticker: { kind: "tag", fills: ["#FF2E93", "#B8F22C", "#FFE81A"], ink: "#111111", face: { family: INTER, weight: 800, spacing: -20, lineHeight: 1.04 }, radius: 18, rotation: [-4, 3, -3] },
    panels: "divider",
    cards: [{ fill: "#FFFFFF", stroke: "#111111", strokeWidth: 3, radius: 22 }],
    icon: { stroke: "#111111", strokeWidth: 2.1 },
    pictogram: "icons",
    line: { color: "#111111", width: 5, dots: true, arrow: false },
    highlight: { kind: "marker", color: "#FFE81A" },
    swipe: { kind: "text", label: "Desliza para ver cómo funciona →", face: { family: INTER, weight: 600, spacing: -10 } },
    folio: true,
  },
  "bento-dark": {
    id: "bento-dark",
    label: "Bento oscuro",
    description: "Fondo negro con resplandor, tarjetas finas y acentos neón.",
    canvas: {
      background: "#060608", texture: "glow", textureColor: "transparent",
      glows: [
        { color: "#4F46E5", cx: 0.1, cy: 0.62, r: 0.55, opacity: 0.32 },
        { color: "#06B6D4", cx: 1.0, cy: 0.66, r: 0.5, opacity: 0.26 },
      ],
    },
    margin: 88,
    ink: "#FAFAFA",
    muted: "#A1A1AA",
    accent: "#22D3EE",
    accent2: "#A5B4FC",
    fonts: {
      display: { family: INTER, weight: 800, spacing: -40, upper: true, lineHeight: 0.98 },
      subtitle: { family: INTER, weight: 400, spacing: -10, lineHeight: 1.2 },
      heading: { family: INTER, weight: 700, spacing: -25, lineHeight: 1.06 },
      body: { family: INTER, weight: 400, spacing: -5, lineHeight: 1.32 },
      label: { family: INTER, weight: 600, spacing: 60, upper: true, lineHeight: 1.1 },
      number: { family: INTER, weight: 800, spacing: -40, lineHeight: 1 },
    },
    scale: { hero: [150, 140, 130, 120, 110, 100], title: [92, 86, 80, 74, 68, 62], subtitle: 46, heading: 44, body: 32, caption: 31, label: 22 },
    align: "left",
    sticker: { kind: "pill", fills: ["#22D3EE", "#A5B4FC"], ink: "#050507", face: { family: INTER, weight: 700, spacing: -20, lineHeight: 1.05 }, radius: 999, rotation: [0] },
    panels: "cards",
    cards: [
      { fill: "#16161C", stroke: "#3B3B7A", strokeWidth: 2, radius: 36, shadow: { color: "rgba(99,102,241,0.35)", blur: 60, offsetX: 0, offsetY: 0 } },
      { fill: "#141A1E", stroke: "#1F5F6E", strokeWidth: 2, radius: 36, shadow: { color: "rgba(34,211,238,0.30)", blur: 60, offsetX: 0, offsetY: 0 } },
    ],
    icon: { stroke: "#A5B4FC", strokeWidth: 1.6, glow: "#818CF8", alt: { stroke: "#67E8F9", strokeWidth: 1.6, glow: "#22D3EE" } },
    pictogram: "icons",
    line: { color: "#A5B4FC", width: 4, dots: false, arrow: true },
    highlight: { kind: "color", color: "#22D3EE" },
    swipe: { kind: "text", label: "Desliza para ver cómo funciona →", face: { family: INTER, weight: 400 } },
    folio: true,
  },
  "neo-brutal": {
    id: "neo-brutal",
    label: "Neo-brutal",
    description: "Bordes negros gruesos, sombras duras y bloques de color.",
    canvas: { background: "#FBF7EC", texture: "none", textureColor: "transparent", frame: { color: "#111111", width: 34 } },
    margin: 100,
    ink: "#111111",
    muted: "#111111",
    accent: "#FFE500",
    accent2: "#D8B4FE",
    fonts: {
      display: { family: ANTON, weight: 400, spacing: 0, upper: true, lineHeight: 1.02 },
      subtitle: { family: INTER, weight: 800, spacing: -25, lineHeight: 1.08 },
      heading: { family: ANTON, weight: 400, spacing: 10, upper: true, lineHeight: 1.04 },
      body: { family: INTER, weight: 600, spacing: -15, lineHeight: 1.22 },
      label: { family: INTER, weight: 800, spacing: 30, upper: true, lineHeight: 1.1 },
      number: { family: ANTON, weight: 400, spacing: 0, lineHeight: 1 },
    },
    scale: { hero: [150, 140, 130, 120, 110], title: [104, 96, 88, 80, 72], subtitle: 60, heading: 54, body: 34, caption: 33, label: 24 },
    titleBox: { fill: "#FFE500", stroke: "#111111", strokeWidth: 6, radius: 0, shadow: { color: "#111111", blur: 0, offsetX: 18, offsetY: 18 }, pad: 34 },
    align: "center",
    sticker: { kind: "tag", fills: ["#D8B4FE", "#8EE4B5", "#FFE500"], ink: "#111111", face: { family: INTER, weight: 800, spacing: -20, lineHeight: 1.04 }, radius: 0, rotation: [-3, 2], stroke: "#111111", strokeWidth: 5, shadow: { color: "#111111", blur: 0, offsetX: 10, offsetY: 10 } },
    panels: "cards",
    cards: [
      { fill: "#8EE4B5", stroke: "#111111", strokeWidth: 6, radius: 30, shadow: { color: "#111111", blur: 0, offsetX: 18, offsetY: 18 } },
      { fill: "#FFFDF6", stroke: "#111111", strokeWidth: 6, radius: 30, shadow: { color: "#FFE500", blur: 0, offsetX: 18, offsetY: 18 } },
    ],
    icon: { stroke: "#111111", strokeWidth: 2.2, fill: "#FFE500" },
    pictogram: "icons",
    line: { color: "#111111", width: 6, dots: false, arrow: true },
    highlight: { kind: "marker", color: "#D8B4FE" },
    swipe: { kind: "pill", label: "Desliza para ver cómo funciona →", face: { family: INTER, weight: 800, spacing: -15 }, fill: "#111111", ink: "#FFFFFF", shadow: { color: "#9CA3AF", blur: 0, offsetX: 10, offsetY: 10 } },
    folio: false,
  },
  "swiss-orange": {
    id: "swiss-orange",
    label: "Suizo naranja",
    description: "Blanco, tipografía masiva, filetes finos y un solo acento.",
    canvas: { background: "#FFFFFF", texture: "none", textureColor: "transparent" },
    margin: 80,
    ink: "#0A0A0A",
    muted: "#1F1F1F",
    accent: "#FF4F00",
    accent2: "#FF4F00",
    fonts: {
      display: { family: TIGHT, weight: 800, spacing: -30, upper: true, lineHeight: 0.92 },
      subtitle: { family: TIGHT, weight: 800, spacing: -20, upper: true, lineHeight: 1 },
      heading: { family: TIGHT, weight: 800, spacing: -20, upper: true, lineHeight: 1 },
      body: { family: INTER, weight: 400, spacing: -10, lineHeight: 1.26 },
      label: { family: TIGHT, weight: 800, spacing: 20, upper: true, lineHeight: 1.1 },
      number: { family: TIGHT, weight: 800, spacing: -40, lineHeight: 0.9 },
    },
    scale: { hero: [180, 168, 156, 144, 132, 120], title: [110, 100, 92, 84, 76, 68], subtitle: 72, heading: 44, body: 32, caption: 31, label: 28 },
    align: "left",
    sticker: { kind: "text", fills: ["transparent"], ink: "#FF4F00", face: { family: TIGHT, weight: 800, spacing: -20, upper: true, lineHeight: 1 }, radius: 0, rotation: [0] },
    panels: "rules",
    cards: [{ fill: "transparent", radius: 0 }],
    icon: { stroke: "#0A0A0A", strokeWidth: 2 },
    pictogram: "abstract",
    line: { color: "#0A0A0A", width: 5, dots: true, arrow: false },
    highlight: { kind: "color", color: "#FF4F00" },
    swipe: { kind: "text", label: "DESLIZA →", face: { family: TIGHT, weight: 800, spacing: 0, upper: true } },
    folio: false,
  },
};

export const CAROUSEL_STYLE_LIST = Object.values(CAROUSEL_STYLES);

/** Todas las caras que usa un estilo, para cargarlas antes de medir. */
export function styleFaces(style: CarouselStyle): Face[] {
  return [...Object.values(style.fonts), style.sticker.face, style.swipe.face];
}
