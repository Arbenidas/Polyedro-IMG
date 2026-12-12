// Showroom de referencias: el usuario sube una imagen de referencia y Polyedro IMG hace un
// carrusel con ese look sobre un tema distinto. Cada carrusel: portada + 3 láminas + cierre,
// cada lámina con su propio layout y un visual relacionado con lo que dice (regla de relevancia).
export const HANDLE = "@polyedro.studio";

export const SETS = [
  {
    id: "setup", ref: "setup", label: "Foto real de escritorio", topic: "Tecnología",
    look: "Moody real smartphone photograph of a dark, tidy desk setup by a window with sheer white curtains: soft diffuse daylight, matte black and charcoal objects, felt desk mat, plants, a monitor glowing, a flip clock. Authentic, not staged, slight film softness. Typography is minimal and modern: a clean white or near-black grotesque, small, placed on calm areas (the curtains, the wall, the desk mat) with strong contrast; at most one small rounded label. The photo is the protagonist.",
    palette: ["#1A1A1A", "#F2F0EC", "#4A4A48", "#8FA77F", "#FFFFFF"],
    slides: [
      { title: "El setup que te hace trabajar mejor", kicker: "Setup", body: "Tres cambios baratos en tu escritorio.", shot: "COVER: a DIFFERENT desk from the reference, photographed from a lower side angle: a dark wooden desk by a window with sheer curtains, a monitor showing a plain dark gradient wallpaper (no artwork, no characters), a desk lamp, one plant and a felt mat; headline on the bright curtains area at the top in near-black. Do NOT reproduce the reference photo." },
      { n: "01", title: "Luz encima del monitor", body: "Una barra de luz evita el reflejo y cansa menos la vista.", shot: "Close-up photo of a monitor light bar clamped on top of a monitor, warm glow on the desk; text on the dark wall to the left in white." },
      { n: "02", title: "Teclado y ratón a la altura de los codos", body: "Hombros relajados durante horas.", shot: "Overhead photo of a compact mechanical keyboard and a mouse on a grey felt mat, hands resting naturally; text on the empty felt area in white." },
      { n: "03", title: "Cables fuera de la vista", body: "Una bandeja bajo la mesa y menos distracciones.", shot: "Photo from below the desk showing a cable tray neatly holding cables and a power strip; text on the clean floor/wall area." },
      { title: "Empieza por uno", body: "Guárdalo y cámbialo este fin de semana.", button: "Guardar", shot: "CLOSING: photo of the same desk at dusk with the lamp on and a flip clock; headline on the curtains, a small white pill button." },
    ],
  },
  {
    id: "webs", ref: "webs", label: "Tarjeta de web recomendada", topic: "Tecnología",
    look: "Clean recommendation card on a very pale blush background (#FBF5F4): top row of three small spaced uppercase labels; a huge elegant high-contrast serif title in dark brown-black; a short centered paragraph in a neat geometric sans; a rounded pill search bar with a URL and a magnifier icon; below, a crisp screenshot of the website shown inside a minimal white monitor; two lavender rounded callout bubbles with a black asterisk pointing at the screenshot. Flat, airy, editorial, Pinterest-style.",
    palette: ["#FBF5F4", "#2A1E1A", "#EFE4FA", "#FFFFFF", "#141413"],
    slides: [
      { title: "webs que te ahorran horas", kicker: "Herramientas gratis", body: "Tres herramientas en el navegador, sin instalar nada.", shot: "COVER: the serif title huge in the center, below it a fan of three small browser windows slightly overlapping, each with a different simple tool interface; top labels 'POLYEDRO · WEBS ÚTILES · GUÁRDALO'." },
      { n: "01", title: "squoosh", url: "https://squoosh.app/", body: "Comprime imágenes en el navegador y compara antes y después.", callouts: ["Arrastra tu foto", "Compara antes y después"], shot: "Screenshot of an image compression web tool: a photo split in the middle with a before/after slider, file sizes at the bottom." },
      { n: "02", title: "excalidraw", url: "https://excalidraw.com/", body: "Pizarra para dibujar diagramas a mano alzada y compartirlos.", callouts: ["Diagramas en segundos", "Colabora en tiempo real"], shot: "Screenshot of a whiteboard web app with hand-drawn style boxes and arrows forming a simple flow diagram, a toolbar on top." },
      { n: "03", title: "coolors", url: "https://coolors.co/", body: "Genera paletas de color con la barra espaciadora.", callouts: ["Paletas al instante", "Exporta en HEX"], shot: "Screenshot of a color palette generator web app showing five tall vertical color columns with hex codes." },
      { title: "¿Cuál pruebas primero?", body: "Guárdalo para tu próximo proyecto.", button: "Guardar", shot: "CLOSING: the serif headline big, below it three rounded pill search bars stacked with the three URLs 'squoosh.app', 'excalidraw.com', 'coolors.co'; one lavender callout 'Todas gratis'." },
    ],
  },
  {
    id: "carpeta", ref: "carpeta", label: "Carpeta de papel sobre escritorio", topic: "Estudio",
    look: "A cream manila file folder with papers inside, photographed on a real desk (laptop, pegboard, open book, small objects) with soft daylight, shot slightly from above; the text is PRINTED on the folder: a large elegant serif in black with tight leading, a hand-drawn star and sparkles, a small handwritten-looking subtitle in deep red serif italic, tiny uppercase line and a circled arrow; a paper clip on the corner and small real cutout objects (alarm clock, tablet) overlapping the folder edges. Tactile, cosy study aesthetic.",
    palette: ["#F3E7C6", "#141413", "#7A1F1F", "#BFD7EA", "#FFFFFF"],
    slides: [
      { title: "antes de hacer scroll… lee esto.", kicker: "polyedro", body: "para estudiar mejor", button: "desliza", shot: "COVER: the folder centered on the desk with an alarm clock cutout top-left of the folder and a tablet bottom-left, laptop behind." },
      { n: "01", title: "técnica pomodoro", body: "25 minutos de foco, 5 de descanso. Cuatro rondas y una pausa larga.", shot: "NO folder in this slide. Overhead flat-lay of the desk: a single cream printed sheet pulled out of the folder lies diagonally across the frame with the text printed on it; a big red tomato kitchen timer in the top-right corner casting a soft shadow; a phone face down and a pencil at the bottom edge. Camera straight from above." },
      { n: "02", title: "repaso espaciado", body: "Repasa al día siguiente, a los 3 días y a la semana.", shot: "NO folder in this slide. Close-up shot from above of an open paper planner filling most of the frame, a monthly calendar grid with three days circled in red pen and connected by a hand-drawn arrow; the text printed on a cream index card taped with washi tape at the top of the planner; a fan of handwritten flashcards with a binder clip in the bottom-left corner." },
      { n: "03", title: "explícalo como a un niño", body: "Si no puedes explicarlo simple, aún no lo entiendes.", shot: "NO folder in this slide. A small whiteboard photographed straight on, filling the frame, on the pegboard wall: a simple hand-drawn diagram of a sun, a plant and arrows (photosynthesis explained simply); the text printed on a cream paper sheet pinned to the top-left of the whiteboard with a paper clip and a magnet; a marker uncapped on the ledge and a yellow sticky note with a light bulb doodle." },
      { title: "guárdalo para tu próximo examen", body: "comparte con tu grupo de estudio", button: "guardar", shot: "CLOSING: side view at desk level: the cream folder lying closed on top of a short stack of books, papers sticking out, a cup of tea with a tea bag beside it and the laptop softly blurred behind; the headline printed on a large cream paper label stuck on the folder front, the star doodle and the circled arrow next to the button." },
    ],
  },
  {
    id: "composicion", ref: "composicion", label: "Guía de composición fotográfica", topic: "Fotografía de producto",
    look: "Bright minimal flat-lay product photography on a white/very light grey table in soft daylight, with clean everyday props (glass, tablet, notebook, glasses); WHITE DASHED guide lines drawn over the photo showing the composition (center cross, diagonal, triangle, Z, frame); small white handwritten-style annotations and a small black rounded label with white text naming the composition. Calm, Xiaohongshu-style tutorial aesthetic, lots of light.",
    palette: ["#F4F3F1", "#141413", "#FFFFFF", "#C9A27E", "#5B4636"],
    slides: [
      { title: "Composiciones para fotos de producto con el móvil", kicker: "Guía", body: "Tu producto, tu mesa y luz de ventana.", shot: "COVER: a 2×2 grid of four small flat-lay photos of the same handmade candle in different compositions, each with its white dashed lines; the headline in a white area at the top." },
      { n: "01", title: "Composición central", body: "El producto en el centro, un fondo limpio y nada más.", shot: "Single overhead photo of a handmade candle on a ceramic plate in the exact center, white dashed cross lines through the middle, black label 'Central'." },
      { n: "02", title: "Diagonal", body: "Dos objetos en la diagonal dan movimiento a la foto.", shot: "Overhead photo with the candle bottom-left and a glass of iced coffee top-right, a white dashed diagonal line connecting them, black label 'Diagonal'." },
      { n: "03", title: "Triángulo", body: "Tres objetos en triángulo guían la vista al producto.", shot: "Photo of the candle, a tablet and a small vase forming a triangle, white dashed triangle drawn over them, black label 'Triángulo'." },
      { title: "Prueba las tres hoy", body: "Guárdalo y practica con tu próximo producto.", button: "Guardar", shot: "CLOSING: the candle framed by a ring of props (glasses, notebook, phone, glass) with a white dashed circle around it, black label 'Marco'; headline in the white top area." },
    ],
  },
  {
    id: "stickers", ref: "stickers", label: "Foto cenital con stickers", topic: "Marca personal",
    look: "Overhead warm photo of a wooden desk with hard afternoon sun and leaf shadows (laptop, notebook, iced coffee); objects are outlined with a thick WHITE die-cut sticker border; playful hand-lettered rounded type in pastel yellow and white with a tiny script word, a white wavy underline and small motion marks around objects. Fun, casual, Gen-Z study/creator aesthetic.",
    palette: ["#7A5434", "#FFF3A6", "#FFFFFF", "#1E1E1E", "#E8B04A"],
    slides: [
      { title: "Tu portafolio en un fin de semana", kicker: "", body: "Sin saber programar.", shot: "COVER: overhead desk with laptop top, notebook bottom-left with white sticker outline, iced coffee right with white sticker outline and motion marks; headline hand-lettered in the middle." },
      { n: "01", title: "Elige tus 3 mejores proyectos", body: "Mejor tres buenos que diez regulares.", shot: "Overhead desk with three printed project photos laid out like polaroids, each with a white sticker outline, a pen beside them; headline above." },
      { n: "02", title: "Cuenta el proceso", body: "Problema, lo que hiciste y el resultado.", shot: "Overhead open notebook with three handwritten sections 'Problema · Proceso · Resultado', white sticker outline around the notebook, a highlighter with motion marks." },
      { n: "03", title: "Publícalo en una web gratis", body: "Una plantilla, tu nombre y un enlace.", shot: "Overhead laptop screen showing a simple portfolio website with a grid of project thumbnails, white sticker outline around the laptop, sun and leaf shadows." },
      { title: "El lunes ya lo tienes", body: "Guárdalo y empieza el sábado.", button: "Guardar", shot: "CLOSING: overhead desk with a phone showing the finished portfolio and the iced coffee, both with white sticker outlines; hand-lettered headline and a white pill button." },
    ],
  },
];
