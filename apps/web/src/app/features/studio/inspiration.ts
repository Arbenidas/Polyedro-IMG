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

/** Showrooms adicionales de producto (vendedor real y estilos aplicados a producto). */
const EXTRA_PRODUCT_INSPIRATIONS: InspirationPick[] = [
  {
    id: "zu-camisas",
    title: "Camisas urbanas · Zona Urbanas 03",
    style: "Streetwear catálogo",
    type: "product",
    source: "Primer vendedor real",
    detail: "Foto real de tienda streetwear con titular condensado en morado/negro, variantes abajo y precio claro.",
    image: "/showrooms/showroom-zona-urbanas/img/ia-zu-camisas-1.jpg",
    slides: [1, 2, 3, 4, 5, 6].map(n => `/showrooms/showroom-zona-urbanas/img/ia-zu-camisas-${n}.jpg`),
    palette: ["#15131A", "#7C5CFF", "#FFFFFF", "#EAE6F8"],
    photoHint: "Sube fotos reales de tus prendas o clientes usándolas: la ropa se mantiene idéntica.",
    example: "Nueva colección de camisetas oversize de algodón pesado",
    imageStyle: "Streetwear retail product carousel: full-bleed real in-store or model photograph keeping the exact garment, graphic print, cut and fabric faithful. Bold condensed uppercase headline inside a vibrant purple (#7C5CFF) or high-contrast dark banner, crisp white price tag, clean bottom thumbnail strip showing color/design variants, and a subtle round store logo badge in the top corner. Authentic urban look, no generic glossy AI lighting.",
  },
  {
    id: "zu-tenis",
    title: "Tenis de la semana · Zona Urbanas 03",
    style: "Streetwear sneakers",
    type: "product",
    source: "Primer vendedor real",
    detail: "Foto real de tenis puestos en la calle con tarjeta inferior morada, miniaturas de modelos y precio.",
    image: "/showrooms/showroom-zona-urbanas/img/ia-zu-tenis-1.jpg",
    slides: [1, 2, 3, 4, 5, 6].map(n => `/showrooms/showroom-zona-urbanas/img/ia-zu-tenis-${n}.jpg`),
    palette: ["#15131A", "#7C5CFF", "#FFFFFF", "#D8D2F0"],
    photoHint: "Sube tus fotos reales de tenis o calzado: conserva suela, costuras y logos exactos.",
    example: "Lanzamiento de tenis retro de la semana con tallas disponibles",
    imageStyle: "Urban sneaker drop carousel: real street photograph of the sneakers worn or on concrete steps, keeping exact silhouette, laces, sole and logos faithful. Bottom translucent or solid violet-purple (#7C5CFF) streetwear card with bold white condensed headline, clean price badge, size specs and a neat 2x2 or horizontal strip of variant thumbnails. Crisp contrast, zero AI clichés.",
  },
  {
    id: "zu-camisas-capas",
    title: "Camisas urbanas (Por capas) · Zona Urbanas 03",
    style: "Streetwear ficha por capas",
    type: "product",
    source: "Primer vendedor real",
    detail: "Versión por capas: foto limpia de cada camiseta, círculo morado de precio, bloque negro de nombre, tallas y grilla 2×2 final.",
    image: "/showrooms/showroom-zona-urbanas/img/capas-zu-camisas-1.jpg",
    slides: [1, 2, 3, 4, 5, 6].map(n => `/showrooms/showroom-zona-urbanas/img/capas-zu-camisas-${n}.jpg`),
    palette: ["#15131A", "#7C5CFF", "#FFFFFF", "#E8E6F2"],
    photoHint: "Sube fotos limpias de cada prenda (plana o en modelo) para armar la serie de fichas.",
    example: "Catálogo de camisetas oversize con precio en círculo y fila de tallas S M L XL",
    imageStyle: "Clean layered streetwear catalog style: flat-lay or worn real garment photo filling the frame, round lavender-purple price circle (#7C5CFF) in top-right, crisp black title bar with bold white uppercase name, clean white subtitle strip, S M L XL size boxes, and a purple footer ticker bar. Final slide features a 2x2 comparison grid with WhatsApp CTA.",
  },
  {
    id: "zu-tenis-capas",
    title: "Tenis de la semana (Por capas) · Zona Urbanas 03",
    style: "Streetwear tenis por capas",
    type: "product",
    source: "Primer vendedor real",
    detail: "Versión por capas: foto nítida de cada par, círculo morado de precio, barra negra de modelo y grilla 2×2 «Elige tu par».",
    image: "/showrooms/showroom-zona-urbanas/img/capas-zu-tenis-1.jpg",
    slides: [1, 2, 3, 4, 5, 6].map(n => `/showrooms/showroom-zona-urbanas/img/capas-zu-tenis-${n}.jpg`),
    palette: ["#15131A", "#7C5CFF", "#FFFFFF", "#D8D2F0"],
    photoHint: "Sube fotos laterales limpias de cada par de tenis.",
    example: "Catálogo semanal de tenis con precio circular y cierre comparativo de 4 pares",
    imageStyle: "Clean layered sneaker catalog: sharp side-profile studio or store photo of each sneaker filling the canvas, round purple price circle (#7C5CFF) at top right, bold white uppercase model title on a crisp black bar, short white description strip, purple ticker bar at bottom, and a dark 2x2 closing grid to choose a pair.",
  },
  {
    id: "pe-barro",
    title: "Barro Taller · Tazas hechas a mano",
    style: "Editorial Paper producto",
    type: "product",
    source: "Productos con estilos",
    detail: "Cerámica artesanal en papel crema editorial con acento naranja, stickers amarillos y precio gigante.",
    image: "/showrooms/showroom-productos-estilo/img/ia-barro-1.jpg",
    slides: [1, 2, 3, 4, 5].map(n => `/showrooms/showroom-productos-estilo/img/ia-barro-${n}.jpg`),
    palette: ["#F5F2EB", "#161514", "#E85527", "#F7DF64", "#FFFFFF"],
    photoHint: "Sube fotos reales de tu producto artesanal: sale recortado o en su mesa con luz natural.",
    example: "Tazas de cerámica torneadas a mano en pequeños lotes",
    imageStyle: "Editorial Paper product storytelling carousel: warm textured cream paper background (#F5F2EB) with subtle print grain, bold condensed charcoal headline (#161514) with vermilion orange highlight bars (#E85527), tilted yellow sticker labels (#F7DF64), crisp thin-bordered white note cards, and real natural-light product photography cutouts with soft realistic shadows. Price bold on the closing slide with clear CTA button.",
  },
  {
    id: "pe-lua",
    title: "Lúa · Tu rutina de noche",
    style: "Quiet Light producto",
    type: "product",
    source: "Productos con estilos",
    detail: "Cosmética con luz cálida de ventana, 60% de aire superior limpio y serif editorial elegante en blanco.",
    image: "/showrooms/showroom-productos-estilo/img/ia-lua-1.jpg",
    slides: [1, 2, 3, 4, 5].map(n => `/showrooms/showroom-productos-estilo/img/ia-lua-${n}.jpg`),
    palette: ["#2B2420", "#F4EEE6", "#E8B04A", "#C9B8A3", "#FFFFFF"],
    photoHint: "Sube fotos cálidas de tu frasco o rutina: el titular va arriba en el espacio limpio.",
    example: "Sérum nocturno de niacinamida y ácido hialurónico",
    imageStyle: "Quiet Light editorial skincare carousel: cinematic warm natural window-light photography with golden-hour shadows, the product or model occupying the lower half and 55-60% calm clean negative space at the top. Monumental white editorial serif headline centered in the clean upper zone with a warm amber underline/accent (#E8B04A), subtle step numbers (01, 02, 03), and a minimalist pill CTA button on the closing slide.",
  },
  {
    id: "pe-onda",
    title: "Onda · Tus horas de foco, sin ruido",
    style: "Sticker Desk producto",
    type: "product",
    source: "Productos con estilos",
    detail: "Producto tech sobre escritorio de madera con contorno blanco tipo sticker y lettering cálido.",
    image: "/showrooms/showroom-productos-estilo/img/ia-onda-1.jpg",
    slides: [1, 2, 3, 4, 5].map(n => `/showrooms/showroom-productos-estilo/img/ia-onda-${n}.jpg`),
    palette: ["#7A5434", "#FFF3A6", "#FFFFFF", "#1E1E1E", "#9CB59A"],
    photoHint: "Sube fotos reales de tu gadget o accesorio: destaca con borde blanco troquelado.",
    example: "Audífonos con cancelación activa de ruido y 30 horas de batería",
    imageStyle: "Sticker Desk tech product carousel: warm sunlit wooden desk top-down photography with soft afternoon shadows, the real tech product highlighted with a crisp thick white die-cut sticker outline, friendly rounded hand-lettered display headline in pastel yellow (#FFF3A6) and white with playful white motion lines and underlines. Clean price and CTA on the closing slide.",
  },
];

/** Todo lo que se puede usar como inspiración (sin las piezas propias, que se cargan aparte). */
export const ALL_INSPIRATIONS: InspirationPick[] = [
  ...INSPIRATIONS.map(pickFromSample),
  ...EXTRA_PRODUCT_INSPIRATIONS,
  ...SHOWROOM_INSPIRATIONS.map(pickFromShowroom),
];
