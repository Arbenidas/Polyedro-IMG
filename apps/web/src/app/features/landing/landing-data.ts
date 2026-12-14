export type StudioSection = "estudio" | "inspiracion" | "galeria" | "lienzo" | "plantillas" | "marca";
export type PrintFilterId = "risograph" | "lino" | "bitmap" | "halftone-ink" | "photocopy" | "posterize" | "none";

export interface PrintFilterOption {
  id: PrintFilterId;
  label: string;
  code: string;
  note: string;
}

export interface StackHighlightCard {
  index: string;
  handNote: string;
  title: string;
  lead: string;
  bullets: string[];
  ctaLabel: string;
  target: StudioSection;
  inspirationId?: string;
  tone: "coral" | "sky" | "amber" | "sage" | "pink";
  visualKind: "plan" | "photos" | "layers" | "library" | "r2";
}

export interface ArcInspirationCard {
  num: string;
  id: string;
  badge: string;
  title: string;
  style: string;
  image: string;
  tone: string;
  specs: string[];
}

export interface FeatureGridItem {
  id: string;
  stage: string;
  title: string;
  desc: string;
  tone: "lime" | "sky" | "sage" | "coral" | "amber" | "pink";
  icon: "search" | "photos" | "lock" | "riso" | "layers" | "templates" | "doodles" | "blank" | "brand" | "r2" | "cache" | "mobile";
  target: StudioSection;
}

export const HERO_CYCLING_WORDS = [
  "Creadores",
  "Marcas personales",
  "Equipos técnicos",
  "Tiendas y producto",
  "Estudios creativos",
  "Ti",
] as const;

export interface HeroOrbitCard {
  id: string;
  title: string;
  image: string;
  size: "lg" | "sm";
}

export const HERO_ORBIT_CARDS: HeroOrbitCard[] = [
  { id: "riso-feria", title: "Risografía", image: "/inspiracion/riso-feria.webp", size: "lg" },
  { id: "fi-cafe-de-especialidad-en-", title: "Editorial", image: "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-cover.jpg", size: "sm" },
  { id: "redes-cm", title: "Recorte + tiza", image: "/inspiracion/redes-cm.webp", size: "lg" },
  { id: "bitmap-code", title: "Bitmap", image: "/inspiracion/bitmap-code.webp", size: "sm" },
  { id: "lino-retro", title: "Linóleo", image: "/inspiracion/lino-retro.webp", size: "lg" },
  { id: "swiss-ia", title: "Retícula suiza", image: "/inspiracion/swiss-ia.webp", size: "sm" },
  { id: "sticker-cafe", title: "Producto", image: "/inspiracion/sticker-cafe.webp", size: "lg" },
  { id: "clay-seguridad", title: "Arcilla 3D", image: "/inspiracion/clay-seguridad.webp", size: "sm" },
];

export interface CanvasRatioOption {
  id: "9:16" | "4:5" | "1:1" | "16:9";
  label: string;
  tag: string;
  ratio: number;
  tone: string;
}

export const CANVAS_RATIO_OPTIONS: CanvasRatioOption[] = [
  { id: "9:16", label: "9:16", tag: "Historia · 9:16", ratio: 9 / 16, tone: "#E3392A" },
  { id: "4:5", label: "4:5", tag: "Feed · 4:5", ratio: 4 / 5, tone: "#F6C21C" },
  { id: "1:1", label: "1:1", tag: "Cuadrado · 1:1", ratio: 1, tone: "#2257D4" },
  { id: "16:9", label: "16:9", tag: "Panorámico · 16:9", ratio: 16 / 9, tone: "#1D7A48" },
];

export interface CategoryFilmstrip {
  id: string;
  label: string;
  count: string;
  thumb: string;
  target: StudioSection;
  frames: string[];
  /** Frase corta de la colección. */
  blurb: string;
  /** Papel rasgado del collage que la acompaña. */
  tone: "yellow" | "pink" | "blue" | "green" | "red";
}

