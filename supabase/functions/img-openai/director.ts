// La IA en dos papeles: investigadora (brief con datos y referencias) y
// directora de arte (concepto, paleta, tipografía y composición libre de cada
// lámina, capa por capa). No hay recetas: la web solo traduce las capas a
// píxeles, mide el texto y protege el contraste.

import { p, publishedCustomStyle, type PromptDef, type PromptOverrides } from "./prompts.ts";

/** Fuentes que la web sabe cargar (locales o de Google Fonts). */
export const FONTS = [
  "Inter Tight", "Inter", "Space Grotesk Variable", "Anton", "Instrument Serif", "Merriweather", "Caveat", "Share Tech Mono",
  "Playfair Display", "Bebas Neue", "DM Serif Display", "Syne", "Archivo Black", "Fraunces", "Unbounded", "Sora",
  "Bricolage Grotesque", "Space Mono", "Oswald", "Big Shoulders Display", "Manrope", "Libre Caslon Text",
] as const;
export const ICONS = ["phone", "laptop", "browser", "server", "database", "cloud", "api", "route", "code", "terminal", "ai", "agent", "brain", "tool", "file", "folder", "search", "calendar", "mail", "chat", "user", "users", "key", "lock", "shield", "settings", "workflow", "network", "layers", "package", "puzzle", "rocket", "zap", "clock", "chart", "trend", "target", "idea", "alert", "check", "cross", "bookmark", "globe", "cursor", "send", "repeat", "branch", "book"];
const MAX_IMAGES = { carousel: 10, single: 3 };

/** Direcciones de referencia: se sortean dos por pieza para empujar a la IA a no repetirse. */
export const INSPIRATION = [
  "portada de revista editorial con fotografía protagonista y tipografía serif enorme",
  "estilo suizo: retícula estricta, sans grotesca, mucho espacio en blanco y un solo color de acento",
  "zine brutalista: bloques de color planos, tipografía condensada gigante, etiquetas tipo cinta",
  "periodismo de datos: cifras enormes, gráficos simples con formas, notas al margen",
  "minimalismo japonés: composición asimétrica, calma, un objeto aislado, mucho aire",
  "cine noir: contraluz, sombras profundas, titulares finos de alto contraste",
  "collage de papel recortado con objetos recortados superpuestos y texturas",
  "Bauhaus: formas geométricas primarias que encuadran el texto",
  "producto premium: objeto recortado en estudio, fondo degradado suave, specs como etiquetas",
  "retro-futurismo: degradados, cromados sutiles, tipografía display redondeada",
  "infografía técnica: íconos, flechas y nodos que explican cómo funciona algo",
  "póster tipográfico: la palabra clave como imagen, superposiciones y rotaciones",
  "fotografía documental cálida con textos en paneles semitransparentes",
  "ilustración plana editorial con paleta reducida y personajes",
];

export type Palette = { primary: string; secondary: string; tertiary: string; background?: string };
export type Approach = "editorial" | "full-ai";

