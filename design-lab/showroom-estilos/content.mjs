// Contenido del showroom de estilos: un carrusel por estilo del Studio (CAROUSEL_STYLES),
// cuatro de tecnología y cuatro de marca personal. Cada carrusel: portada, 3 láminas y cierre.
export const HANDLE = "@polyedro.studio";

export const CAROUSELS = [
  {
    style: "desk-collage", topic: "Tecnología",
    palette: ["#3F6A3C", "#F5F0E4", "#F2DF3A", "#6B442A", "#141413"],
    cover: { kicker: "Setup dev", title: "Tu setup de desarrollo en 3 herramientas", key: "3 herramientas", sub: "Menos pestañas, más código que llega a producción.", visual: "a mechanical keyboard, wired earbuds, a coffee mug and a sticky note pad seen from above" },
    points: [
      { n: "01", t: "Un editor, bien configurado", d: "Atajos, formateo al guardar y un tema que no canse la vista." },
      { n: "02", t: "Terminal con historial inteligente", d: "Busca comandos antiguos en segundos en vez de reescribirlos." },
      { n: "03", t: "Git con alias cortos", d: "‘gs’, ‘gc’, ‘gp’: tres letras que repites cien veces al día." },
    ],
    cta: { title: "¿Cuál te falta?", body: "Guárdalo y móntalo este fin de semana.", button: "Guardar para después" },
  },
  {
    style: "zine-process", topic: "Marca personal",
    palette: ["#F5F0E4", "#1D4ED8", "#F2DF3A", "#2A2622", "#FFFFFF"],
    cover: { kicker: "Marca personal", title: "Tu marca personal empieza con una idea", key: "una idea", sub: "No necesitas un logo. Necesitas saber de qué hablas.", visual: "a warm documentary photo of a creative's desk with a notebook full of sketches, a laptop and a coffee cup by a window" },
    points: [
      { n: "01", t: "Elige un tema que puedas sostener", d: "Algo de lo que hablarías gratis durante un año." },
      { n: "02", t: "Escribe para una persona", d: "Piensa en alguien concreto antes de publicar." },
      { n: "03", t: "Enseña el proceso, no solo el resultado", d: "Los bocetos generan más confianza que el trabajo pulido." },
    ],
    cta: { title: "Empieza hoy, imperfecto", body: "Comparte esto con quien lleva meses pensándolo.", button: "Enviar a un amigo" },
  },
  {
    style: "retro-postit", topic: "Tecnología",
    palette: ["#2A2C29", "#F4F1EA", "#4ADE80", "#F97316", "#7DD3FC"],
    cover: { kicker: "Productividad", title: "Atajos que te ahorran una hora al día", key: "una hora", sub: "Diez segundos menos, cien veces al día.", visual: "a beige retro CRT computer monitor on a wooden desk in a bright studio" },
    points: [
      { n: "01", t: "Cmd/Ctrl + K: paleta de comandos", d: "Abre cualquier acción sin buscar en menús." },
      { n: "02", t: "Cmd/Ctrl + D: selección múltiple", d: "Edita la misma palabra en varias líneas a la vez." },
      { n: "03", t: "Alt + ↑/↓: mover líneas", d: "Reordena código sin cortar ni pegar." },
    ],
    cta: { title: "Practica uno por semana", body: "En un mes ya no tendrás que pensarlos.", button: "Guardar la chuleta" },
  },
  {
    style: "mixed-media", topic: "Tecnología",
    palette: ["#E84A27", "#F7DF34", "#FFFFFF", "#141413", "#F5F0E4"],
    cover: { kicker: "IA en el trabajo", title: "Deja de copiar y pegar en la IA", key: "copiar y pegar", sub: "Tres formas de integrarla en tu flujo real.", visual: "a black and white halftone cutout of a vintage typewriter" },
    points: [
      { n: "01", t: "Dale contexto, no solo la pregunta", d: "Pega el error completo, el archivo y lo que ya probaste." },
      { n: "02", t: "Úsala dentro del editor", d: "Sugerencias donde escribes, sin cambiar de ventana." },
      { n: "03", t: "Revisa todo lo que genera", d: "Es un copiloto rápido, no el responsable del código." },
    ],
    cta: { title: "Trabaja con ella, no para ella", body: "Síguenos para más flujos de trabajo con IA.", button: "Seguir" },
  },
  {
    style: "swiss-grid", topic: "Tecnología",
    palette: ["#F5F2EB", "#141413", "#E63B1F", "#8A8780", "#FFFFFF"],
    cover: { kicker: "Fundamentos web", title: "Cómo viaja una petición web", key: "petición", sub: "Del clic a la respuesta, en tres pasos.", visual: "a clean black and white photograph of a laptop showing a browser window with the address bar 'ejemplo.com' and a loading bar, a thin red line runs from the laptop off the edge like a network cable" },
    points: [
      { n: "01", t: "DNS traduce el dominio", d: "ejemplo.com pasa a ser una dirección IP." },
      { n: "02", t: "TLS cifra la conexión", d: "El candado del navegador: nadie lee lo que viaja." },
      { n: "03", t: "El servidor responde con HTML", d: "Y el navegador pide CSS, JS e imágenes en paralelo." },
    ],
    cta: { title: "Todo en menos de 300 ms", body: "Guárdalo para tu próxima entrevista técnica.", button: "Guardar" },
  },
  {
    style: "maximalism", topic: "Marca personal",
    palette: ["#F5F0E4", "#E63B4B", "#2563EB", "#A3E635", "#141413"],
    cover: { kicker: "Tu voz", title: "Deja de sonar como todos", key: "como todos", sub: "Tu forma de decir las cosas es tu ventaja.", visual: "a high-contrast black and white portrait of a confident young woman looking at the camera" },
    points: [
      { n: "01", t: "Escribe como hablas", d: "Si no lo dirías en voz alta, no lo publiques así." },
      { n: "02", t: "Ten opiniones", d: "Estar de acuerdo con todo no hace que te recuerden." },
      { n: "03", t: "Repite tus temas", d: "Que te asocien a tres ideas, no a treinta." },
    ],
    cta: { title: "Rompe la plantilla", body: "Comenta cuál vas a aplicar primero.", button: "Comentar" },
  },
  {
    style: "fluid-editorial", topic: "Marca personal",
    palette: ["#F6F4EF", "#141413", "#0F766E", "#C2410C", "#E7E2D8"],
    cover: { kicker: "LinkedIn", title: "Tu perfil en 3 ajustes", key: "3 ajustes", sub: "Lo que ve un reclutador en los primeros 6 segundos.", visual: "a smiling professional headshot inside a fluid organic mask, next to it a clean generic professional profile card mockup (photo circle, name line, headline line, 'Destacado' section) with no real logos" },
    points: [
      { n: "01", t: "Una foto con luz natural", d: "Rostro visible, fondo limpio, sin recortes de grupo." },
      { n: "02", t: "Un titular que diga qué resuelves", d: "No solo tu cargo: el problema que solucionas." },
      { n: "03", t: "Un destacado con tu mejor trabajo", d: "Un proyecto, un enlace, un resultado medible." },
    ],
    cta: { title: "Actualízalo hoy", body: "Diez minutos que trabajan por ti todo el año.", button: "Guardar" },
  },
  {
    style: "naive-imperfect", topic: "Marca personal",
    palette: ["#F7F3E8", "#2563EB", "#E84A27", "#F7DF34", "#141413"],
    cover: { kicker: "Constancia", title: "Publica aunque no sea perfecto", key: "no sea perfecto", sub: "Tres hábitos para no rendirte en el mes dos.", visual: "a playful naive crayon illustration of a smiling blue character holding a pencil, surrounded by doodles" },
    points: [
      { n: "01", t: "Un día fijo a la semana", d: "La constancia gana a la inspiración." },
      { n: "02", t: "Guarda ideas en una lista", d: "Nunca empieces con la página en blanco." },
      { n: "03", t: "Mide a los tres meses, no a los tres días", d: "Al principio, el crecimiento no se nota." },
    ],
    cta: { title: "Hecho es mejor que perfecto", body: "Guárdalo para cuando te entren las dudas.", button: "Guardar" },
  },
];