export const CATEGORY_FILMSTRIPS: CategoryFilmstrip[] = [
  {
    id: "carruseles",
    tone: "yellow",
    blurb: "Series de seis láminas: portada, pasos, comparativa, dato, mito y cierre.",
    label: "Carruseles IA",
    count: "56 series",
    thumb: "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-cover.jpg",
    target: "inspiracion",
    frames: [
      "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-cover.jpg",
      "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-steps.jpg",
      "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-compare.jpg",
      "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-stat.jpg",
      "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-myth.jpg",
      "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-cta.jpg",
    ],
  },
  {
    id: "imprenta",
    tone: "pink",
    blurb: "Riso, linóleo, bitmap, trama y serigrafía con el grano de un taller real.",
    label: "Imprenta y Riso",
    count: "6 filtros",
    thumb: "/inspiracion/riso-feria.webp",
    target: "inspiracion",
    frames: [
      "/inspiracion/riso-feria.webp",
      "/inspiracion/lino-retro.webp",
      "/inspiracion/bitmap-code.webp",
      "/inspiracion/anti-hecho-a-mano.webp",
      "/inspiracion/editorial-pan.webp",
      "/inspiracion/swiss-ia.webp",
    ],
  },
  {
    id: "personal",
    tone: "blue",
    blurb: "Tu cara en la portada, fiel, con la estética que tú elijas.",
    label: "Marca personal",
    count: "Con tu foto",
    thumb: "/inspiracion/redes-cm.webp",
    target: "estudio",
    frames: [
      "/inspiracion/redes-cm.webp",
      "/inspiracion/desk-semana.webp",
      "/inspiracion/riso-feria.webp",
      "/inspiracion/bitmap-code.webp",
      "/inspiracion/editorial-pan.webp",
      "/inspiracion/clay-seguridad.webp",
    ],
  },
  {
    id: "tecnologia",
    tone: "green",
    blurb: "Datos, retículas suizas y diagramas claros para temas técnicos.",
    label: "Técnico y Datos",
    count: "Retículas",
    thumb: "/inspiracion/swiss-ia.webp",
    target: "plantillas",
    frames: [
      "/inspiracion/swiss-ia.webp",
      "/inspiracion/bitmap-code.webp",
      "/inspiracion/lino-retro.webp",
      "/inspiracion/clay-seguridad.webp",
      "/showrooms/showroom-full-ia/img/el-metodo-pomodoro-y-la-gestion-de-la-at-cover.jpg",
      "/showrooms/showroom-full-ia/img/el-metodo-pomodoro-y-la-gestion-de-la-at-stat.jpg",
    ],
  },
  {
    id: "producto",
    tone: "red",
    blurb: "Tu envase recortado y fiel, en escenas y carteles de tienda.",
    label: "Producto y Tienda",
    count: "Envase fiel",
    thumb: "/inspiracion/sticker-cafe.webp",
    target: "estudio",
    frames: [
      "/inspiracion/sticker-cafe.webp",
      "/inspiracion/editorial-pan.webp",
      "/inspiracion/anti-hecho-a-mano.webp",
      "/inspiracion/clay-seguridad.webp",
      "/inspiracion/desk-semana.webp",
      "/inspiracion/riso-feria.webp",
    ],
  },
  {
    id: "plantillas",
    tone: "yellow",
    blurb: "84 diseños por capas: cambia textos, fotos y colores a tu gusto.",
    label: "Editables por capas",
    count: "84 plantillas",
    thumb: "/inspiracion/desk-semana.webp",
    target: "plantillas",
    frames: [
      "/inspiracion/desk-semana.webp",
      "/inspiracion/anti-hecho-a-mano.webp",
      "/inspiracion/redes-cm.webp",
      "/inspiracion/swiss-ia.webp",
      "/inspiracion/sticker-cafe.webp",
      "/inspiracion/lino-retro.webp",
    ],
  },
];

export const TOOLKIT_ROLES = [
  "Directores de Arte",
  "Marcas Personales",
  "Creadores de Contenido",
  "Diseñadores Gráficos",
  "Equipos de Producto",
  "Desarrolladores Indie",
  "Estudios Editoriales",
  "Community Managers",
  "Escritores de Newsletter",
  "Tiendas y Lanzamientos",
  "Educadores",
  "Y para ti.",
] as const;