export const VISUAL_ARCHETYPES: Record<string, string> = {
  "desk-collage": "Desk Collage (Tapete de Corte + Recortes Cenitales): fondo textura real `cutting-mat-green` (tapete verde bosque #3F6A3C con cuadrícula blanca), 2–4 recortes fotográficos cenitales (`cutout` con sombra de estudio) colocados en los bordes (objetos físicos del tema: teclado, auriculares, cámara, herramientas), titulares divididos en tiras de papel recortadas y rotadas (`paper-strip` en marrón #6B442A, amarillo #F2DF3A y blanco #FFFFFF con tipografía grotesca bold apretada), detalles SVG de marcos de selección punteados, estrellitas de papel y pequeños badges UI retro. Acabado `film-grain`.",
  "zine-process": "Zine & Process (Foto Editorial Cálida + Doodles + Serif Gigante): fondo fotográfico real cálido/documental (`background.type = 'image'`), titular superior e inferior en serif editorial monumental con contorno grueso tipo sticker (`sticker-text` en crema #F5F0E4 con contorno azul cobalto #1D4ED8 o viceversa), 1–2 notas adhesivas amarillas con cinta (`sticky-note` con `tape: true`), doodles SVG dibujados a mano (estrellas, flechas curvas, subrayados de marcador amarillo/blanco) y acabado `film-grain` sobre toda la lámina.",
  "retro-postit": "Retro & Post-its (Objeto Protagonista + Notas Manuscritas): fondo fotográfico o escena limpia con un objeto retro/físico central protagonista (monitor CRT, libreta, equipo analógico), titular limpio y directo en el centro rodeado por un óvalo dibujado a mano en SVG naranja/amarillo, y 3–4 notas adhesivas (`sticky-note` en verde menta, azul cielo, rosa coral con letra manuscrita Caveat y sombras de contacto realistas) pegadas alrededor con datos clave.",
  "mixed-media": "Mixed Media (Recortes B&N Halftone + Bloques de Color + Marcador): fondo en color vibrante con textura de papel (rojo-naranja #E84A27, amarillo #F7DF34 o tapete verde), recortes fotográficos en blanco y negro de alto contraste (`imageFilter: 'halftone-bw'` o `'bw-contrast'`), starbursts y trazos zig-zag de marcador resaltador en SVG (`blendMode: 'multiply'` o detrás del texto), titulares en tiras blancas apiladas (`paper-strip`) con texto negro grotesco muy apretado (`tracking: -40`) y acabado `folded-poster`.",
  "swiss-grid": "Swiss Grid (Estilo Suizo Internacional): fondo papel hueso/crema (`paper-cream-grain`), retícula matemática visible dibujada con líneas finas SVG, tipografía grotesca monumental en negro #141413 y rojo bermellón #E63B1F con tracking negativo apretado que interactúa asimétricamente con 1 recorte fotográfico limpio en B&N (`imageFilter: 'bw-contrast'`, sin desorden) y micro-etiquetas alineadas a la retícula. Acabado `folded-poster`.",
  "maximalism": "Maximalism (Collage Papel Rasgado + Multiply + Rayones): composición rica en capas con recortes de papel rasgado en SVG, recorte fotográfico protagonista en B&N alto contraste (`bw-contrast`) cruzado por bloques de color en `blendMode: 'multiply'`, rayones expresivos de marcador neón/negro dibujados en SVG por encima de la foto, y titular en tiras de alto contraste (`paper-strip` / `sticker-text`). Acabado `film-grain`.",
  "fluid-editorial": "Fluid Editorial (Máscaras Orgánicas Fluidas + Minimalismo): fondo papel blanco hueso (#F6F4EF) con mucho aire, fotografía editorial recortada mediante una máscara orgánica fluida/metaball (`maskSvg` en capa `image`), combinada con tipografía grotesca negra ultra limpia, contraste fuerte, y micro-bloques editoriales en los márgenes. Acabado `paper-cream-grain`.",
  "naive-imperfect": "Naive / Risograph (Ilustración Imperfecta a Mano + Riso): fondo papel crema algodón (`paper-cream-grain`), ilustración protagonista en estilo crayón/tinta ingenua (`illustration` en azul cobalto #2563EB, rojo bermellón #E84A27 y amarillo #F7DF34), doodles SVG a mano (caritas, flores, garabatos orgánicos), titular grotesco condensado en negro con tracking negativo (`-50`) y acabado `film-grain`.",
  "desk-photo": "Setup Real (Foto Auténtica de Escritorio + Texto Mínimo): fotografía real tipo móvil de un escritorio ordenado junto a una ventana con cortinas blancas translúcidas, luz diurna difusa, objetos mate negro y grafito, tapete de fieltro, plantas y pantalla encendida; la foto es la protagonista y cambia de encuadre en cada lámina (plano general, detalle cenital, bajo la mesa). Tipografía grotesca moderna pequeña en blanco o casi negro colocada sobre zonas tranquilas (cortina, pared, tapete) con contraste fuerte y como mucho una etiqueta redondeada. Acabado `none`.",
  "web-card": "Web Card (Tarjeta de Recomendación + Captura): fondo rosa palo muy claro (#FBF5F4), fila superior de tres micro-etiquetas en mayúsculas espaciadas, titular serif editorial enorme de alto contraste en marrón casi negro (#2A1E1A), párrafo breve centrado en sans geométrica, barra de búsqueda tipo píldora con la URL y una lupa, captura nítida de la web o herramienta dentro de un monitor blanco minimalista y 1–2 burbujas lila (#EFE4FA) con asterisco negro que señalan partes de la captura. Plano, aireado, estilo Pinterest.",
  "paper-folder": "Paper Folder (Carpeta de Papel + Escritorio de Estudio): carpeta manila crema con papeles fotografiada sobre un escritorio real (portátil, tablero perforado, libro abierto) con luz de día suave; el texto va IMPRESO sobre el papel en serif elegante negra de interlineado apretado, subtítulo en serif cursiva granate (#7A1F1F), estrella y destellos dibujados a mano, flecha en círculo, clip en la esquina y pequeños recortes reales (despertador, tableta) montados en los bordes. Las láminas interiores cambian de soporte (hoja suelta, agenda, ficha, pizarra) sin repetir la carpeta.",
  "composition-guide": "Photo Guide (Flat-Lay Luminoso + Guías Punteadas): fotografía cenital de producto sobre mesa blanca o gris muy claro con luz de ventana y props cotidianos limpios (vaso, tableta, libreta, gafas); líneas guía BLANCAS discontinuas dibujadas sobre la foto mostrando la composición (cruz central, diagonal, triángulo, Z, marco), anotaciones pequeñas tipo manuscrito en blanco y una etiqueta negra redondeada con texto blanco que nombra la composición. Tutorial sereno estilo Xiaohongshu, mucha luz.",
  "sticker-desk": "Sticker Desk (Foto Cenital + Contorno Sticker + Lettering): foto cenital cálida de un escritorio de madera con sol de tarde y sombras de hojas (portátil, libreta, café con hielo); los objetos protagonistas llevan un contorno GRUESO BLANCO troquelado tipo sticker; titular en lettering redondeado a mano en amarillo pastel (#FFF3A6) y blanco con una palabra pequeña en script, subrayado ondulado blanco y marcas de movimiento junto a los objetos. Divertido, casual, creador Gen-Z.",
  "editorial-paper": "Editorial Papel (Revista Moderna): papel crema cálido texturizado (#F5F2EB) con grano fino de impresión, tinta carbón (#161514), acento naranja editorial (#E85527), stickers amarillos rotados -3° (#F7DF64), tarjetas blancas con borde fino limpio (#161514 / #D8D3C8) y recortes fotográficos de objetos físicos reales con sombra natural. Estética táctil, humana y de revista.",
  "photo-editorial": "Foto Editorial + Aire Superior (Kinfolk / Revista): fotografía cinematográfica real con luz natural y 60% de espacio negativo superior limpio (cielo, pared o fondo desenfocado) + scrim suave de lectura, titular display blanco monumental centrado o alineado en la zona despejada y subtítulo breve abajo.",
  "swiss-editorial": "Estilo Suizo / Checklist: fondo blanco puro (#FFFFFF), barra superior o acento en naranja internacional (#FF4F00), retícula matemática estricta de 8pt, tipografía grotesca negra alineada a la izquierda en bandera, filas separadas por filetes finos con checkboxes limpios y amplio espacio en blanco.",
  "data-editorial": "Periodismo de Datos: fondo papel hueso (#F7F5F0), etiqueta técnica monoespaciada arriba, cifra monumental ultranegra con acento naranja (#E85527), barra visual simple de proporción, línea divisora fina y conclusión accionable breve con fuente discreta.",
  "anatomy-grid": "Anatomía Técnica: fondo papel técnico crema con cuadrícula milimetrada muy sutil (#F6F4EE), una tarjeta blanca central elevada con frases resaltadas en 3–4 colores pastel limpios y etiquetas numeradas alrededor conectadas con líneas finas y puntos precisos.",
  "clay-editorial": "3D Clay Cálido: fondo crema mate cálido (#FAF4EA), ilustración protagonista en escultura 3D arcilla mate (táctil, redondeada, luz suave de estudio, sin brillo plástico ni neón), tipografía oscura cálida (#231B15) con acento terracota (#E05A2B).",
};