// Dirección por lámina (2 → cierre): cada una con su propio layout y sus propios objetos.
// El estilo es el mismo sistema (materiales, tipografía, colores, acabado); la composición NO se repite.
export const SHOTS = {
  "desk-collage": [
    "LAYOUT: text block on the LEFT two thirds, one large overhead cutout of an open laptop showing colourful code entering from the RIGHT edge (cut by the edge). No keyboard, no earbuds.",
    "LAYOUT: headline strips at the BOTTOM third; the top two thirds show a black terminal window printed on paper and taped to the mat with masking tape, a pair of scissors beside it.",
    "LAYOUT: centered composition: three paper luggage tags reading 'gs', 'gc', 'gp' tied with string arranged diagonally across the middle, headline strips above, body note below. No keyboard, no earbuds.",
    "LAYOUT: big question headline in the CENTER on stacked strips, surrounded by a loose ring of small cutouts (a USB stick, a mouse, a notebook, a pencil) like a flat-lay frame; the save button as a paper tag at the bottom.",
  ],
  "zine-process": [
    "LAYOUT: close-up warm photo of hands holding a single index card with one word scribbled on it; headline at the BOTTOM in the giant outlined serif, sticky note top-right.",
    "LAYOUT: photo of a person seen from behind sitting at a café table writing a letter, shallow depth of field; headline at the TOP, sticky note bottom-left.",
    "LAYOUT: overhead flat photo of messy pencil sketches and crossed-out drafts covering a table edge to edge; headline crossing the MIDDLE on a cream band; sticky note pinned on the sketches.",
    "LAYOUT: warm photo of a phone on the desk showing a first social post draft with a 'Publicar' button, a hand about to tap it; headline split top and bottom; the button as a sticky note with tape.",
  ],
  "retro-postit": [
    "LAYOUT: hero object is a beige retro mechanical KEYBOARD seen at a low angle filling the bottom half, the K key highlighted; headline in the top half circled with the hand-drawn oval; 2 sticky notes ONLY with the given text.",
    "LAYOUT: hero object is an old spiral NOTEBOOK lying open on the desk with the same word written three times and highlighted; headline written on a big sticky note on the left; numeral on a small note.",
    "LAYOUT: hero object is a beige retro computer screen showing three lines of code where the middle line is highlighted and hand-drawn arrows show it moving up; the keys 'Alt' and '↑' as real keycaps in front; headline on the right in clean type with the oval.",
    "LAYOUT: hero object is a paper wall CALENDAR with one square per week ticked with a marker; headline above, button as a yellow sticky note at the bottom. No computer monitor.",
  ],
  "mixed-media": [
    "LAYOUT: change the background to the YELLOW paper; huge numeral on the left, headline on white strips stacked on the right; a halftone B&W cutout of a hand holding a magnifying glass bottom-left with a red marker zig-zag. No typewriter, no starburst in the center.",
    "LAYOUT: background on the deep GREEN cutting mat; a halftone B&W cutout of a laptop showing a code editor with an AI suggestion box inline in the code, the headline strips placed diagonally above; yellow highlighter scribbles. No typewriter.",
    "LAYOUT: background RED again but the composition is a vertical split: left column of white strips with the headline, right column a tall halftone B&W cutout of a person with crossed arms checking a clipboard, a big yellow tick drawn in marker.",
    "LAYOUT: background YELLOW; a halftone B&W cutout of a megaphone at the top shouting toward the headline strips below; the button as a black strip with white text. No typewriter.",
  ],
  "swiss-grid": [
    "LAYOUT: the numeral giant in vermilion on the left column; on the right columns a clean Swiss diagram drawn with thin black lines: a box labelled 'ejemplo.com' → vermilion arrow → a box labelled '93.184.216.34' (DNS lookup), micro-labels aligned to the grid.",
    "LAYOUT: headline at the BOTTOM; top half a crisp B&W photo of a browser address bar cropped huge, showing the padlock icon and 'https://ejemplo.com', thin grid lines crossing it.",
    "LAYOUT: headline across the top; below, a B&W photo of a laptop screen showing a browser developer tools network panel with rows labelled 'index.html', 'styles.css', 'app.js', 'foto.jpg' loading in parallel as vermilion bars; body line below.",
    "LAYOUT: typographic: '300 ms' monumental in vermilion rotated 90° along the right edge; on the left a vertical Swiss timeline with four labelled ticks 'DNS', 'TLS', 'HTML', 'CSS · JS'; headline and body aligned left; button as a vermilion rectangle.",
  ],
  "maximalism": [
    "LAYOUT: B&W cutout of a different person (a young man laughing, hand at the mouth) on the RIGHT, torn paper blocks in blue and red on the left behind the headline strips.",
    "LAYOUT: no portrait: a halftone B&W megaphone and a torn speech bubble collage in the center, headline strips across the top, neon green scratches.",
    "LAYOUT: three torn-paper tags pinned in a row, each with a short handwritten topic label 'Diseño', 'Freelance', 'Herramientas', over a B&W cutout of a cork board; headline at the bottom on a big neon-green strip.",
    "LAYOUT: B&W cutout of hands tearing a printed template sheet in half in the middle, headline strips split above and below the tear; button as a black sticker.",
  ],
  "fluid-editorial": [
    "LAYOUT: the fluid mask on the LEFT holds a natural-light headshot; on the right a small generic profile card mockup where the round profile photo is highlighted with a teal ring and a tiny check; headline above the card.",
    "LAYOUT: headline at the TOP; the fluid mask across the bottom half holds a photo of a laptop showing a generic profile page where the headline field is being edited and reads 'Ayudo a startups a lanzar su app en 8 semanas', a text cursor blinking.",
    "LAYOUT: a large generic profile mockup in the center showing a 'Destacado' section with one project card (thumbnail, title 'Rediseño app de reservas', result '+32% reservas'), framed by two small fluid blobs with photos of the project on a phone; headline above.",
    "LAYOUT: a single round fluid blob in the CENTER holding a photo of a phone showing a generic profile page with a notification '3 personas vieron tu perfil'; headline above, body and button below.",
  ],
  "naive-imperfect": [
    "LAYOUT: illustration of a big hand-drawn calendar page with a smiling sun on one day, filling the right half; headline on the left in the condensed type. A DIFFERENT character: a red round creature.",
    "LAYOUT: headline at the BOTTOM; top two thirds an illustrated jar full of paper slips with doodled light bulbs, a yellow star character peeking.",
    "LAYOUT: illustrated growing plant in three stages from left to right across the middle (seed, sprout, flower), headline at the top, no blue character.",
    "LAYOUT: illustration of a messy hand-drawn paper airplane flying along a looping crayon trail across the slide; headline in the center; button as a red crayon pill.",
  ],
};