export const DISTRACTION_PILLS = [
  "«¿De dónde saco datos reales?»",
  "Otra plantilla clónica más",
  "La IA deformó las tildes",
  "Mi producto perdió su envase",
  "6 láminas que no hacen serie",
  "Pasar de doc a Canva y recortar",
  "«Solo cambia el titular en las 6»",
  "Fondos con brillos morados de IA",
  "¿Dónde quedó el logo nuevo?",
  "Exportar una por una a mano",
  "Empezar desde cero cada lunes",
] as const;

export const PRINT_FILTERS: PrintFilterOption[] = [
  { id: "risograph", label: "Risografía", code: "RISO · 2 TINTAS", note: "Dos tambores superpuestos con leve desregistro y grano" },
  { id: "lino", label: "Grabado de linóleo", code: "LINÓLEO · GUBIA", note: "Talla en una tinta con vetas horizontales y motas de papel" },
  { id: "bitmap", label: "Bitmap tramado", code: "FLOYD–STEINBERG", note: "Difusión de error punto a punto estilo fanzine impreso" },
  { id: "halftone-ink", label: "Trama a 45°", code: "SEMITONO", note: "Malla clásica de puntos inclinados sobre papel algodón" },
  { id: "posterize", label: "Serigrafía", code: "3 PLANOS", note: "Separación plana en sombra, medio tono y papel reserva" },
  { id: "photocopy", label: "Fotocopia taller", code: "TÓNER XEROX", note: "Contraste alto con arrastre real de tambor seco" },
];

export const INK_PAIRS: Array<{ label: string; colors: [string, string] }> = [
  { label: "Azul riso + Rosa flúor", colors: ["#2257D4", "#FF48B0"] },
  { label: "Bermellón + Amarillo", colors: ["#E3392A", "#F6C21C"] },
  { label: "Verde taller + Azul", colors: ["#1D7A48", "#2257D4"] },
  { label: "Tinta negra + Terracota", colors: ["#15130F", "#E85527"] },
];

export const SAMPLE_PLAN_SLIDES = [
  { num: "01", role: "Portada", headline: "Café de especialidad en casa sin equipo caro", note: "Gancho editorial + cono V60 sobre papel crema" },
  { num: "02", role: "Pasos", headline: "La proporción 1:16 que estabiliza cualquier taza", note: "18 g de molienda media por 290 ml de agua filtrada" },
  { num: "03", role: "Comparativa", headline: "Cuchillas vs. muelas cónicas de acero", note: "Por qué el tamaño uniforme pesa más que la cafetera" },
  { num: "04", role: "Dato", headline: "93 °C: el punto exacto sin quemar aceites", note: "Reposar 45 segundos tras hervir elimina el amargor" },
  { num: "05", role: "Mito", headline: "«El tueste oscuro tiene más cafeína»", note: "Contraste claro con explicación en dos líneas" },
  { num: "06", role: "Cierre", headline: "Guarda esta guía para mañana temprano", note: "Cierre de serie con firma y folio 06 / 06" },
] as const;

export const SAMPLE_CAROUSEL = [
  { label: "Portada", src: "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-cover.jpg" },
  { label: "Pasos", src: "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-steps.jpg" },
  { label: "Comparativa", src: "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-compare.jpg" },
  { label: "Dato clave", src: "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-stat.jpg" },
  { label: "Mito común", src: "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-myth.jpg" },
  { label: "Cierre", src: "/showrooms/showroom-full-ia/img/cafe-de-especialidad-en-casa-como-prepar-cta.jpg" },
] as const;

