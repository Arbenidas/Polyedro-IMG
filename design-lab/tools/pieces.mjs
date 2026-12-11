// Contenido de las 20 piezas y los 4 carruseles: receta + textos + imágenes.
import * as R from "./recipes.mjs";

const PHOTO = "Photorealistic studio product photograph, soft natural window light from the left, crisp true-to-life materials, subtle contact shadow removed.";
const CLAY = "Soft matte clay 3D sculpture, rounded tactile handmade forms, warm diffuse studio light, no gloss, palette of terracotta #E05A2B, warm cream and muted sage.";
const cut = (prompt, style = PHOTO) => ({ operation: "creative", transparent: true, aspectRatio: 1, prompt, style });
const plate = prompt => ({ operation: "carousel-art", role: "plate", kind: "photo", prompt });
const photoUpper = prompt => ({ operation: "creative", aspectRatio: 0.8, prompt: `${prompt}. Composition: the subject sits in the upper half of the frame; the lower 45% is calm, darker and uncluttered so a headline can sit on top`, style: "Editorial magazine photograph, natural light, rich film color, shallow depth of field." });

/* ---------- 20 piezas individuales ---------- */
export const SINGLES = [
  { id: "s01-leer-antes-del-movil", recipe: "photoTop", assets: { photo: plate("an open hardcover book and a handmade ceramic cup of tea on a wooden bedside table beside crumpled white linen, soft early-morning sunlight, plain warm cream plaster wall above") },
    p: { kicker: "Hábitos · Mañanas", title: "Lee 10 páginas\nantes de abrir\nel móvil", sub: "Empezar eligiendo tú qué entra en tu cabeza cambia el resto del día.", titleY: 176, size: 128 } },

  { id: "s02-regla-50-30-20", recipe: "bigNumber", assets: { cutout: cut("a single terracotta ceramic jar filled to the brim with gold and silver coins") },
    p: { theme: "bone", kicker: "Finanzas · Básicos", number: "50/30/20", numSize: 250, title: "La forma más simple de *repartir tu sueldo*", size: 84, titleY: 600, bars: [{ label: "Necesidades", value: "50 %", pct: 0.5, color: "#111111" }, { label: "Deseos", value: "30 %", pct: 0.3, color: "#8A857C" }, { label: "Ahorro e inversión", value: "20 %", pct: 0.2 }], note: "Ajústala a tu realidad: lo importante es que el ahorro salga primero.", cx: 690, cy: 470, cw: 340, ch: 340 } },

  { id: "s03-regla-2-minutos", recipe: "typeBehind", assets: { cutout: cut("a vintage chrome mechanical kitchen timer with an orange dial ring, seen slightly from above") },
    p: { theme: "paper", kicker: "Productividad · GTD", word: "2'", wordSize: 600, wordY: 128, cx: 290, cy: 470, cw: 500, ch: 540, title: "Si toma menos de *2 minutos*, hazlo ya.", sub: "La regla de David Allen evita que lo pequeño se acumule y te pese.", sticker: "(regla GTD)", sx: 700, sy: 250 } },

  { id: "s04-cafe-energia", recipe: "myth", assets: { cutout: cut("a steaming cup of black coffee in a chunky handmade mug with a saucer", CLAY) },
    p: { theme: "clay", kicker: "Cuerpo · Energía", myth: "El café te da energía", strikeY: 296, strikeW: 620, fact: "Solo tapa la señal de *cansancio*", size: 100, factW: 7, note: "La cafeína bloquea la adenosina; cuando el efecto pasa, el cansancio sigue ahí.", cx: 600, cy: 470, cw: 440, ch: 440 } },

  { id: "s05-antes-de-pedir-a-la-ia", recipe: "checklist", assets: { cutout: cut("a polished brass hotel service call bell on a round black base") },
    p: { kicker: "IA · Prompts", title: "Antes de pedirle algo a la *IA*", items: ["Dile para quién es el resultado", "Dale un ejemplo de lo que esperas", "Pide el formato exacto: tabla, lista, 100 palabras", "Pídele que te pregunte lo que le falte"], cx: 720, cy: 130, cw: 300, ch: 300 } },

  { id: "s06-mano-vs-portatil", recipe: "split", assets: { left: cut("an open spiral notebook with handwritten-looking scribbles (no legible words) and a black fountain pen resting on it"), right: cut("a slim silver laptop half open, screen dark") },
    p: { theme: "paper", title: "¿Dónde aprendes *más*?", left: { label: "A mano", img: "left", title: "Resumes con tus palabras", text: "Escribir más lento te obliga a elegir lo importante.", rot: -4 }, right: { label: "Portátil", img: "right", title: "Copias casi literal", text: "Teclear rápido invita a transcribir sin procesar.", rot: 4 } } },

  { id: "s07-anatomia-email", recipe: "anatomy", assets: { cutout: cut("a kraft paper envelope, slightly open, with a folded cream letter peeking out, no writing") },
    p: { theme: "paper", title: "Anatomía de un email que *sí* se responde", cx: 300, cy: 520, cw: 480, ch: 480, callouts: [
      { side: "left", y: 420, label: "Asunto", text: "Qué necesitas y para cuándo.", ax: 430, ay: 640 },
      { side: "right", y: 520, label: "Primera línea", text: "La petición arriba, no al final.", ax: 640, ay: 700 },
      { side: "left", y: 820, label: "Contexto", text: "Solo lo que hace falta para decidir.", ax: 420, ay: 860 },
      { side: "right", y: 960, label: "Cierre", text: "Un siguiente paso fácil de aceptar.", ax: 650, ay: 900 }] } },

  { id: "s08-lo-simple-escala", recipe: "quote", assets: { cutout: cut("three smooth river stones balanced on top of each other, grey and warm beige") },
    p: { theme: "cobalt", kicker: "Diseño · Producto", quote: "Lo simple escala.\nLo complicado *se rompe*.", by: "Principio de diseño de sistemas", cx: 660, cy: 820, cw: 380, ch: 380, crot: 0 } },

  { id: "s09-decir-que-no", recipe: "steps", assets: { cutout: cut("a short section of white wooden picket fence, three pickets, standing upright") },
    p: { theme: "sage", kicker: "Relaciones · Límites", title: "Cómo decir que *no* sin culpa", steps: [{ title: "Agradece", text: "Reconoce que pensaron en ti." }, { title: "Sé claro", text: "«Esta vez no puedo», sin excusas largas." }, { title: "Ofrece otra vía", text: "Propón otra fecha u otra persona, si quieres." }] } },

  { id: "s10-canciones-vs-contrasenas", recipe: "question", assets: { cutout: cut("a vintage transparent orange audio cassette tape, blank label, tape visible inside") },
    p: { theme: "butter", kicker: "Mente · Memoria", question: "¿Por qué recuerdas canciones de hace 15 años y *no tu contraseña*?", size: 104, sub: "Ritmo y melodía empaquetan la información en bloques fáciles de guardar.", cx: 470, cy: 720, cw: 640, ch: 640, crot: -12 } },

  { id: "s11-disena-tu-espacio", recipe: "photoBottom", assets: { photo: photoUpper("a bright minimalist kitchen counter with a handmade ceramic bowl of oranges and green apples, a glass of water beside it, soft morning light from a window") },
    p: { kicker: "Hábitos · Entorno", title: "Diseña tu espacio, no tu *fuerza de voluntad*", sub: "Fruta a la vista y el móvil en otra habitación: ya ganaste la mitad." } },

  { id: "s12-reunion-8-personas", recipe: "bigNumber", assets: { cutout: cut("a tall slightly wobbly vertical stack of exactly eight (8) white ceramic espresso cups, count them: eight cups") },
    p: { theme: "paper", kicker: "Trabajo · Reuniones", number: "8 h", numSize: 440, title: "Eso cuesta una reunión de 1 hora con *8 personas*", size: 92, titleY: 680, titleH: 380, note: "Antes de convocar, pregúntate: ¿esto podría ser un mensaje?", cx: 700, cy: 300, cw: 330, ch: 560, crot: 0 } },

  { id: "s13-plantas-aire", recipe: "myth", assets: { cutout: cut("a snake plant (sansevieria) in a matte white ceramic pot") },
    p: { theme: "blush", kicker: "Ciencia · Mitos", myth: "Una planta limpia el aire de tu oficina", strikeY: 306, strikeW: 860, size: 70, factW: 7, fact: "Harían falta *cientos por m²* para igualar a la ventilación", note: "Cummings y Waring (2019) revisaron los estudios. Eso sí: las plantas mejoran el ánimo.", cx: 640, cy: 560, cw: 400, ch: 520, crot: 0 } },

  { id: "s14-menos-pero-mejor", recipe: "poster", assets: { cutout: cut("a minimalist white 1960s-style portable transistor radio with a perforated metal speaker grid and one round dial, no logos or text") },
    p: { theme: "ink", kicker: "Diseño · Dieter Rams", word: "Menos,\npero\n*mejor.*", size: 250, sub: "El lema que resume sus 10 principios: quitar hasta que solo quede lo esencial.", cx: 640, cy: 800, cw: 380, ch: 300, crot: -6 } },

  { id: "s15-tecnica-feynman", recipe: "poster", assets: { cutout: cut("a small stack of plain colorful wooden toy building blocks, red, yellow, blue, no letters") },
    p: { theme: "bone", kicker: "Aprender · Técnica Feynman", word: "Si no puedes explicarlo *simple*, aún no lo entiendes.", font: "'Fraunces'", weight: 400, size: 140, lh: 0.98, tracking: -0.035, wordY: 190, wordH: 640, sub: "Explica, detecta dónde te trabas, vuelve a la fuente y simplifica.", cx: 620, cy: 740, cw: 400, ch: 400, crot: 6 } },

  { id: "s16-atajos-teclado", recipe: "checklist", assets: { cutout: cut("a single blank orange mechanical keyboard keycap, no symbol, seen at an angle") },
    p: { kicker: "Herramientas · Atajos", title: "5 atajos que te *devuelven horas*", size: 96, items: ["⌘/Ctrl + Shift + T  — reabre la pestaña cerrada", "⌘/Ctrl + L  — salta a la barra de direcciones", "⌘/Ctrl + F  — busca dentro de la página", "⌥/Ctrl + ← →  — avanza palabra por palabra", "⌘/Ctrl + Shift + Z  — rehace lo deshecho"], cx: 760, cy: 150, cw: 260, ch: 260, crot: -10 } },

  { id: "s17-cocina-una-vez", recipe: "photoTop", assets: { photo: plate("three glass meal-prep containers with roasted vegetables, chickpeas and rice on a light linen tablecloth, soft daylight, plain pale sage green wall above") },
    p: { kicker: "Cocina · Batch cooking", title: "Cocina una vez,\ncome *tres días*", sub: "Una base de legumbre, cereal y verdura asada se convierte en tres platos distintos.", titleY: 200, size: 136, accent: "#F7DF64" } },

  { id: "s18-viaja-con-mochila", recipe: "photoBottom", assets: { photo: photoUpper("a single olive green canvas backpack resting on an empty train seat by the window, blurred countryside outside, golden hour light") },
    p: { kicker: "Viajes · Ligero", title: "Viaja con *una sola* mochila", size: 132, sub: "Si cabe bajo el asiento, no esperas maletas ni pagas extra." } },

  { id: "s19-habito-66-dias", recipe: "bigNumber", assets: { cutout: cut("a small glass jar with soil and a single fresh green sprout with two leaves") },
    p: { theme: "sage", kicker: "Hábitos · Ciencia", number: "66", numSize: 460, title: "días tarda, de media, en automatizarse un hábito. *No 21.*", size: 84, titleY: 660, titleH: 360, note: "Lally et al. (UCL, 2009): rango de 18 a 254 días. Saltarte un día no lo arruina.", cx: 620, cy: 170, cw: 400, ch: 440, crot: 0 } },

  { id: "s20-regla-20-20-20", recipe: "typeBehind", assets: { cutout: cut("a pair of round tortoiseshell eyeglasses, folded, seen from the front at a slight angle") },
    p: { theme: "cobalt", kicker: "Salud · Pantallas", word: "20", wordSize: 620, wordY: 120, wordColor: "#FFD84A", cx: 120, cy: 360, cw: 840, ch: 620, title: "Cada *20 min*, mira a 6 m durante 20 s", sub: "La pausa que recomienda la Academia Americana de Oftalmología.", size: 70 } },
];