export const DESIGN_HARMONY_RULES = `PRINCIPIOS DE ARMONÍA Y DISEÑO PROFESIONAL (OBLIGATORIOS):
- CERO ESTÉTICA "IA GENÉRICA": PROHIBIDO usar fondos oscuros con neón cian/morado, glassmorphism brillante, robotitos de IA, cerebros luminosos, hologramas o destellos futuristas cliché. El diseño debe parecer hecho a mano por un estudio de diseño gráfico humano (táctil, editorial, impreso, limpio, con carácter).
- REGLA 60-30-10 Y CONTRASTE WCAG: 60% fondo neutro respirable (papel crema #F5F2EB, hueso #F7F5F0 o blanco #FFFFFF), 30% tinta/estructura (#161514 y tarjetas blancas con borde sutil), 10% un único color acento (#E85527 o #FF4F00) + opcional sticker amarillo (#F7DF64) para el dato clave o CTA. Contraste ≥ 4.5:1 incluso en escala de grises.
- UNA SOLA IDEA POR LÁMINA (Ley de Miller): máximo 3–4 bloques o viñetas por lámina (4–8 palabras cada una). Si necesitas "y" para explicar la lámina, simplifica. Cero muros de texto.
- JERARQUÍA Y EFECTO VON RESTORFF: un único protagonista dominante por lámina (titular gigante, cifra monumental u objeto fotográfico real); el resto sobrio y alineado a la izquierda en bandera (salvo portadas/citas cortas).
- REGLA DE RELEVANCIA (CRÍTICA): el visual de cada lámina representa el contenido concreto de ESA lámina y se entiende en 1 segundo. Muestra la cosa real del tema (la interfaz, la pantalla, el código, el dispositivo, el documento, el perfil o la herramienta de la que se habla) o un esquema sencillo rotulado con palabras del propio texto. Usa metáfora solo si se entiende al instante y está claramente ligada al tema; nunca objetos decorativos sin relación (p. ej. una brocha para hablar de CSS o un teléfono antiguo para hablar de internet). Cada lámina lleva un visual distinto; el visual no repite el titular como texto. Ningún objeto roza los bordes por accidente: o aire generoso o recorte intencional.
- COMPARATIVAS HONESTAS: usa ✗/✓ solo si una opción es realmente un error; si ambas opciones son válidas, marca las tarjetas con «A» y «B» (o un icono del concepto) y da el acento a una sola.
- LUZ DE PÁGINA UNIFORME: el fondo de la lámina va igual de iluminado de borde a borde (sin viñetas, humo, esquinas oscuras ni bordes quemados); el «mood» fotográfico (sombras, luz lateral) se aplica solo al objeto fotografiado.
- RETÍCULA 8PT Y ZONAS SEGURAS 2026: margen lateral generoso (≥ 72 px / 7% a cada lado) para sobrevivir al recorte 3:4 del perfil de Instagram sin cortar texto.`;

export const FULL_AI_RULES_ORIGINAL = `REGLAS PARA CADA "prompt" DE LÁMINA (EN INGLÉS, citando el texto visible en ESPAÑOL exacto entre comillas):
1. ZONAS SEGURAS (OBLIGATORIO): La imagen se genera en 2:3 pero se recorta al centro a 4:5 (1080×1350) y en el perfil de Instagram se recorta 33.75 px por lado (3:4). Mantén TODO el texto, titulares, tarjetas, etiquetas y CTA estrictamente dentro del 72% vertical central (14% de fondo limpio arriba y 14% abajo sin texto ni botones) y con al menos 8% de margen libre a izquierda y derecha.
2. COHESIÓN TOTAL EN LA "styleBible": Define en inglés el material exacto del fondo (p. ej. warm off-white textured paper #F5F2EB with subtle print grain o crisp bone-white #F7F5F0), la familia tipográfica (bold condensed grotesque charcoal #161514 + editorial orange #E85527 / #FF4F00), una barra superior sutil de progreso que avanza de la lámina 1 a la 5 + etiqueta «01 / TEMA» izquierda y, a la derecha, el nombre real de la marca si la idea lo da (si no, nada), tarjetas blancas con borde fino, stickers amarillos rotados -3° y UN SOLO objeto físico real fotográfico (p. ej. enchufe industrial naranja, reloj de arena, regla metálica, globo terráqueo) que evolucione a lo largo de las láminas (portada → detalle/comparativa) con luz natural y sombra suave.
3. Describe de arriba a abajo la composición exacta citando entre comillas cada texto en español (ortografía, tildes y signos ¿ ¡ exactos). Máximo 25–30 palabras visibles por lámina para legibilidad móvil al 33%.
4. Nunca menciones la investigación ni incluyas URLs en la lámina. Usa solo datos del brief.`;

export const RESEARCH_PROMPT_ORIGINAL = `Eres investigadora para Polyedro IMG. Investiga en la web la idea que te dan (fuentes fiables y actuales) y escribe un BRIEF en español para un equipo de diseño que hará un carrusel de redes sociales.
Incluye, en este orden y sin relleno:
1. Ángulo: qué historia contar y por qué le importa a alguien que empieza.
2. Hechos clave: 6–12 datos concretos y verificables (cifras, fechas, especificaciones, pasos, diferencias), cada uno con su fuente entre paréntesis.
3. Si es una comparación: tabla mental de diferencias reales (precio, specs, para quién conviene cada opción).
4. Si es "cómo funciona": el mecanismo explicado en pasos o piezas que se puedan dibujar como diagrama.
5. Referencias visuales: objetos, lugares, texturas, colores y estéticas que la gente asocia a este tema (y por qué), para que el diseño hable el mismo idioma que el tema.
6. Errores o mitos frecuentes, si aplica.`;

