import type { BuiltInStyleId } from "./studio.service";

/** Lo que define cada estilo, para el diálogo de detalle. */
export type StyleTraits = {
  type: string;     // tipografía
  visual: string;   // imagen o foto
  accent: string;   // detalle gráfico propio del estilo
  color: string;    // paleta
  layout: string;   // composición
  close: string;    // precio, «Desliza» y usuario
  best: string;     // para qué funciona mejor
};

export type SpotKind = "type" | "visual" | "accent" | "price" | "close";
/** Punto sobre la portada: qué elemento es y dónde está (en % del ancho y alto de la imagen). */
export type Spot = [kind: SpotKind, x: number, y: number];

export const SPOT_LABEL: Record<SpotKind, string> = {
  type: "Tipografía",
  visual: "Imagen",
  accent: "Detalle del estilo",
  price: "Precio",
  close: "Cierre",
};

export const STYLE_TRAITS: Record<BuiltInStyleId, StyleTraits> & Record<string, StyleTraits | undefined> = {
  "desk-collage": {
    type: "Palabras en tiras de papel recortado, cada una con su color, ligeramente torcidas.",
    visual: "Objetos reales vistos desde arriba sobre un tapete de corte verde.",
    accent: "Retícula del tapete, estrellas y clips: se nota que está armado a mano.",
    color: "Verde tapete con amarillo, marrón y crema.",
    layout: "Vista cenital: el titular en tiras en el centro y los objetos alrededor.",
    close: "Precio y «Desliza» en etiquetas de papel pegadas.",
    best: "Procesos, listas y kits de trabajo.",
  },
  "zine-process": {
    type: "Serif gruesa blanca sobre papel rasgado azul, con mucho carácter.",
    visual: "Foto cálida y cercana: personas u objetos en su entorno real.",
    accent: "Doodles, chispas y notas adhesivas escritas a mano.",
    color: "Azul cobalto, crema y amarillo sobre tonos cálidos de foto.",
    layout: "Titular arriba y la foto llena el resto de la lámina.",
    close: "«Desliza» y usuario en recortes de papel en las esquinas.",
    best: "Historias personales y detrás de cámaras.",
  },
  "retro-postit": {
    type: "Sans redonda en blanco dentro de la pantalla, con palabra clave en verde.",
    visual: "Un monitor retro o un objeto vintage como protagonista.",
    accent: "Post-its de colores pegados con notas a mano.",
    color: "Beige de época, gris oscuro y verde neón.",
    layout: "El objeto ocupa el centro y el mensaje vive dentro de él.",
    close: "«Desliza» escrito en un post-it.",
    best: "Aprendizajes, tecnología y nostalgia.",
  },
  "mixed-media": {
    type: "Sans negra muy pesada en cajas blancas, como recortes de periódico.",
    visual: "Foto en blanco y negro con trama de puntos (halftone).",
    accent: "Explosión amarilla y trazos de marcador.",
    color: "Rojo, amarillo y azul planos con el B&N de la foto.",
    layout: "Titular grande arriba y la figura recortada abajo, rompiendo el fondo.",
    close: "«Desliza» en un recorte blanco abajo a la derecha.",
    best: "Mensajes con energía, errores y opiniones fuertes.",
  },
  "swiss-grid": {
    type: "Grotesca negra enorme, alineada a la izquierda, con una palabra en rojo.",
    visual: "Foto recortada en B&N que cruza la retícula.",
    accent: "Retícula visible, cifras y textos diminutos de pie de página.",
    color: "Papel crema, negro y un solo rojo de acento.",
    layout: "Retícula estricta: cada bloque cae en su columna.",
    close: "Precio grande y «Desliza» en bloque negro.",
    best: "Mensajes claros, datos y productos de diseño.",
  },
  maximalism: {
    type: "Letras de recortes de revista, mezcladas y torcidas.",
    visual: "Retrato o producto recortado sobre capas de papel.",
    accent: "Papel rasgado, rayones de marcador y cruces.",
    color: "Rojo, azul, amarillo y verde lima en capas con multiplicar.",
    layout: "Todo se superpone: capas sobre capas, sin huecos.",
    close: "Precio y «Desliza» como recortes más.",
    best: "Lanzamientos llamativos y marcas con mucha personalidad.",
  },
  "fluid-editorial": {
    type: "Sans fina y limpia, con mucho espacio alrededor.",
    visual: "Foto encerrada en formas orgánicas, como manchas líquidas.",
    accent: "Máscaras fluidas que recortan la foto.",
    color: "Blanco roto con un tono tierra o verde.",
    layout: "Minimalista: la forma fluida guía la mirada.",
    close: "Precio en una forma redonda y «Desliza» discreto.",
    best: "Belleza, cosmética y marcas calmadas.",
  },
  "naive-imperfect": {
    type: "Letras dibujadas a mano, gruesas e irregulares.",
    visual: "El producto o la idea rodeados de dibujos ingenuos.",
    accent: "Garabatos con crayón y textura de impresión riso.",
    color: "Papel crema con azul, rojo, amarillo y verde planos.",
    layout: "Libre y juguetón: los dibujos llenan los huecos.",
    close: "Precio dentro de un sol o una mancha dibujada.",
    best: "Marcas cercanas, infantiles o creativas.",
  },
  "desk-photo": {
    type: "Sans blanca y grande sobre la propia foto, sin cajas.",
    visual: "Foto real del espacio de trabajo o del producto en uso.",
    accent: "Luz natural y objetos del día a día, sin montaje.",
    color: "Grises y negros de la foto con un acento suave.",
    layout: "La foto manda; el texto va en la zona más tranquila.",
    close: "«Desliza» en una pastilla pequeña.",
    best: "Setups, rutinas y producto en contexto.",
  },
  "web-card": {
    type: "Serif elegante y grande, como cabecera de revista web.",
    visual: "Captura de una web o app dentro de una pantalla.",
    accent: "Barra de búsqueda y etiquetas tipo «Save for later».",
    color: "Rosa muy pálido, negro y un azul de interfaz.",
    layout: "Titular, buscador y captura apilados en el centro.",
    close: "Precio y «Desliza» como botones de interfaz.",
    best: "Productos digitales, apps y tiendas online.",
  },
  "paper-folder": {
    type: "Serif negra muy contrastada, con subtítulo en cursiva roja.",
    visual: "Objeto real sobre una carpeta de papel kraft.",
    accent: "Clips, estrellas dibujadas y hojas que asoman.",
    color: "Kraft, crema, negro y un rojo vino.",
    layout: "La carpeta ocupa la lámina y el texto va escrito sobre ella.",
    close: "«Desliza» en un óvalo dibujado a mano.",
    best: "Guías, recomendaciones y lecturas.",
  },
  "composition-guide": {
    type: "Sans negra condensada y directa.",
    visual: "Flat-lay luminoso con el producto bien iluminado.",
    accent: "Guías punteadas que muestran la composición.",
    color: "Blanco y gris claro con negro y un acento.",
    layout: "Ordenado y didáctico, como una ficha de fotografía.",
    close: "Precio en bloque de color y «Desliza» en pastilla.",
    best: "Tutoriales visuales y producto explicado.",
  },
  "sticker-desk": {
    type: "Lettering amarillo y blanco con borde, como sticker.",
    visual: "Foto cenital de un escritorio de madera.",
    accent: "Objetos convertidos en stickers con borde blanco.",
    color: "Madera cálida con amarillo y verde menta.",
    layout: "Los stickers flotan sobre la foto del escritorio.",
    close: "Precio y «Desliza» en stickers.",
    best: "Productos para el día a día y contenido divertido.",
  },
  "editorial-paper": {
    type: "Sans negra pesada en mayúsculas, con una palabra sobre bloque naranja.",
    visual: "Objeto o revista fotografiados sobre papel.",
    accent: "Etiqueta amarilla tipo «issue 01».",
    color: "Papel crema, negro y naranja.",
    layout: "Portada de revista: titular arriba y el objeto debajo.",
    close: "Precio en etiqueta amarilla y «Desliza» en verde.",
    best: "Lanzamientos y contenido con tono de revista.",
  },
  "photo-editorial": {
    type: "Serif clásica blanca, fina y muy grande.",
    visual: "Foto de cine con luz cálida y mucho aire arriba.",
    accent: "Luz de ventana y sombras suaves.",
    color: "Beige, arena y blanco.",
    layout: "Texto en el espacio vacío de arriba y el sujeto abajo.",
    close: "Precio en pastilla dorada y «Desliza» con borde fino.",
    best: "Marca personal tranquila y productos premium.",
  },
  "swiss-editorial": {
    type: "Grotesca negra enorme y apretada.",
    visual: "Producto limpio sobre fondo blanco.",
    accent: "Casillas de verificación y barra naranja.",
    color: "Blanco, negro y naranja intenso.",
    layout: "Lista suiza: titular, líneas y casillas.",
    close: "Precio resaltado en verde lima y «Desliza» en negro.",
    best: "Listas, pasos y comparativas.",
  },
  "data-editorial": {
    type: "Una cifra monumental en negro como protagonista.",
    visual: "Producto pequeño y limpio, o solo el dato.",
    accent: "Barra de progreso con el dato.",
    color: "Papel claro, negro y un naranja de datos.",
    layout: "Cifra enorme arriba, barra y frase de cierre abajo.",
    close: "Precio enorme y «Desliza» en recuadro.",
    best: "Datos, resultados y cifras que impactan.",
  },
  "anatomy-grid": {
    type: "Sans negra y limpia, con palabras resaltadas en colores pastel.",
    visual: "El producto o la idea en el centro, como objeto de estudio.",
    accent: "Etiquetas numeradas con líneas que señalan cada parte.",
    color: "Papel cuadriculado con amarillo, rosa, verde y lila pastel.",
    layout: "Diagrama: el centro y las etiquetas alrededor.",
    close: "Precio en bloque y «Desliza» en pastilla.",
    best: "Explicar partes, ingredientes o beneficios.",
  },
  "clay-editorial": {
    type: "Sans negra pesada con una palabra en naranja.",
    visual: "Escultura de arcilla mate, suave y táctil.",
    accent: "Bloques de plastilina como pedestal.",
    color: "Crema, naranja, amarillo y arcilla.",
    layout: "El objeto 3D al centro sobre sus bloques.",
    close: "Precio en burbuja y «Desliza» en pastilla negra.",
    best: "Conceptos amables y productos con personalidad.",
  },
};