export const STACK_HIGHLIGHTS: StackHighlightCard[] = [
  {
    index: "1/5",
    handNote: "Cero gasto a ciegas",
    title: "Investiga en la web y aprueba el guion antes de imprimir",
    lead: "Escribe una idea suelta. GPT consulta fuentes reales, propone el ángulo editorial y te deja editar titular por titular antes de generar una sola imagen.",
    bullets: [
      "Estructura completa: portada, pasos, comparativa, cifra, mito y cierre",
      "Edición directa de cada frase citada o replanificación con una instrucción",
      "Ortografía en español cuidada con tildes, signos de apertura y folios 01/06",
      "Coste de revisión del guion: 0 imágenes del cupo diario",
    ],
    ctaLabel: "Probar flujo en Crear",
    target: "estudio",
    tone: "coral",
    visualKind: "plan",
  },
  {
    index: "2/5",
    handNote: "Tus fotos + tu estilo",
    title: "Sube tu retrato o tu producto y fija cualquier estética",
    lead: "Elige entre 66+ inspiraciones de Arte IA (incluso fondos fotográficos oscuros o risografías a dos tintas) y añade hasta 3 fotos reales tuyas.",
    bullets: [
      "Conserva tu rostro, tu envase y tu etiqueta fieles dentro de la composición",
      "La técnica y paleta que elijas mandan sobre toda la publicación",
      "La portada generada sirve de ancla visual para que las 6 láminas hagan serie",
      "Formato vertical 4:5 listo para Instagram y LinkedIn sin recortes forzados",
    ],
    ctaLabel: "Explorar Inspiración IA",
    target: "inspiracion",
    tone: "sky",
    visualKind: "photos",
  },
  {
    index: "3/5",
    handNote: "Edición por capas",
    title: "84 plantillas editables capa por capa como en una mesa real",
    lead: "Cuando prefieres control manual absoluto, cada texto, foto troquelada, cinta adhesiva, trama y garabato vive en su propia capa independiente.",
    bullets: [
      "7 colecciones: Redes, Marca personal, Explicar, Diagramas, Producto, Tech e Imprenta",
      "Selección múltiple, alineación precisa y buscador instantáneo sin tildes",
      "Tipografías editoriales listas para combinar sin instalar nada",
      "Pasa de plantilla a publicación lista para exportar en segundos",
    ],
    ctaLabel: "Abrir las 84 plantillas",
    target: "plantillas",
    tone: "amber",
    visualKind: "layers",
  },
  {
    index: "4/5",
    handNote: "Recortes, cintas y papel",
    title: "Biblioteca de collage integrada y Diseño en blanco en 10 papeles",
    lead: "Pega 28 garabatos vectoriales con tinta editable, tiras de papel rasgado, sellos, notas adhesivas y 20 recortes con borde sticker blanco.",
    bullets: [
      "Empieza desde cero en 4:5, cuadrado 1:1, historia 9:16 o panorámico",
      "10 fondos de papel entintado listos: crema, carbón, azul riso, lima o rosa",
      "Grabados clásicos en trama de puntos: cámara, tijeras, megáfono, ojo y más",
      "Combina capas manuales con los 6 filtros de imprenta del estudio",
    ],
    ctaLabel: "Abrir Diseño en blanco",
    target: "lienzo",
    tone: "sage",
    visualKind: "library",
  },
  {
    index: "5/5",
    handNote: "Identidad y velocidad",
    title: "Tu marca siempre lista y tu galería cargando al instante",
    lead: "Configura tu brief guiado una sola vez, saca tu paleta automática desde tu logo y entra a tu galería sin pantallas de registro.",
    bullets: [
      "Extrae colores primarios y secundarios directamente de tu logo o referencias",
      "El acento cromático de todo el estudio se adapta en vivo a tu identidad",
      "Todas tus piezas quedan guardadas para volver a editarlas cuando quieras",
      "Carga instantánea en tu navegador sin esperar cada vez que abres la galería",
    ],
    ctaLabel: "Configurar Mi marca",
    target: "marca",
    tone: "pink",
    visualKind: "r2",
  },
];