export const EDITORIAL_QUALITY_RULES_ORIGINAL = `REGLAS DE CALIDAD (ESTILO REVISTA EDITORIAL — CRÍTICO):
- Nada de diagramas genéricos de PowerPoint (cajitas grises, íconos de línea sueltos). Si el tema es técnico, el protagonista es reconocible del tema (navegador, terminal, servidor, código, dispositivo, interfaz) tratado con calidad editorial: recorte fotográfico nítido con sombra, pantalla real o un esquema diseñado en el estilo con pocas piezas rotuladas con palabras del texto. Tipografía display enorme.
- Estética de revista moderna (referencia: papel crema cálido #F5F2EB con tinta #161514 y acento naranja #E85527, o grafito oscuro #161514 con blanco cálido #F5F2EB): mucho aire, retícula limpia, un solo protagonista visual grande (min. 45% del ancho del lienzo).
- Portada: etiqueta superior pequeña («01 / CATEGORÍA»), pill de marca en esquina superior derecha, titular DISPLAY enorme (110–155 px, 2–5 palabras, 1 palabra destacada con highlightColor), opcional 1 pill rotado -3° tipo «(en 60 segundos)», subtítulo breve y un recorte fotográfico protagonista grande abajo.
- Texto corto y potente: máx. 25 palabras por lámina (salvo la última). Nada de párrafos. Nunca hables de la investigación ni de fuentes en las láminas.
- El texto vive en el espacio negativo del fondo o sobre un panel; nunca sobre la zona cargada de una foto.
- Las imágenes cutout se ven completas: dales caja generosa (w: 48–76, h: 32–46) y no las encierres dentro de círculos ni cajas pequeñas.
- Cada lámina tiene al menos una imagen protagonista (cutout grande o fondo fotográfico) o tipografía monumental con tarjetas limpias («card»).
- Datos solo si están en el brief.`;

export function fullAiDirectorPrompt(format: "carousel" | "single", palette?: Palette, style?: string, draft?: PromptOverrides): string {
  const count = format === "single"
    ? "UNA sola lámina de alto impacto que funcione sola (gancho de 5–8 palabras, un ancla visual dominante, conclusión accionable y pie discreto)."
    : "Exactamente 5 láminas (arco narrativo óptimo): Lámina 1 = Portada gancho (promesa concreta de 5–8 palabras, etiqueta superior tipo «01 / TEMA» + el nombre de la marca SOLO si la idea lo da (nunca inventes uno ni escribas «Polyedro»), sticker opcional rotado -3° y objeto físico/foto protagonista con aire). Láminas 2–4 = 1 sola idea por lámina alternando ritmo visual (ej. comparación 2 tarjetas lado a lado, pasos numerados 01/02/03, o cifra monumental). Lámina 5 = Síntesis / Checklist de 3 puntos + 1 único CTA en sticker o botón con la misma estética que la portada (Ley de Hick).";
  const resolvedStyle = style ? archetype(style, draft) : "";
  const chosenStyle = resolvedStyle
    ? `\nESTILO VISUAL OBLIGATORIO: ${resolvedStyle}`
    : style?.startsWith("propio:")
    ? `\nESTILO VISUAL OBLIGATORIO: el estilo propio de la persona, sacado de sus imágenes de referencia (${style.slice(7).trim()}). Reprodúcelo (fondo, tipografía, tratamiento de imagen, acentos y composición) con contenido nuevo; no uses ningún arquetipo predefinido. Las reglas de legibilidad, retícula y zonas seguras de arriba se mantienen.`
    : `\nESTILO VISUAL POR DEFECTO: Elige el arquetipo que mejor encaje con el tema entre estos ${Object.keys(VISUAL_ARCHETYPES).length} (prioriza Desk Collage, Swiss Grid, Mixed Media o Zine & Process según el tono):\n${Object.keys(VISUAL_ARCHETYPES).map((k, i) => `${i + 1}. ${archetype(k, draft)}`).join("\n")}`;
  const paletteHint = palette
    ? `\nPALETA OBLIGATORIA de la persona: principal ${palette.primary}, acento ${palette.secondary}, detalles ${palette.tertiary}${palette.background ? `, fondo ${palette.background}` : ""}. Aplícala bajo la regla 60-30-10.`
    : "";
  return `Eres directora de arte senior de un estudio editorial contemporáneo (Polyedro IMG). Con el BRIEF de investigación, diseñarás una publicación para Instagram y LinkedIn (4:5 vertical, 1080×1350) donde cada lámina será renderizada con estética de diseño gráfico humano de revista/estudio impreso — limpia, táctil, legible al 33% en pantalla móvil y con tipografía en español impecable.

${harmony(draft)}${chosenStyle}${paletteHint}

${count}

${p("director.full-ai-rules", FULL_AI_RULES_ORIGINAL, draft)}

Devuelve SOLO este objeto json:
{
  "title": "Título corto de la pieza en español",
  "hook": "Frase gancho breve para la descripción",
  "caption": "150–250 palabras educativas en español para el post (con atribuciones ahí)",
  "cta": "Llamada a la acción breve (una sola acción clara)",
  "concept": "Concepto visual unificador en español",
  "palette": {"background":"#F5F2EB","surface":"#FFFFFF","ink":"#161514","muted":"#6B665E","accent":"#E85527","accent2":"#F7DF64"},
  "styleBible": "Detailed English visual design system: exact warm paper/clean Swiss/editorial surface texture, typography hierarchy, strict 8pt grid spacing, 60-30-10 color palette, thin-bordered cards, tilted sticker style, and realistic physical studio photography or matte clay object treatment. Zero dark neon AI clichés.",
  "slides": [
    {"heading": "Título corto para la miniatura", "intent": "cover|comparison|steps|stat|summary", "prompt": "Detailed English layout and visual prompt quoting every exact Spanish text string to render verbatim inside the safe zone."}
  ]
}`;
}