// Estilos internos del director (no aparecen en el selector del Studio; los usa "Automático").
// No tienen imagen de referencia: la portada sale solo de la descripción del arquetipo.
export const INTERNAL = [
  {
    style: "editorial-paper", label: "Editorial Papel", internal: true, topic: "Tecnología",
    palette: ["#F5F2EB", "#161514", "#E85527", "#F7DF64", "#FFFFFF"],
    cover: { kicker: "Código limpio", title: "Nombra mejor, depura menos", key: "depura menos", sub: "Tres reglas para que tu código se explique solo.", visual: "a real fountain pen and a printed page of code with handwritten corrections, photographed from above with natural shadow" },
    points: [
      { n: "01", t: "Nombres que digan qué, no cómo", d: "‘usuariosActivos’ en vez de ‘lista2’." },
      { n: "02", t: "Funciones que hagan una sola cosa", d: "Si necesitas un ‘y’ para describirla, divídela." },
      { n: "03", t: "Borra el código comentado", d: "Para eso existe el historial de Git." },
    ],
    cta: { title: "Tu yo del futuro te lo agradecerá", body: "Guárdalo para tu próxima revisión de código.", button: "Guardar" },
  },
  {
    style: "photo-editorial", label: "Foto Editorial", internal: true, topic: "Marca personal",
    palette: ["#1F2A2E", "#F4F1EA", "#E8B04A", "#C9D3D6", "#FFFFFF"],
    cover: { kicker: "Marca personal", title: "Que te encuentren por lo que haces", key: "lo que haces", sub: "Tu trabajo visible es tu mejor currículum.", visual: "a cinematic photo of a designer at a sunlit desk sharing their screen with a portfolio grid of their own projects, lots of calm wall above" },
    points: [
      { n: "01", t: "Comparte tu trabajo en progreso", d: "No esperes a terminarlo para enseñarlo." },
      { n: "02", t: "Documenta lo que aprendes", d: "Lo obvio para ti es nuevo para otros." },
      { n: "03", t: "Conecta antes de necesitarlo", d: "Las relaciones se construyen sin prisa." },
    ],
    cta: { title: "Empieza a dejar huella", body: "Síguenos para más ideas de marca personal.", button: "Seguir" },
  },
  {
    style: "swiss-editorial", label: "Suizo / Checklist", internal: true, topic: "Tecnología",
    palette: ["#FFFFFF", "#141413", "#FF4F00", "#D9D9D6", "#F4F4F2"],
    cover: { kicker: "Checklist", title: "Antes de subir a producción", key: "producción", sub: "Cinco minutos que evitan una noche en vela.", visual: "no photo: a clean typographic checklist preview with three empty checkboxes" },
    points: [
      { n: "01", t: "Las pruebas pasan en local y en CI", d: "Si falla en uno, no está listo." },
      { n: "02", t: "Variables de entorno revisadas", d: "Nada de claves de prueba en producción." },
      { n: "03", t: "Plan para volver atrás", d: "Saber cómo deshacerlo antes de hacerlo." },
    ],
    cta: { title: "Despliega tranquilo", body: "Guarda la checklist para tu próximo despliegue.", button: "Guardar checklist" },
  },
  {
    style: "data-editorial", label: "Periodismo de Datos", internal: true, topic: "Marca personal",
    palette: ["#F7F5F0", "#141413", "#E85527", "#8A8780", "#FFFFFF"],
    cover: { kicker: "Datos", title: "Publicar con constancia multiplica tu alcance", key: "constancia", sub: "Lo que dicen los números sobre publicar cada semana.", visual: "no photo: a monumental number '52' as the visual with the small label 'publicaciones al año, una por semana'" },
    points: [
      { n: "01", t: "Los primeros 90 días casi no cuentan", d: "El algoritmo aún está aprendiendo de qué hablas." },
      { n: "02", t: "Los carruseles se guardan más", d: "Contenido útil que la gente quiere volver a ver." },
      { n: "03", t: "Responder comentarios suma alcance", d: "Cada conversación vuelve a mostrar tu publicación." },
    ],
    cta: { title: "La constancia es tu ventaja", body: "Guárdalo y revisa tus números en tres meses.", button: "Guardar" },
  },
  {
    style: "anatomy-grid", label: "Anatomía Técnica", internal: true, topic: "Tecnología",
    palette: ["#F6F4EE", "#1B1B1A", "#2563EB", "#F59E0B", "#FFFFFF"],
    cover: { kicker: "Anatomía", title: "Anatomía de un buen prompt", key: "buen prompt", sub: "Las cuatro partes que hacen que la IA entienda lo que quieres.", visual: "a white elevated card with a sample prompt whose phrases are highlighted in four pastel colours, numbered labels around it" },
    points: [
      { n: "01", t: "Rol y contexto", d: "Quién es la IA y para quién trabaja." },
      { n: "02", t: "La tarea, concreta", d: "Un verbo claro y un resultado esperado." },
      { n: "03", t: "Formato de salida", d: "Lista, tabla, tono y longitud." },
    ],
    cta: { title: "Escribe prompts con estructura", body: "Guarda esta anatomía para tu próximo prompt.", button: "Guardar" },
  },
  {
    style: "clay-editorial", label: "3D Clay", internal: true, topic: "Marca personal",
    palette: ["#FAF4EA", "#231B15", "#E05A2B", "#F2C48D", "#FFFFFF"],
    cover: { kicker: "Marca personal", title: "Construye tu marca pieza a pieza", key: "pieza a pieza", sub: "No hace falta tenerlo todo claro para empezar.", visual: "a matte clay sculpture of small stacked building blocks forming a little tower" },
    points: [
      { n: "01", t: "Una frase que te defina", d: "Qué haces y para quién, en una línea." },
      { n: "02", t: "Tres temas fijos", d: "Los pilares sobre los que hablas siempre." },
      { n: "03", t: "Un estilo reconocible", d: "Colores y tono que se repiten en cada publicación." },
    ],
    cta: { title: "Empieza por la primera pieza", body: "Comparte esto con quien está empezando.", button: "Compartir" },
  },
];