/** Puntos de cada imagen, por ruta: product/<id>, personal/<id>, technical/<id> o ref/<id>. */
export const STYLE_SPOTS: Record<string, Spot[]> = {
  "product/desk-collage": [["type", 52, 72], ["visual", 45, 30], ["price", 38, 88], ["accent", 84, 30], ["close", 72, 89]],
  "product/zine-process": [["type", 30, 34], ["visual", 60, 60], ["price", 32, 66], ["accent", 70, 15], ["close", 30, 83]],
  "product/retro-postit": [["type", 40, 26], ["visual", 50, 50], ["price", 82, 40], ["accent", 50, 84], ["close", 12, 60]],
  "product/mixed-media": [["type", 40, 22], ["visual", 45, 62], ["price", 85, 28], ["accent", 15, 55], ["close", 88, 90]],
  "product/swiss-grid": [["type", 40, 25], ["visual", 45, 65], ["price", 35, 91], ["accent", 85, 50], ["close", 80, 91]],
  "product/maximalism": [["type", 45, 20], ["visual", 50, 60], ["price", 30, 86], ["accent", 15, 40], ["close", 75, 87]],
  "product/fluid-editorial": [["type", 30, 23], ["visual", 40, 65], ["price", 70, 82], ["accent", 85, 42], ["close", 75, 93]],
  "product/naive-imperfect": [["type", 55, 22], ["visual", 40, 65], ["price", 68, 48], ["accent", 22, 78], ["close", 82, 90]],
  "product/desk-photo": [["type", 25, 22], ["visual", 55, 60], ["price", 25, 37], ["accent", 85, 20], ["close", 75, 88]],
  "product/web-card": [["type", 50, 20], ["visual", 48, 62], ["price", 72, 60], ["accent", 55, 36], ["close", 78, 81]],
  "product/paper-folder": [["type", 60, 32], ["visual", 45, 62], ["price", 75, 46], ["accent", 68, 60], ["close", 32, 80]],
  "product/composition-guide": [["type", 50, 20], ["visual", 40, 48], ["price", 70, 87], ["accent", 47, 72], ["close", 25, 89]],
  "product/sticker-desk": [["type", 30, 25], ["visual", 45, 72], ["price", 70, 27], ["accent", 12, 47], ["close", 65, 92]],
  "product/editorial-paper": [["type", 45, 20], ["visual", 48, 68], ["price", 73, 30], ["accent", 22, 26], ["close", 75, 94]],
  "product/photo-editorial": [["type", 50, 16], ["visual", 50, 72], ["price", 50, 32], ["accent", 85, 45], ["close", 50, 93]],
  "product/swiss-editorial": [["type", 45, 35], ["visual", 55, 66], ["price", 50, 86], ["accent", 18, 86], ["close", 80, 86]],
  "product/data-editorial": [["type", 50, 17], ["visual", 40, 45], ["price", 30, 88], ["accent", 50, 73], ["close", 73, 88]],
  "product/anatomy-grid": [["type", 50, 20], ["visual", 48, 66], ["price", 85, 56], ["accent", 30, 63], ["close", 82, 86]],
  "product/clay-editorial": [["type", 50, 22], ["visual", 45, 55], ["price", 82, 38], ["accent", 25, 85], ["close", 80, 90]],

  "personal/desk-collage": [["type", 60, 40], ["visual", 60, 82], ["accent", 25, 82], ["close", 75, 85]],
  "personal/zine-process": [["type", 50, 25], ["visual", 40, 72], ["accent", 75, 58], ["close", 70, 89]],
  "personal/retro-postit": [["type", 50, 40], ["visual", 30, 75], ["accent", 90, 38], ["close", 85, 82]],
  "personal/mixed-media": [["type", 50, 35], ["visual", 40, 77], ["accent", 25, 60], ["close", 88, 86]],
  "personal/swiss-grid": [["type", 45, 40], ["visual", 65, 75], ["accent", 85, 26], ["close", 87, 88]],
  "personal/maximalism": [["type", 50, 22], ["visual", 35, 55], ["accent", 75, 45], ["close", 78, 85]],

  "ref/desk-collage": [["type", 50, 50], ["visual", 15, 85], ["accent", 70, 70]],
  "ref/zine-process": [["type", 50, 13], ["visual", 40, 52], ["accent", 70, 35]],
  "ref/retro-postit": [["type", 50, 48], ["visual", 50, 75], ["accent", 85, 40]],
  "ref/mixed-media": [["type", 45, 35], ["visual", 40, 85], ["accent", 85, 70]],
  "ref/swiss-grid": [["type", 50, 23], ["visual", 55, 45], ["accent", 25, 70]],
  "ref/maximalism": [["type", 25, 15], ["visual", 50, 40], ["accent", 20, 40]],
  "ref/fluid-editorial": [["type", 28, 38], ["visual", 65, 30], ["accent", 25, 65]],
  "ref/naive-imperfect": [["type", 45, 12], ["visual", 35, 35], ["accent", 85, 20]],
  "ref/desk-photo": [["type", 25, 12], ["visual", 50, 50], ["accent", 85, 30]],
  "ref/web-card": [["type", 50, 30], ["visual", 40, 75], ["accent", 50, 49]],
  "ref/paper-folder": [["type", 50, 48], ["visual", 20, 23], ["accent", 75, 72]],
  "ref/composition-guide": [["type", 45, 10], ["visual", 25, 38], ["accent", 40, 35]],
  "ref/sticker-desk": [["type", 40, 35], ["visual", 75, 40], ["accent", 50, 72]],
  "ref/editorial-paper": [["type", 50, 22], ["visual", 35, 80], ["accent", 80, 45]],
  "ref/photo-editorial": [["type", 50, 30], ["visual", 60, 85], ["accent", 90, 40]],
  "ref/swiss-editorial": [["type", 35, 35], ["visual", 13, 64], ["accent", 40, 10]],
  "ref/data-editorial": [["type", 45, 40], ["visual", 50, 88], ["accent", 60, 70]],
  "ref/anatomy-grid": [["type", 50, 13], ["visual", 50, 55], ["accent", 25, 28]],
  "ref/clay-editorial": [["type", 50, 18], ["visual", 50, 55], ["accent", 50, 85]],
};

/** Si una portada aún no tiene puntos medidos: titular arriba, imagen al centro, cierre abajo. */
const DEFAULT_SPOTS: Spot[] = [["type", 50, 20], ["visual", 50, 58], ["close", 78, 90]];

/** Clave de STYLE_SPOTS a partir de la URL de la imagen que se está viendo. */
export function spotsFor(src: string): Spot[] {
  const path = new URL(src, location.origin).pathname;
  const ref = path.match(/\/styles\/ref-([a-z-]+)\.jpg$/);
  const typed = path.match(/\/styles\/(product|personal|technical)\/([a-z-]+)\.jpg$/);
  const key = ref ? `ref/${ref[1]}` : typed ? `${typed[1]}/${typed[2]}` : "";
  return STYLE_SPOTS[key] ?? DEFAULT_SPOTS;
}

/** Texto del punto: el precio y el cierre comparten la misma descripción del estilo. */
export function spotText(traits: StyleTraits, kind: SpotKind): string {
  return kind === "type" ? traits.type : kind === "visual" ? traits.visual : kind === "accent" ? traits.accent : traits.close;
}