export function fullAiDirection(raw: unknown, format: "carousel" | "single", sources: Array<{ title: string; url: string }>, palette?: Palette) {
  const r = obj(raw);
  const p = obj(r.palette);
  const background = hex(palette?.background ?? p.background, "#F5F2EB");
  let ink = hex(p.ink, "#161514");
  if (contrast(ink, background) < 4.5) ink = luminance(background) > 0.35 ? "#161514" : "#F8F7F2";
  const colors = {
    background, ink,
    surface: hex(p.surface, "#FFFFFF"),
    muted: hex(p.muted, "#6B665E"),
    accent: hex(palette?.primary ?? p.accent, "#E85527"),
    accent2: hex(palette?.secondary ?? p.accent2, "#F7DF64"),
  };
  const styleBible = str(r.styleBible, 1400) || "Modern tactile editorial magazine design on warm off-white textured paper (#F5F2EB) with subtle print grain, bold charcoal grotesque Spanish typography (#161514), editorial vermilion orange accent (#E85527), clean thin-bordered white cards, tilted yellow sticker pills (#F7DF64), and studio-lit physical photography cutouts with soft natural shadows.";
  const slides = arr(r.slides).slice(0, format === "single" ? 1 : 6).map((rawSlide, idx) => {
    const s = obj(rawSlide);
    const prompt = str(s.prompt, 2200);
    if (!prompt) return null;
    return {
      heading: str(s.heading, 120) || (idx === 0 ? str(r.title, 120) || "Portada" : `Lámina ${idx + 1}`),
      intent: str(s.intent, 40) || (idx === 0 ? "cover" : "breakdown"),
      background: { type: "full-ai" as const, prompt },
      layers: [],
    };
  }).filter((s): s is NonNullable<typeof s> => !!s);
  if (!slides.length) throw new Error("La IA no devolvió láminas visuales válidas. Reintenta.");
  return {
    approach: "full-ai" as const,
    title: str(r.title, 120) || "Pieza sin título",
    hook: str(r.hook, 200),
    caption: str(r.caption, 2200),
    cta: str(r.cta, 200),
    concept: str(r.concept, 400),
    colors,
    fonts: { display: "Space Grotesk Variable", text: "Inter", accent: "Space Grotesk Variable" },
    imageStyle: styleBible,
    slides,
    sources,
  };
}

export function researchPrompt(instruction?: string, draft?: PromptOverrides): string {
  return `${p("research.prompt", RESEARCH_PROMPT_ORIGINAL, draft)}
${instruction ? `Enfoque pedido por la persona: ${instruction}\n` : ""}Escribe texto plano, sin JSON.`;
}

export function directorPrompt(format: "carousel" | "single", palette?: Palette, style?: string, draft?: PromptOverrides): string {
  const picks = [...inspirations(draft)].sort(() => Math.random() - 0.5).slice(0, 2);
  const resolvedStyle = style ? archetype(style, draft) : "";
  const count = format === "single"
    ? "UNA sola lámina que funcione sola: impacto inmediato, el mensaje completo y una imagen que atrape."
    : "5–8 láminas. La 1 es el gancho (detiene el scroll). Las del medio entregan una idea cada una y mantienen la curiosidad. La última cierra con el resumen y una invitación a guardar o compartir.";
  return `Eres directora de arte, directora de fotografía y diseñadora editorial de Polyedro IMG. Con el BRIEF de investigación, creas una publicación para redes que impacte, se entienda y den ganas de guardar. NO usas plantillas: cada pieza se diseña desde su contenido y cada lámina se compone desde cero, capa por capa.

PROCESO (piénsalo antes de escribir):
1. Concepto: una idea visual que una toda la pieza y nazca del tema (p. ej. cámaras → luz, lentes, encuadres; Flutter → capas, widgets, pintura en pantalla).
2. Paleta propia del tema, 6 colores hex, armónica y con intención (nada de colores genéricos de "tecnología" si el tema no lo pide). Contraste de lectura ≥ 4.5:1 entre ink y background, y entre cada texto y lo que tiene detrás.
3. Pareja tipográfica con carácter: display para titulares, text para lectura, accent opcional para detalles. Fuentes disponibles: ${FONTS.join(", ")}.
4. Estilo de imagen único (en inglés) para que todas las imágenes parezcan de la misma sesión: técnica, lente/luz, textura, gradación de color con la paleta.
5. Composición de cada lámina: jerarquía clara (un protagonista), dirección de lectura, aire, ritmo entre láminas (varía escalas, encuadres y la posición del texto; no repitas la misma composición dos veces seguidas).
Inspiración sorteada para esta pieza (tómala solo si encaja con el tema; si no, propone otra): ${picks.join(" · ")}.${style ? `\nESTILO PEDIDO: ${resolvedStyle || style}.` : ""}${palette ? `\nPALETA OBLIGATORIA de la persona: ${palette.primary}, ${palette.secondary}, ${palette.tertiary}${palette.background ? `, fondo ${palette.background}` : ""}; complétala con neutros bajo la regla 60-30-10.` : ""}

${harmony(draft)}

LIENZO: 1080×1350 px (4:5). Coordenadas de cada capa en PORCENTAJE del lienzo (x,y,w,h de 0 a 100; x,y = esquina superior izquierda). Margen seguro: textos entre x 7–93 e y 6–94. El folio y la marca los pone el sistema; no los dibujes.

CAPAS (en orden de abajo hacia arriba; lo último queda encima — usa libremente SVGs, sombras, modos de fusión y recortes para que se vea como una edición profesional de Photoshop):
- text: {"type":"text","role":"hook|title|body|label|number|quote|caption","text","x","y","w","h","font":"display|text|accent","size","weight","color","align":"left|center|right","upper","tracking","rotate","highlight","highlightColor","panel","textStroke":{"color":"#FFFFFF","width":12},"blendMode":"normal|multiply|screen|overlay","shadowPreset":"none|soft-card|studio-cutout|sticky-note|hard-offset"}
  size en px sobre 1080 (gancho 110–200, títulos 64–130, cifras 160–360, cuerpo 30–42, etiquetas 22–30). tracking en milésimas de em (-80 a 300; usa -40 a -65 para títulos grotescos estilo suizo/editorial). highlight = palabra exacta que va en highlightColor.
- paper-strip: {"type":"paper-strip","text","x","y","w","h","bg","color","rotate","size","font":"display|text|accent"}
  Tira de papel recortada de color con titular bold encima y sombra realista (estilo collage editorial / Desk Collage / Mixed Media). Ideal para partir un titular de 3 palabras en 3 tiras con colores y ligeras rotaciones distintas (-5° a +4°).
- sticker-text: {"type":"sticker-text","text","x","y","w","h","color","strokeColor","strokeWidth","rotate","size","font":"display|accent"}
  Titular gigante con contorno grueso tipo sticker die-cut detrás de las letras (ej. strokeWidth 18–34, estilo Zine & Process / music poster).
- sticky-note: {"type":"sticky-note","text","x","y","w","h","bg","color","rotate","size","tape":true|false}
  Nota adhesiva Post-it con tipografía manuscrita Caveat, sombra realista de papel y cinta masking-tape opcional arriba ("tape": true).
- ui-frame: {"type":"ui-frame","x","y","w","h","color","label","rotate"}
  Marco de selección editorial con borde fino y 8 cuadraditos de control en esquinas y lados (estilo Editorial Design) + etiqueta opcional tipo archivo.
- svg: {"type":"svg","name","svg":"<svg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'>...</svg>","x","y","w","h","rotate","opacity","blendMode":"normal|multiply|screen|overlay","shadowPreset":"none|soft-card|studio-cutout|hard-offset"}
  ¡ÚSALO ACTIVAMENTE! Dibuja gráficos vectoriales a medida: óvalos a mano rodeando palabras clave, flechas curvas manuscritas, estrellas irregulares, starbursts dentados, subrayados zig-zag de marcador, marcos punteados (stroke-dasharray), retículas suizas o formas de papel rasgado. Usa viewBox explícito y paths limpios.
- pill: {"type":"pill","text","x","y","w","h","bg","color","rotate","size"}
  Etiqueta tipo sticker o cinta redondeada con texto breve (2–4 palabras).
- card: {"type":"card","x","y","w","h","bg","border","accentBar","radius","shadow"}
  Tarjeta editorial limpia con borde sutil y sombra ligera.
- image: {"type":"image","kind":"cutout|photo|illustration","prompt","x","y","w","h","rotate","imageFilter":"none|bw-contrast|halftone-bw|duotone","duotoneColors":["#161514","#E85527"],"dieCutBorder":{"color":"#FFFFFF","width":14},"maskSvg":"<svg viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'><path d='...' fill='#000'/></svg>","blendMode":"normal|multiply|screen|overlay","shadowPreset":"none|studio-cutout|soft-card|hard-offset"}
  cutout = objeto aislado sin fondo (añade sombra de estudio automática, o borde blanco de sticker con dieCutBorder). maskSvg recorta una foto dentro de una forma orgánica fluida (Fluid Design) o papel rasgado. prompt EN INGLÉS y SIN texto/letras/logos.
- shape: {"type":"shape","shape":"rect|circle|line|arrow","x","y","w","h","color","opacity","radius","stroke","blendMode":"normal|multiply|screen|overlay"}
- icon: {"type":"icon","icon","x","y","w","h","color"}  icon entre: ${ICONS.join(", ")}.

FONDO de cada lámina:
- {"type":"image","prompt","negativeSpace":"top|bottom|left|right|center"} (fotografía a sangre)
- {"type":"texture","texture":"cutting-mat-green|paper-cream-grain","color":"#F5F2EB"} (textura real de alta resolución: tapete de corte verde o papel crema editorial)
- {"type":"color","color","grain":true|false} o {"type":"gradient","color","color2","angle","grain":true|false}

ACABADO GLOBAL de cada lámina ("finish"):
- "film-grain" | "folded-poster" | "none" — capa final bloqueada en modo multiply/overlay que unifica fotos, texto y SVGs como en Photoshop (úsala en casi todas las láminas salvo minimalismo puro).

${p("director.editorial-rules", EDITORIAL_QUALITY_RULES_ORIGINAL, draft)}
- Máximo ${MAX_IMAGES[format]} imágenes generadas en toda la pieza.

${count}

Devuelve SOLO este objeto json:
{"title","hook","caption","cta","concept","palette":{"background","surface","ink","muted","accent","accent2"},"fonts":{"display","text","accent"},"imageStyle","slides":[{"intent","finish":"film-grain|folded-poster|none","background":{...},"layers":[...]}]}
caption: 150–250 palabras que enseñan el tema (atribuciones ahí). hook: una frase gancho. cta: llamada a la acción breve.`;
}