/* ---------- 4 carruseles de 4 láminas ---------- */
const cover = (p) => [...R.typeBehind({ ...p, noHead: true }), ...R.chrome(R.THEMES[p.theme], { i: 0, n: 4, label: p.label }), R.swipe(R.THEMES[p.theme], "Desliza →", 1200 - 0, R.col(8) + 40)];

export const CAROUSELS = [
  { id: "c1-feedback-sbi", assets: { plane: cut("a folded orange paper airplane, crisp creases, in flight angle") },
    slides: [
      () => cover({ theme: "paper", label: "Feedback", word: "SBI", wordSize: 400, wordY: 190, cx: 260, cy: 420, cw: 600, ch: 520, crot: -8, cutout: "plane", title: "Da feedback sin que *suene a ataque*", sub: "Un modelo de 3 pasos del Center for Creative Leadership.", size: 70 }),
      () => R.slideContent({ theme: "paper", i: 1, n: 4, label: "Feedback", big: "S", title: "Situación: *cuándo y dónde*", doc: { bubble: true, label: "Dilo así", text: "«En la demo del martes, ==cuando presentaste los precios==…»", y: 740, h: 220, cols: 10, size: 40 }, card: "Un momento concreto. Nada de «siempre» ni «nunca».", cutout: "plane", cx: 640, cy: 330, cw: 380, ch: 340, crot: -20, sticker: "(paso 1)", sx: 280, sy: 230 }),
      () => R.slideContent({ theme: "paper", i: 2, n: 4, label: "Feedback", big: "B+I", title: "Comportamiento e *impacto*", doc: { bubble: true, label: "Dilo así", text: "«…==saltaste tres diapositivas== y el cliente ==se perdió en la parte de precios==.»", y: 690, h: 290, cols: 11, size: 42 }, card: "Lo que viste + su efecto. No lo que crees que pensaba.", cutout: "plane", cx: 720, cy: 170, cw: 280, ch: 240, crot: 10, titleCols: 9 }),
      () => R.slideEnd({ theme: "paper", i: 3, n: 4, label: "Feedback", title: "Situación, comportamiento, impacto. *Y luego, escucha.*", size: 88, recap: ["S · cuándo y dónde", "B · qué pasó (hechos)", "I · qué efecto tuvo"], cutout: "plane", cx: 620, cy: 560, cw: 380, ch: 340, crot: 14, cta: "Envíaselo a quien *lidera un equipo*" }),
    ] },

  { id: "c2-interes-compuesto", assets: { seed: cut("a single seed cracking open with a tiny green sprout on a small mound of soil", CLAY), sprout: cut("a young sapling with four leaves growing from a small mound of soil", CLAY), tree: cut("a small round leafy tree on a small mound of soil", CLAY), bigtree: cut("a big lush round tree with a thick trunk and a few small orange fruits, on a mound of soil", CLAY) },
    slides: [
      () => cover({ theme: "clay", label: "Dinero", word: "7 %", wordSize: 400, wordY: 180, cx: 300, cy: 470, cw: 480, ch: 520, cutout: "seed", title: "El interés compuesto, explicado con *una semilla*", sub: "Ejemplo ilustrativo, no es una recomendación de inversión.", size: 70 }),
      () => R.slideContent({ theme: "clay", i: 1, n: 4, label: "Dinero", big: "Año 1", title: "Ganas sobre lo que *ya ganaste*", text: "El 7 % del año 2 se calcula sobre 107 €, no sobre 100.", textY: 760, textCols: 11, bars: [{ v: 100, label: "100 €", x: "Hoy" }, { v: 107, label: "107 €", x: "Año 1" }, { v: 114.49, label: "114,49 €", x: "Año 2" }], barsTop: 980, barsBase: 1180, cutout: "sprout", cx: 640, cy: 760, cw: 400, ch: 420 }),
      () => R.slideContent({ theme: "clay", i: 2, n: 4, label: "Dinero", big: "×2", title: "El tiempo hace el *trabajo pesado*", text: "Al 7 % se duplica cada ~10 años. Regla del 72: 72 ÷ 7 ≈ 10.", textY: 760, textCols: 11, bars: [{ v: 100, label: "100 €", x: "Hoy" }, { v: 197, label: "197 €", x: "10 años" }, { v: 387, label: "387 €", x: "20 años" }], barsTop: 960, barsBase: 1180, cutout: "tree", cx: 600, cy: 640, cw: 460, ch: 560 }),
      () => R.slideEnd({ theme: "clay", i: 3, n: 4, label: "Dinero", title: "Empezar pronto vale más que empezar *con mucho*.", size: 92, recap: ["Interés sobre interés", "Tiempo > cantidad", "Regla del 72"], cutout: "bigtree", cx: 560, cy: 470, cw: 480, ch: 560, cta: "Guárdalo para tu *próxima nómina*" }),
    ] },

  { id: "c3-prompt-preciso", assets: { pencil: cut("a single long sharpened orange wooden pencil with a pink eraser, lying diagonally") },
    slides: [
      () => [...R.checklist({ kicker: "IA · Prompts", title: "Tu prompt no es malo: *le falta contexto*", size: 100, items: ["Para quién es", "Qué formato y extensión", "Un ejemplo de lo que esperas", "Qué evitar"], cutout: "pencil", cx: 690, cy: 120, cw: 340, ch: 340, crot: -30, footer: "Desliza para ver el antes y después →" }).filter(l => l.text !== "Polyedro"), ...R.chrome(R.THEMES.swiss, { i: 0, n: 4, label: "Prompts" }).slice(0, 2)],
      () => R.slideContent({ theme: "swiss", i: 1, n: 4, label: "Prompts", big: "Antes", gridLines: true, title: "Pedido *vago*", doc: { label: "Prompt", text: "Escribe un post sobre productividad.", y: 580, h: 300, size: 48, font: "'Space Mono'", weight: 400 }, text: "La IA tiene que adivinar público, tono y formato.", textY: 930, card: "Resultado: genérico, como todos los demás.", cutout: "pencil", cx: 700, cy: 470, cw: 300, ch: 300, crot: 50, cz: 6 }),
      () => R.slideContent({ theme: "swiss", i: 2, n: 4, label: "Prompts", big: "Después", gridLines: true, title: "Pedido *preciso*", size: 84, doc: { label: "Prompt", text: "Post de LinkedIn para ==jefes de equipo nuevos==, ==tono cercano==, ==120 palabras==, ==un ejemplo real== y ==una pregunta al final==.", y: 580, h: 380, size: 36, font: "'Space Mono'", weight: 400 }, card: "Resultado: algo que *sí publicarías*.", cutout: "pencil", cx: 720, cy: 400, cw: 300, ch: 300, crot: -50, cz: 6 }),
      () => R.slideEnd({ theme: "swiss", i: 3, n: 4, label: "Prompts", title: "La fórmula de *4 piezas*", recap: ["1 · Para quién", "2 · Formato y extensión", "3 · Un ejemplo", "4 · Qué evitar"], cutout: "pencil", cx: 620, cy: 520, cw: 380, ch: 380, crot: -40, cta: "Guárdalo y *úsalo hoy*" }),
    ] },

  { id: "c4-pomodoro", assets: { timer: cut("a classic red tomato-shaped kitchen timer with a green stem, numbers replaced by plain tick marks") },
    slides: [
      () => cover({ theme: "ink", label: "Foco", word: "25", wordSize: 600, wordY: 130, cx: 290, cy: 500, cw: 500, ch: 520, cutout: "timer", title: "La técnica Pomodoro, lista para *hoy*", sub: "Francesco Cirillo la creó con un temporizador de cocina.", size: 72 }),
      () => R.slideContent({ theme: "ink", i: 1, n: 4, label: "Foco", big: "25'", title: "Trabaja 25 minutos en *una sola cosa*", text: "Sin pestañas ni avisos. Si aparece otra idea, anótala y sigue.", textCols: 5, ring: { cx: 800, cy: 930, r: 190, of: 25 }, cutout: "timer", cx: 660, cy: 800, cw: 280, ch: 270, crot: 8 }),
      () => R.slideContent({ theme: "ink", i: 2, n: 4, label: "Foco", big: "5'", title: "Descansa 5 minutos *de verdad*", text: "Levántate, mira lejos, bebe agua. Nada de redes.", textCols: 5, ring: { cx: 800, cy: 840, r: 160, of: 5 }, card: "Cada 4 pomodoros: pausa larga de 15–30 min.", cutout: "timer", cx: 685, cy: 730, cw: 230, ch: 220, crot: -12 }),
      () => R.slideEnd({ theme: "ink", i: 3, n: 4, label: "Foco", title: "Lo que no se mide, *se estira*.", recap: ["25 min de foco", "5 min de pausa", "4 rondas → pausa larga"], cutout: "timer", cx: 620, cy: 520, cw: 380, ch: 380, crot: 8, cta: "Prueba *un pomodoro* ahora" }),
    ] },
];
