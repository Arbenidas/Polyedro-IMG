import type { ContentType } from "./studio-profile";
import { SHOWROOM_INSPIRATIONS, type ShowroomInspiration } from "./inspiration-showrooms";
import { STYLE_TRAITS } from "./style-details";
import type { StudioStyleId } from "./studio.service";

/**
 * Láminas de «Arte IA completo» que sirven de inspiración: se copia su estética
 * (técnica, color, tipografía y composición) con el texto y las fotos de la persona.
 */
export type Inspiration = {
  id: string;
  title: string;
  /** Técnica visual en dos o tres palabras. */
  style: string;
  /** Qué tiene de especial, para decidir rápido. */
  detail: string;
  image: string;
  type: ContentType;
  /** Pista para escribir la idea propia con esta estética. */
  example: string;
  /** Si tiene sentido pedir una foto propia (persona o producto). */
  photoHint?: string;
  /** Biblia visual que recibe el generador de imágenes. */
  imageStyle: string;
  palette: string[];
};

const D = "/inspiracion/";

export const INSPIRATIONS: Inspiration[] = [
  {
    id: "redes-cm", title: "Un día como community manager", style: "Redes tipo Canva", type: "personal",
    detail: "Foto oscura de fondo, persona recortada con borde blanco, garabatos a tiza y letra redonda rosa.",
    image: D + "redes-cm.webp", example: "Un día conmigo como fotógrafa de bodas", photoHint: "Sube tu retrato: saldrá recortado con borde blanco.",
    palette: ["#1c1a18", "#2b2824", "#ffb3d6", "#ffffff", "#f6c21c"],
    imageStyle: "Trendy Canva-style Instagram post. Full-bleed dark moody real photograph of a place related to the topic as background, slightly darkened. A real smiling person cut out with a thick clean white die-cut sticker border in the lower half. Hand-drawn white chalk doodles around them: sparkles, a spiral, a dashed curved arrow, small hearts. Typography: rounded bold display font in soft pastel pink for the key word, clean white rounded sans for the rest, plus small white rounded chat-bubble labels with dark text.",
  },
  {
    id: "riso-feria", title: "Feria del libro", style: "Risografía", type: "personal",
    detail: "Dos tintas (rosa fluor y azul) que se pisan, grano y trama de puntos. Muy de cartel de evento.",
    image: D + "riso-feria.webp", example: "Cartel para mi taller de cerámica del sábado 21", photoHint: "Una foto tuya o de tu producto se imprimirá en las dos tintas.",
    palette: ["#f3eee2", "#ff48b0", "#2257d4", "#15130f"],
    imageStyle: "Authentic two-color risograph print poster on cream recycled paper: fluorescent pink and riso blue inks only, overprinting where they overlap into purple, visible grain, coarse halftone dots and slight misregistration between the two ink layers. Bold condensed serif display type (Bodoni-like) in pink, small monospaced details in blue. Swiss-ish editorial grid with generous margins. The main image printed in halftone blue with a pink offset layer.",
  },
  {
    id: "lino-retro", title: "Tecnología que ya no usamos", style: "Grabado de linóleo", type: "technical",
    detail: "Una sola tinta azul con vetas de gubia; objetos dibujados como sellos alrededor del titular.",
    image: D + "lino-retro.webp", example: "Herramientas de diseño que usaba en 2010",
    palette: ["#f3eee2", "#1f3fd1"],
    imageStyle: "Hand-carved linocut print in a single cobalt blue ink on off-white paper: bold carved shapes, visible gouge marks and streaks, uneven ink coverage with small specks, white paper showing through. Several objects related to the topic drawn as linocut illustrations scattered like stamps around the headline. Heavy rounded geometric display type in the same blue, as if carved.",
  },
  {
    id: "bitmap-code", title: "Mujeres que programan", style: "Bitmap", type: "technical",
    detail: "Retrato hecho de puntitos tramados en una tinta y una palabra gigante encima.",
    image: D + "bitmap-code.webp", example: "Charla: diseño accesible para principiantes", photoHint: "Sube un retrato: se convertirá en puntitos azules.",
    palette: ["#f3eee2", "#1f4fd8", "#15130f"],
    imageStyle: "Photoshop bitmap / diffusion-dither print aesthetic: a portrait photograph rendered entirely in tiny scattered blue dither dots on cream paper, one ink only, like an old photocopied magazine. Huge bold extended sans-serif word overlapping the portrait in solid blue, with a small solid star shape. Minimal black small caps footer.",
  },
  {
    id: "swiss-ia", title: "Tareas que la IA ya hace", style: "Retícula suiza", type: "technical",
    detail: "Número gigante en rojo, filas numeradas con filetes finos y fotos pequeñas en blanco y negro.",
    image: D + "swiss-ia.webp", example: "3 errores al pedir presupuesto a un cliente",
    palette: ["#f5f2eb", "#e63b1f", "#15130f"],
    imageStyle: "Swiss International Typographic Style poster: strict modular grid, flush-left grotesk type, huge red numeral, numbered rows separated by thin black rules with small black-and-white object photos, red and black on off-white, lots of negative space.",
  },
  {
    id: "desk-semana", title: "Planifica tu semana", style: "Collage de escritorio", type: "personal",
    detail: "Tapete de corte verde, tiras de papel rasgado, notas adhesivas a mano y sombras reales.",
    image: D + "desk-semana.webp", example: "Mi rutina para escribir todos los días",
    palette: ["#3f6a3c", "#f2df3a", "#f5f2eb", "#15130f"],
    imageStyle: "Top-down physical desk collage on a green self-healing cutting mat: torn white paper strips with typed text, yellow sticky notes with handwriting, masking tape, a pencil and paper clips, real soft shadows.",
  },
  {
    id: "clay-seguridad", title: "Tu contraseña es tu llave", style: "Arcilla 3D", type: "technical",
    detail: "Objetos de arcilla mate, fondo crema y titular serif con una palabra en naranja.",
    image: D + "clay-seguridad.webp", example: "Cómo ahorrar el 10 % de tu sueldo sin notarlo",
    palette: ["#faf4ea", "#e05a2b", "#2b2824", "#f6c21c"],
    imageStyle: "Soft matte clay 3D render of one or two chunky objects that symbolise the topic, warm cream background, gentle studio light, editorial serif headline with one key word in orange, small yellow highlight bar under the subtitle.",
  },
  {
    id: "sticker-cafe", title: "Lanzamiento de café", style: "Mesa con stickers", type: "product",
    detail: "Foto cenital del producto sobre madera con stickers troquelados y lettering a mano.",
    image: D + "sticker-cafe.webp", example: "¡Nuevo! Velas de soja con aroma a higo", photoHint: "Sube la foto de tu producto: será el protagonista.",
    palette: ["#7a5434", "#fff3a6", "#ffffff", "#e3392a"],
    imageStyle: "Overhead photograph of a wooden table with the product, playful die-cut stickers with white borders and bold hand-lettering on top, a red starburst sticker, warm natural light with soft leaf shadows.",
  },
  {
    id: "editorial-pan", title: "Receta en 5 pasos", style: "Revista en papel", type: "product",
    detail: "Página de revista crema: serif elegante, cursiva naranja y pasos numerados junto a la foto.",
    image: D + "editorial-pan.webp", example: "Cómo cuidar una planta monstera en 5 pasos", photoHint: "Una foto tuya del plato o del producto ocupará el recorte.",
    palette: ["#f5f2eb", "#e85527", "#15130f"],
    imageStyle: "Printed magazine page on warm cream paper, elegant serif headline with an orange italic accent on a highlight bar, numbered steps in a clean column with orange number boxes, a cut-out photograph of the subject.",
  },
  {
    id: "anti-hecho-a-mano", title: "Hecho a mano", style: "Antiperfección", type: "product",
    detail: "Papel rasgado en rojo, azul y amarillo, letras de nota de rescate y garabatos de rotulador.",
    image: D + "anti-hecho-a-mano.webp", example: "Mi marca de ropa reciclada: nada es igual", photoHint: "Tu foto saldrá en blanco y negro fotocopiada, como en un collage.",
    palette: ["#e63b4b", "#2563eb", "#f6c21c", "#15130f", "#f3eee2"],
    imageStyle: "Anti-perfection maximalist collage: torn paper layers in red, blue and yellow, multiply overlaps, black marker scribbles, ransom-note letters cut from magazines, black-and-white photocopied photo, deliberately imperfect but well balanced.",
  },
];