export const ARC_INSPIRATIONS: ArcInspirationCard[] = [
  {
    num: "01",
    id: "riso-feria",
    badge: "Risografía",
    title: "Feria del libro",
    style: "Dos tintas multiplicadas",
    image: "/inspiracion/riso-feria.webp",
    tone: "#DCE8FF",
    specs: ["Rosa flúor + azul riso con desregistro", "Admite tu retrato o foto de producto", "Grano y semitono de cartel cultural"],
  },
  {
    num: "02",
    id: "redes-cm",
    badge: "Redes + tiza",
    title: "Un día en el estudio",
    style: "Foto oscura y troquel blanco",
    image: "/inspiracion/redes-cm.webp",
    tone: "#FAD9E6",
    specs: ["Fondo fotográfico nocturno fiel", "Tu retrato recortado como sticker", "Garabatos a tiza y burbujas limpias"],
  },
  {
    num: "03",
    id: "lino-retro",
    badge: "Linóleo",
    title: "Tecnología retro",
    style: "Talla en azul cobalto",
    image: "/inspiracion/lino-retro.webp",
    tone: "#D6E6D8",
    specs: ["Una sola tinta con marcas de gubia", "Objetos tallados como sellos postales", "Titular geométrico pesado sobre crema"],
  },
  {
    num: "04",
    id: "bitmap-code",
    badge: "Bitmap",
    title: "Mujeres que programan",
    style: "Difusión de puntos 1-bit",
    image: "/inspiracion/bitmap-code.webp",
    tone: "#F7DFB9",
    specs: ["Retrato convertido en puntitos azules", "Palabra display gigante superpuesta", "Estética de revista técnica impresa"],
  },
  {
    num: "05",
    id: "swiss-ia",
    badge: "Retícula suiza",
    title: "Tareas que la IA ya hace",
    style: "Orden modular internacional",
    image: "/inspiracion/swiss-ia.webp",
    tone: "#F9CEBF",
    specs: ["Cifra monumental en rojo bermellón", "Filas numeradas con filetes de 1 px", "Fotografía de objeto en blanco y negro"],
  },
  {
    num: "06",
    id: "sticker-cafe",
    badge: "Producto",
    title: "Lanzamiento de café",
    style: "Mesa cenital con stickers",
    image: "/inspiracion/sticker-cafe.webp",
    tone: "#E9F2B3",
    specs: ["Tu producto real como protagonista", "Pegatinas troqueladas y sombra de hojas", "Ideal para tiendas, gastronomía y lanzamientos"],
  },
];

export const FEATURE_GRID_STAGE_GROUPS: Array<{ stage: string; title: string; subtitle: string; items: FeatureGridItem[] }> = [
  {
    stage: "CREACIÓN IA",
    title: "De una frase a una edición coherente",
    subtitle: "Investigación real, tus fotos intactas y series completas en 4:5.",
    items: [
      { id: "f-search", stage: "CREACIÓN IA", title: "Investigación web previa", desc: "Consulta datos actuales y arma titulares verificables antes de diseñar.", tone: "amber", icon: "search", target: "estudio" },
      { id: "f-photos", stage: "CREACIÓN IA", title: "Hasta 3 fotos propias", desc: "Integra tu cara o tu producto real manteniendo forma, rasgos y etiqueta.", tone: "sky", icon: "photos", target: "estudio" },
      { id: "f-lock", stage: "CREACIÓN IA", title: "Bloqueo styleLock", desc: "Respeta fondos oscuros, paletas exactas y técnicas de cualquiera de las 66+ muestras.", tone: "coral", icon: "lock", target: "inspiracion" },
      { id: "f-mobile", stage: "CREACIÓN IA", title: "Showrooms con zoom móvil", desc: "56 carruseles completos listos para inspeccionar al detalle en escritorio o celular.", tone: "sage", icon: "mobile", target: "inspiracion" },
    ],
  },
  {
    stage: "IMPRENTA Y CAPAS",
    title: "Oficio gráfico dentro del navegador",
    subtitle: "Filtros píxel a píxel, 84 plantillas y biblioteca de recortes.",
    items: [
      { id: "f-riso", stage: "IMPRENTA Y CAPAS", title: "6 filtros de imprenta", desc: "Risografía, linóleo, bitmap, semitono, serigrafía y fotocopia con tintas editables.", tone: "pink", icon: "riso", target: "lienzo" },
      { id: "f-layers", stage: "IMPRENTA Y CAPAS", title: "Editor Fabric 7", desc: "Mueve, rota, agrupa y cambia tipografías o troqueles de sticker sin fricción.", tone: "lime", icon: "layers", target: "plantillas" },
      { id: "f-templates", stage: "IMPRENTA Y CAPAS", title: "84 plantillas curadas", desc: "Siete familias temáticas con buscador rápido y miniaturas renderizadas en caché.", tone: "sky", icon: "templates", target: "plantillas" },
      { id: "f-doodles", stage: "IMPRENTA Y CAPAS", title: "28 garabatos + collage", desc: "Trazos a mano coloreables, cintas adhesivas, papel rasgado y grabados.", tone: "amber", icon: "doodles", target: "lienzo" },
      { id: "f-blank", stage: "IMPRENTA Y CAPAS", title: "Diseño en blanco", desc: "Cuatro proporciones sociales y diez papeles entintados para empezar libre.", tone: "coral", icon: "blank", target: "lienzo" },
    ],
  },
  {
    stage: "MARCA Y MOTOR",
    title: "Rápido, abierto y conectado",
    subtitle: "Identidad persistente, almacenamiento firmado en R2 y cero login.",
    items: [
      { id: "f-brand", stage: "MARCA Y MOTOR", title: "Brief guiado en Mi marca", desc: "Extrae paleta de tu logo y ajusta la voz editorial de cada publicación.", tone: "sage", icon: "brand", target: "marca" },
      { id: "f-r2", stage: "MARCA Y MOTOR", title: "Cloudflare R2 firmado", desc: "Las imágenes nuevas suben directo al bucket R2 sin saturar tráfico de base.", tone: "sky", icon: "r2", target: "galeria" },
      { id: "f-cache", stage: "MARCA Y MOTOR", title: "Caché IndexedDB 300 MB", desc: "Cada lámina y miniatura se guarda localmente para abrir la galería al instante.", tone: "lime", icon: "cache", target: "galeria" },
    ],
  },
];