/* ---------- Validación ---------- */

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? v as Json : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown, max: number) => String(v ?? "").replace(/\[\d+\]|【[^】]*】|\(\[[^\]]*\]\([^)]*\)\)/g, "").trim().replace(/[ \t]+/g, " ").slice(0, max);
const num = (v: unknown, min: number, max: number, fallback: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback; };
const hex = (v: unknown, fallback: string) => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim().toUpperCase() : fallback;
const font = (v: unknown, fallback: string) => FONTS.find(f => f.toLowerCase() === String(v ?? "").toLowerCase().trim()) ?? fallback;

function luminance(color: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
export const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x! + 0.05) / (y! + 0.05); };

function box(l: Json) {
  const x = num(l.x, -20, 100, 7), y = num(l.y, -20, 100, 7);
  return { x, y, w: num(l.w, 1, 140, 40), h: num(l.h, 0.5, 140, 10) };
}

export function direction(raw: unknown, format: "carousel" | "single", sources: Array<{ title: string; url: string }>, palette?: Palette) {
  const r = obj(raw);
  const p = obj(r.palette);
  const background = hex(palette?.background ?? p.background, "#F4F1EA");
  let ink = hex(p.ink, "#151515");
  if (contrast(ink, background) < 4.5) ink = luminance(background) > 0.35 ? "#121212" : "#F8F7F2";
  const colors = {
    background, ink,
    surface: hex(p.surface, background), muted: hex(p.muted, ink),
    accent: hex(palette?.primary ?? p.accent, "#D9432B"), accent2: hex(palette?.secondary ?? p.accent2, "#2E5BFF"),
  };
  const f = obj(r.fonts);
  const fonts = { display: font(f.display, "Inter Tight"), text: font(f.text, "Inter"), accent: font(f.accent, font(f.display, "Inter Tight")) };
  if (["Anton", "Bebas Neue", "Caveat", "Big Shoulders Display", "Archivo Black", "Unbounded"].includes(fonts.text)) fonts.text = "Inter";

  const BLEND_MODES = ["normal", "multiply", "screen", "overlay", "darken", "lighten"] as const;
  const SHADOW_PRESETS = ["none", "soft-card", "studio-cutout", "sticky-note", "hard-offset"] as const;
  const IMAGE_FILTERS = ["none", "bw-contrast", "halftone-bw", "duotone"] as const;
  const blend = (v: unknown) => BLEND_MODES.includes(String(v) as (typeof BLEND_MODES)[number]) && v !== "normal" ? String(v) : undefined;
  const shadowPreset = (v: unknown) => SHADOW_PRESETS.includes(String(v) as (typeof SHADOW_PRESETS)[number]) ? String(v) : undefined;
  const rawSvg = (v: unknown, max = 4500) => {
    const s = typeof v === "string" ? v.trim().slice(0, max) : "";
    return s && /<svg[\s>]/i.test(s) ? s : undefined;
  };

  let images = MAX_IMAGES[format];
  const slides = arr(r.slides).slice(0, format === "single" ? 1 : 8).map(rawSlide => {
    const s = obj(rawSlide);
    const b = obj(s.background);
    let bg: Json;
    if (b.type === "image" && str(b.prompt, 600) && images > 0) {
      images--;
      bg = { type: "image", prompt: str(b.prompt, 600), negativeSpace: ["top", "bottom", "left", "right", "center"].includes(String(b.negativeSpace)) ? b.negativeSpace : "top" };
    } else if (b.type === "texture" && ["cutting-mat-green", "paper-cream-grain"].includes(String(b.texture))) {
      bg = { type: "texture", texture: String(b.texture), color: hex(b.color, String(b.texture) === "cutting-mat-green" ? "#3F6A3C" : "#F5F2EB") };
    } else if (b.type === "gradient") bg = { type: "gradient", color: hex(b.color, colors.background), color2: hex(b.color2, colors.surface), angle: num(b.angle, 0, 360, 160), grain: b.grain === true };
    else bg = { type: "color", color: hex(b.color, colors.background), grain: b.grain === true };
    const finish = ["film-grain", "folded-poster", "none"].includes(String(s.finish)) ? String(s.finish) : "none";

    const layers = arr(s.layers).slice(0, 32).map(obj).flatMap((l): Json[] => {
      const at = box(l);
      const rotate = num(l.rotate, -30, 30, 0);
      const bm = blend(l.blendMode);
      const sp = shadowPreset(l.shadowPreset);
      switch (l.type) {
        case "text": {
          const text = str(l.text, 400);
          if (!text) return [];
          const highlight = str(l.highlight, 60);
          const ts = obj(l.textStroke);
          const textStroke = ts.color && num(ts.width, 0, 48, 0) > 0
            ? { color: hex(ts.color, "#FFFFFF"), width: num(ts.width, 2, 48, 12) }
            : undefined;
          return [{
            type: "text", role: str(l.role, 20) || "body", text, ...at, rotate,
            font: ["display", "text", "accent"].includes(String(l.font)) ? l.font : "text",
            size: num(l.size, 14, 420, 40), weight: num(l.weight, 100, 900, 600),
            color: hex(l.color, colors.ink), align: ["left", "center", "right"].includes(String(l.align)) ? l.align : "left",
            upper: l.upper === true, tracking: num(l.tracking, -120, 400, 0),
            ...(highlight && text.toLowerCase().includes(highlight.toLowerCase()) ? { highlight, highlightColor: hex(l.highlightColor, colors.accent) } : {}),
            ...(typeof l.panel === "string" && /^#[0-9a-fA-F]{6}$/.test(l.panel) ? { panel: l.panel.toUpperCase() } : {}),
            ...(textStroke ? { textStroke } : {}),
            ...(bm ? { blendMode: bm } : {}),
            ...(sp ? { shadowPreset: sp } : {}),
          }];
        }
        case "paper-strip": {
          const text = str(l.text, 120);
          if (!text) return [];
          const bg = hex(l.bg, colors.accent);
          const color = hex(l.color, luminance(bg) > 0.4 ? "#151515" : "#FFFFFF");
          return [{
            type: "paper-strip", text, ...at, rotate, bg, color,
            size: num(l.size, 24, 180, 74),
            font: ["display", "text", "accent"].includes(String(l.font)) ? l.font : "display",
          }];
        }
        case "sticker-text": {
          const text = str(l.text, 120);
          if (!text) return [];
          const color = hex(l.color, colors.accent);
          const strokeColor = hex(l.strokeColor, luminance(color) > 0.45 ? "#151515" : "#F5F2EB");
          return [{
            type: "sticker-text", text, ...at, rotate, color, strokeColor,
            strokeWidth: num(l.strokeWidth, 8, 44, 22),
            size: num(l.size, 40, 240, 118),
            font: ["display", "accent"].includes(String(l.font)) ? l.font : "display",
          }];
        }
        case "sticky-note": {
          const text = str(l.text, 160);
          if (!text) return [];
          const bg = hex(l.bg, "#F7DF64");
          const color = hex(l.color, luminance(bg) > 0.35 ? "#1B1917" : "#FFFFFF");
          return [{
            type: "sticky-note", text, ...at, rotate, bg, color,
            size: num(l.size, 20, 64, 34),
            tape: l.tape !== false,
          }];
        }
        case "ui-frame": {
          return [{
            type: "ui-frame", ...at, rotate,
            color: hex(l.color, colors.accent2),
            ...(str(l.label, 40) ? { label: str(l.label, 40) } : {}),
          }];
        }
        case "svg": {
          const svg = rawSvg(l.svg);
          if (!svg) return [];
          return [{
            type: "svg", name: str(l.name, 40) || "Gráfico SVG", svg, ...at, rotate,
            opacity: num(l.opacity, 0.08, 1, 1),
            ...(bm ? { blendMode: bm } : {}),
            ...(sp ? { shadowPreset: sp } : {}),
          }];
        }
        case "image": {
          const prompt = str(l.prompt, 500);
          if (!prompt || images <= 0) return [];
          images--;
          const filter = IMAGE_FILTERS.includes(String(l.imageFilter) as (typeof IMAGE_FILTERS)[number]) ? String(l.imageFilter) : undefined;
          const dc = arr(l.duotoneColors).slice(0, 2).map(c => hex(c, "")).filter(Boolean);
          const dcb = obj(l.dieCutBorder);
          const dieCutBorder = dcb.color || num(dcb.width, 0, 40, 0) > 0
            ? { color: hex(dcb.color, "#FFFFFF"), width: num(dcb.width, 6, 36, 14) }
            : undefined;
          const maskSvg = rawSvg(l.maskSvg, 2500);
          return [{
            type: "image", kind: ["cutout", "photo", "illustration"].includes(String(l.kind)) ? l.kind : "cutout",
            prompt, ...at, rotate,
            ...(filter && filter !== "none" ? { imageFilter: filter } : {}),
            ...(dc.length === 2 ? { duotoneColors: dc } : {}),
            ...(dieCutBorder ? { dieCutBorder } : {}),
            ...(maskSvg ? { maskSvg } : {}),
            ...(bm ? { blendMode: bm } : {}),
            ...(sp ? { shadowPreset: sp } : {}),
          }];
        }
        case "shape": {
          const shape = ["rect", "circle", "line", "arrow"].includes(String(l.shape)) ? String(l.shape) : "rect";
          // Líneas y flechas van de (x,y) a (x+w,y+h): pueden apuntar hacia arriba o a la izquierda.
          const signed = shape === "line" || shape === "arrow" ? { w: num(l.w, -100, 100, 20), h: num(l.h, -100, 100, 0) } : {};
          return [{ type: "shape", shape, ...at, ...signed, rotate, color: hex(l.color, colors.accent), opacity: num(l.opacity, 0.05, 1, 1), radius: num(l.radius, 0, 600, 0), stroke: num(l.stroke, 1, 40, 6), ...(bm ? { blendMode: bm } : {}) }];
        }
        case "pill": {
          const text = str(l.text, 60);
          if (!text) return [];
          const bg = hex(l.bg, colors.accent);
          const color = hex(l.color, luminance(bg) > 0.4 ? "#151515" : "#FFFFFF");
          return [{ type: "pill", text, ...at, rotate, bg, color, size: num(l.size, 18, 48, 26) }];
        }
        case "card": {
          const bg = hex(l.bg, colors.surface);
          const border = typeof l.border === "string" && /^#[0-9a-fA-F]{6}$/.test(l.border) ? l.border.toUpperCase() : undefined;
          const accentBar = typeof l.accentBar === "string" && /^#[0-9a-fA-F]{6}$/.test(l.accentBar) ? l.accentBar.toUpperCase() : undefined;
          return [{ type: "card", ...at, rotate, bg, ...(border ? { border } : {}), ...(accentBar ? { accentBar } : {}), radius: num(l.radius, 8, 48, 24), shadow: l.shadow !== false }];
        }
        case "icon":
          return [{ type: "icon", icon: ICONS.includes(String(l.icon)) ? l.icon : "idea", ...at, rotate, color: hex(l.color, colors.ink) }];
        default:
          return [];
      }
    });
    if (!layers.some(l => ["text", "paper-strip", "sticker-text", "sticky-note", "pill"].includes(String(l.type)))) return null;
    return { intent: str(s.intent, 200), finish, background: bg, layers };
  }).filter((s): s is NonNullable<typeof s> => !!s);
  if (!slides.length) throw new Error("La IA no devolvió láminas válidas. Reintenta.");
  return {
    title: str(r.title, 120) || "Pieza sin título", hook: str(r.hook, 200), caption: str(r.caption, 2200), cta: str(r.cta, 200),
    concept: str(r.concept, 400), colors, fonts, imageStyle: str(r.imageStyle, 500) || "Editorial photography, natural light, rich color grading.",
    slides, sources,
  };
}

/** Textos vigentes (borrador de prueba > cambio del admin > estilo propio publicado > original). */
export const archetype = (style: string, draft?: PromptOverrides): string => {
  const key = `style.${style}`;
  if (draft?.[key]?.trim()) return draft[key]!;
  if (VISUAL_ARCHETYPES[style]) return p(key, VISUAL_ARCHETYPES[style]!, draft);
  return publishedCustomStyle(style) ?? "";
};
const harmony = (draft?: PromptOverrides) => p("rules.harmony", DESIGN_HARMONY_RULES, draft);
const inspirations = (draft?: PromptOverrides) => p("inspiration.list", INSPIRATION.join("\n"), draft).split("\n").map(line => line.trim()).filter(Boolean);

/** Catálogo del taller: los prompts de dirección de arte que un admin puede ajustar. */
export const DIRECTOR_PROMPTS: PromptDef[] = [
  { key: "rules.harmony", group: "Reglas de diseño", label: "Armonía y diseño profesional", detail: "Reglas obligatorias (60-30-10, contraste WCAG, relevancia visual, cero clichés IA) que recibe la directora de arte en cada pieza.", original: DESIGN_HARMONY_RULES, testMode: "plan" },
  { key: "director.full-ai-rules", group: "Reglas de diseño", label: "Directora Arte IA (estructura y zonas)", detail: "Cómo la directora escribe el prompt de cada lámina Arte IA, la styleBible y las zonas seguras.", original: FULL_AI_RULES_ORIGINAL, testMode: "plan" },
  { key: "director.editorial-rules", group: "Reglas de diseño", label: "Directora por capas (calidad revista)", detail: "Reglas de composición, tamaños de recortes, portadas y densidad de texto para piezas por capas.", original: EDITORIAL_QUALITY_RULES_ORIGINAL, testMode: "plan" },
  { key: "research.prompt", group: "Reglas de diseño", label: "Investigadora web (brief)", detail: "Instrucciones con las que la IA investiga una idea antes de diseñarla.", original: RESEARCH_PROMPT_ORIGINAL, testMode: "plan" },
  { key: "inspiration.list", group: "Reglas de diseño", label: "Inspiraciones sorteadas", detail: "Una por línea. Se sortean dos por pieza por capas para variar la dirección de arte.", original: INSPIRATION.join("\n"), testMode: "plan" },
  ...Object.entries(VISUAL_ARCHETYPES).map(([id, original]) => ({
    key: `style.${id}`,
    group: "Estilos de Crear",
    label: original.split(":")[0]!.split("(")[0]!.trim(),
    detail: `Estilo «${id}» de Crear: lo que la IA entiende por este estilo (fondo, tipografía, recortes, acabado).`,
    original,
    testMode: "slide" as const,
    previewImage: `/styles/ref-${id}.jpg`,
  })),
];