/** Inspiración elegida: una de las muestras, un carrusel de los showrooms o una pieza Arte IA propia. */
export type InspirationPick = {
  id: string; title: string; style: string; detail: string; image: string; imageStyle: string;
  palette?: string[]; photoHint?: string; example?: string; mine?: boolean; assetPath?: string;
  type?: ContentType;
  /** Láminas completas del carrusel (la primera es la portada que sirve de referencia). */
  slides?: string[];
  /** De dónde sale: «Láminas Arte IA», el nombre del showroom o «Tuyas». */
  source?: string;
};

export const pickFromSample = (s: Inspiration): InspirationPick => ({ id: s.id, title: s.title, style: s.style, detail: s.detail, image: s.image, imageStyle: s.imageStyle, palette: s.palette, photoHint: s.photoHint, example: s.example, type: s.type, source: "Láminas Arte IA" });

/** Biblia de un estilo del Studio a partir de sus rasgos, para los carruseles del showroom de estilos. */
const traitsBible = (styleId: string, label: string) => {
  const t = STYLE_TRAITS[styleId as StudioStyleId];
  return t ? `Studio style «${label}». Typography: ${t.type} Imagery: ${t.visual} Signature details: ${t.accent} Color: ${t.color} Layout: ${t.layout} Copy the look of the attached reference exactly.`
    : `Copy the exact look of the attached reference image («${label}»).`;
};

const pickFromShowroom = (s: ShowroomInspiration): InspirationPick => ({
  id: s.id, title: s.title, style: s.style, detail: s.detail, image: s.image, slides: s.slides, type: s.type, source: s.source,
  imageStyle: s.imageStyle ?? traitsBible(s.styleId ?? "", s.style), palette: s.palette?.length ? s.palette : undefined, photoHint: s.photoHint,
});

/** Todo lo que se puede usar como inspiración (sin las piezas propias, que se cargan aparte). */
export const ALL_INSPIRATIONS: InspirationPick[] = [...INSPIRATIONS.map(pickFromSample), ...SHOWROOM_INSPIRATIONS.map(pickFromShowroom)];