export const FAQ_ITEMS = [
  {
    q: "¿Necesito crear una cuenta o iniciar sesión para usar Polyedro IMG?",
    a: "No. Todo el estudio funciona con una sesión compartida inmediata: entras a la web y tienes acceso directo a Crear, Inspiración, Galería, Plantillas, Diseño en blanco y Mi marca.",
  },
  {
    q: "¿Cuándo elegir «Arte IA completo» y cuándo «Por capas»?",
    a: "Arte IA completo pinta la lámina entera en formato vertical 4:5 integrando tipografía, iluminación, textura e incluso tus propias fotos en una sola pasada artística. Por capas arma la pieza sobre el editor (o desde las 84 plantillas) para que muevas cada palabra, sticker, cinta o filtro a mano.",
  },
  {
    q: "¿Cómo funciona subir mis propias fotos con una Inspiración Arte IA?",
    a: "Puedes adjuntar hasta 3 fotos reales (tu retrato, tu producto o tu espacio) junto con cualquier inspiración. El estudio combina ambas referencias: mantiene fiel tu rostro o envase y le aplica el estilo elegido (como sticker con borde blanco, bitmap azul o cartel risográfico).",
  },
  {
    q: "¿Se gastan imágenes mientras pruebo ideas o ajusto los textos?",
    a: "Nunca durante el guion. Primero se investiga el tema y te mostramos la propuesta completa de láminas para que edites titulares, elimines tarjetas o pidas otro enfoque. Solo cuando apruebas el plan se generan las láminas.",
  },
  {
    q: "¿Dónde se guardan mi kit de marca y las piezas creadas?",
    a: "Las piezas terminadas quedan en la galería compartida del estudio listas para descargar o seguir editando, y tu identidad de «Mi marca» se recuerda automáticamente en tu navegador.",
  },
] as const;

export const OUTRO_WAVE_WORDS = [
  { text: "De la", wave: 0 },
  { text: "idea", wave: 0.45 },
  { text: "al", wave: 0.9 },
  { text: "pliego,", wave: 1.35 },
  { text: "hecho", wave: 0.85 },
  { text: "con", wave: 0.4 },
  { text: "oficio.", wave: 0 },
] as const;