Object.assign(SHOTS, {
  "editorial-paper": [
    "LAYOUT: white card on the left with the text, on the right a real photographed name tag sticker 'Hola, me llamo' with a neat handwritten variable name, natural shadow; yellow rotated sticker with the numeral.",
    "LAYOUT: headline across the top; below, a real photo of a single sharp pencil next to a pile of broken pencils, editorial still life on the cream paper.",
    "LAYOUT: centered: a real photo of an eraser and eraser crumbs on a printed sheet where lines of code are rubbed out; text in a white bordered card below.",
    "LAYOUT: big headline in the middle; a real envelope photographed at an angle, addressed in handwriting ‘para tu yo del futuro’; button as an orange pill.",
  ],
  "photo-editorial": [
    "LAYOUT: cinematic photo of a person filming a short work-in-progress video of their half-finished design on a monitor with a phone on a small tripod; calm wall area above for the headline.",
    "LAYOUT: photo over the shoulder of someone writing a blog post titled 'Lo que aprendí esta semana' on a laptop in a sunny café; calm window light area above for the headline.",
    "LAYOUT: photo of two professionals talking warmly at a small meetup, laptops closed, name stickers on their shirts; clean wall area above for the headline.",
    "LAYOUT: photo of a laptop on a desk showing a personal website with a portfolio grid and the name area blurred, morning light; vast calm wall for the headline; button as a white pill.",
  ],
  "swiss-editorial": [
    "LAYOUT: orange top bar; the numeral huge left aligned; three checklist rows below with checkboxes, the first ticked in orange: 'Pruebas en local', 'Pruebas en CI', 'Revisión de código'.",
    "LAYOUT: two columns split by a thin rule: left column the numeral and headline, right column a list of three rows with checkboxes 'Claves', 'URLs', 'Permisos'; no top bar, orange accent bottom line instead.",
    "LAYOUT: headline at the bottom; top half a simple diagram drawn with thin black lines: a box 'v2' with an orange arrow curving back to a box 'v1'.",
    "LAYOUT: centered single big orange checkbox ticked, headline and body below it, button as a black rectangle with white text.",
  ],
  "data-editorial": [
    "LAYOUT: a horizontal timeline bar of 90 small squares, the first ones grey and the last ones filling with orange; monumental '90' as the number.",
    "LAYOUT: two big horizontal bars comparing 'Carrusel' (long, orange) vs 'Imagen única' (short, grey) with NO numbers, only the label 'Guardados' above the bars; headline above.",
    "LAYOUT: a large monumental '1:1' in orange with the small label 'un comentario, una respuesta', small speech-bubble icon, thin divider and the headline below.",
    "LAYOUT: a tiny line chart rising across the slide in thin black with an orange endpoint dot; headline above, button as an orange outlined rectangle.",
  ],
  "anatomy-grid": [
    "LAYOUT: a small white card with only one highlighted phrase in pastel blue 'Eres un editor de una revista de tecnología', a numbered label 1 connected by a thin line; numeral and headline at the top.",
    "LAYOUT: headline on the left; on the right a vertical card with one highlighted phrase in pastel yellow 'Resume este artículo en 5 puntos', label 2 connected by a thin line.",
    "LAYOUT: a mini table drawn on the white card (3 rows × 2 columns) with a pastel green highlight, label 3 connected by a line; headline at the bottom.",
    "LAYOUT: the full white card again but small, all four colour highlights visible, with a big tick drawn next to it; headline above, button as a blue pill.",
  ],
  "clay-editorial": [
    "LAYOUT: a clay speech bubble sculpture with a single short line inside, placed on the right; text on the left.",
    "LAYOUT: three clay pillars of different colours standing like columns of a little temple, headline at the top, body under the pillars.",
    "LAYOUT: a clay palette with three blobs of colour and a small clay brush, placed at the bottom left; headline top right.",
    "LAYOUT: a single clay building block being placed by a clay hand at the center; headline above, button as a terracotta pill.",
  ],
});
