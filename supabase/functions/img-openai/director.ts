// La IA en dos papeles: investigadora (brief con datos y referencias) y
// directora de arte (concepto, paleta, tipografía y composición libre de cada
// lámina, capa por capa). No hay recetas: la web solo traduce las capas a
// píxeles, mide el texto y protege el contraste.

/** Fuentes que la web sabe cargar (locales o de Google Fonts). */
export const FONTS = [
  "Inter Tight", "Inter", "Space Grotesk Variable", "Anton", "Instrument Serif", "Merriweather", "Caveat", "Share Tech Mono",
  "Playfair Display", "Bebas Neue", "DM Serif Display", "Syne", "Archivo Black", "Fraunces", "Unbounded", "Sora",
  "Bricolage Grotesque", "Space Mono", "Oswald", "Big Shoulders Display", "Manrope", "Libre Caslon Text",
] as const;
export const ICONS = ["phone", "laptop", "browser", "server", "database", "cloud", "api", "route", "code", "terminal", "ai", "agent", "brain", "tool", "file", "folder", "search", "calendar", "mail", "chat", "user", "users", "key", "lock", "shield", "settings", "workflow", "network", "layers", "package", "puzzle", "rocket", "zap", "clock", "chart", "trend", "target", "idea", "alert", "check", "cross", "bookmark", "globe", "cursor", "send", "repeat", "branch", "book"];
const MAX_IMAGES = { carousel: 10, single: 3 };

/** Direcciones de referencia: se sortean dos por pieza para empujar a la IA a no repetirse. */
const INSPIRATION = [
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

export function researchPrompt(instruction?: string): string {
  return `Eres investigadora para Polyedro IMG. Investiga en la web la idea que te dan (fuentes fiables y actuales) y escribe un BRIEF en español para un equipo de diseño que hará un carrusel de redes sociales.
Incluye, en este orden y sin relleno:
1. Ángulo: qué historia contar y por qué le importa a alguien que empieza.
2. Hechos clave: 6–12 datos concretos y verificables (cifras, fechas, especificaciones, pasos, diferencias), cada uno con su fuente entre paréntesis.
3. Si es una comparación: tabla mental de diferencias reales (precio, specs, para quién conviene cada opción).
4. Si es "cómo funciona": el mecanismo explicado en pasos o piezas que se puedan dibujar como diagrama.
5. Referencias visuales: objetos, lugares, texturas, colores y estéticas que la gente asocia a este tema (y por qué), para que el diseño hable el mismo idioma que el tema.
6. Errores o mitos frecuentes, si aplica.
${instruction ? `Enfoque pedido por la persona: ${instruction}\n` : ""}Escribe texto plano, sin JSON.`;
}

export function directorPrompt(format: "carousel" | "single", palette?: Palette, style?: string): string {
  const picks = [...INSPIRATION].sort(() => Math.random() - 0.5).slice(0, 2);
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
Inspiración sorteada para esta pieza (tómala solo si encaja con el tema; si no, propone otra): ${picks.join(" · ")}.${style ? `\nESTILO PEDIDO: ${style}.` : ""}${palette ? `\nPALETA OBLIGATORIA de la persona: ${palette.primary}, ${palette.secondary}, ${palette.tertiary}${palette.background ? `, fondo ${palette.background}` : ""}; complétala con neutros.` : ""}

LIENZO: 1080×1350 px (4:5). Coordenadas de cada capa en PORCENTAJE del lienzo (x,y,w,h de 0 a 100; x,y = esquina superior izquierda). Margen seguro: textos entre x 7–93 e y 6–94. El folio y la marca los pone el sistema; no los dibujes.

CAPAS (en orden de abajo hacia arriba; lo último queda encima):
- text: {"type":"text","role":"hook|title|body|label|number|quote|caption","text","x","y","w","h","font":"display|text|accent","size","weight","color","align":"left|center|right","upper","tracking","rotate","highlight","highlightColor","panel"}
  size en px sobre 1080 (gancho 110–200, títulos 64–130, cifras 160–360, cuerpo 30–42, etiquetas 22–30). La caja (w,h) debe dar espacio al texto a ese tamaño. highlight = palabra copiada EXACTA del text que va en highlightColor. panel = hex de un fondo detrás del texto (para leer sobre fotos) o null. tracking en milésimas de em (0–300, para etiquetas en mayúsculas).
- image: {"type":"image","kind":"cutout|photo|illustration","prompt","x","y","w","h","rotate"}
  cutout = objeto aislado sin fondo que se integra con el diseño (puede salir del borde o tapar parte de una forma). photo/illustration = rectángulo con encuadre propio. prompt EN INGLÉS, muy concreto (sujeto, materiales, ángulo, luz) y SIN texto, letras ni logos en la imagen.
- shape: {"type":"shape","shape":"rect|circle|line|arrow","x","y","w","h","color","opacity","radius","stroke"}  (line/arrow: va de (x,y) a (x+w,y+h); stroke = grosor en px).
- icon: {"type":"icon","icon","x","y","w","h","color"}  icon entre: ${ICONS.join(", ")}.

FONDO de cada lámina: {"type":"image","prompt","negativeSpace":"top|bottom|left|right|center"} (imagen a sangre generada; describe la escena y DEJA VACÍA la zona negativeSpace, que es donde irá el texto) o {"type":"color","color"} o {"type":"gradient","color","color2","angle"} con "grain": true|false para textura.

REGLAS DE CALIDAD:
- Texto corto y potente: máx. 30 palabras por lámina (salvo la última). Nada de párrafos. Nunca hables de la investigación ni de fuentes en las láminas.
- El texto vive en el espacio negativo del fondo o sobre un panel; nunca sobre la zona cargada de una foto.
- Las imágenes cutout se ven completas: dales caja suficiente y no las pongas cortadas por el borde salvo que sea un recurso intencional.
- Cada lámina tiene al menos una imagen o recurso visual (fondo de imagen, cutout, ícono o diagrama con formas). Máximo ${MAX_IMAGES[format]} imágenes generadas en toda la pieza (fondos de imagen + image).
- Comparaciones: muestra las dos opciones lado a lado con la misma escala y etiquetas claras. Procesos: diagramas con formas, flechas e íconos.
- Datos solo si están en el brief.

${count}

Devuelve SOLO este objeto json:
{"title","hook","caption","cta","concept","palette":{"background","surface","ink","muted","accent","accent2"},"fonts":{"display","text","accent"},"imageStyle","slides":[{"intent","background":{...},"layers":[...]}]}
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

  let images = MAX_IMAGES[format];
  const slides = arr(r.slides).slice(0, format === "single" ? 1 : 8).map(rawSlide => {
    const s = obj(rawSlide);
    const b = obj(s.background);
    let bg: Json;
    if (b.type === "image" && str(b.prompt, 600) && images > 0) {
      images--;
      bg = { type: "image", prompt: str(b.prompt, 600), negativeSpace: ["top", "bottom", "left", "right", "center"].includes(String(b.negativeSpace)) ? b.negativeSpace : "top" };
    } else if (b.type === "gradient") bg = { type: "gradient", color: hex(b.color, colors.background), color2: hex(b.color2, colors.surface), angle: num(b.angle, 0, 360, 160), grain: b.grain === true };
    else bg = { type: "color", color: hex(b.color, colors.background), grain: b.grain === true };

    const layers = arr(s.layers).slice(0, 24).map(obj).flatMap(l => {
      const at = box(l);
      const rotate = num(l.rotate, -30, 30, 0);
      switch (l.type) {
        case "text": {
          const text = str(l.text, 400);
          if (!text) return [];
          const highlight = str(l.highlight, 60);
          return [{
            type: "text", role: str(l.role, 20) || "body", text, ...at, rotate,
            font: ["display", "text", "accent"].includes(String(l.font)) ? l.font : "text",
            size: num(l.size, 14, 420, 40), weight: num(l.weight, 100, 900, 600),
            color: hex(l.color, colors.ink), align: ["left", "center", "right"].includes(String(l.align)) ? l.align : "left",
            upper: l.upper === true, tracking: num(l.tracking, 0, 400, 0),
            ...(highlight && text.toLowerCase().includes(highlight.toLowerCase()) ? { highlight, highlightColor: hex(l.highlightColor, colors.accent) } : {}),
            ...(typeof l.panel === "string" && /^#[0-9a-fA-F]{6}$/.test(l.panel) ? { panel: l.panel.toUpperCase() } : {}),
          }];
        }
        case "image": {
          const prompt = str(l.prompt, 500);
          if (!prompt || images <= 0) return [];
          images--;
          return [{ type: "image", kind: ["cutout", "photo", "illustration"].includes(String(l.kind)) ? l.kind : "cutout", prompt, ...at, rotate }];
        }
        case "shape": {
          const shape = ["rect", "circle", "line", "arrow"].includes(String(l.shape)) ? String(l.shape) : "rect";
          // Líneas y flechas van de (x,y) a (x+w,y+h): pueden apuntar hacia arriba o a la izquierda.
          const signed = shape === "line" || shape === "arrow" ? { w: num(l.w, -100, 100, 20), h: num(l.h, -100, 100, 0) } : {};
          return [{ type: "shape", shape, ...at, ...signed, rotate, color: hex(l.color, colors.accent), opacity: num(l.opacity, 0.05, 1, 1), radius: num(l.radius, 0, 600, 0), stroke: num(l.stroke, 1, 40, 6) }];
        }
        case "icon":
          return [{ type: "icon", icon: ICONS.includes(String(l.icon)) ? l.icon : "idea", ...at, rotate, color: hex(l.color, colors.ink) }];
        default:
          return [];
      }
    });
    if (!layers.some(l => l.type === "text")) return null;
    return { intent: str(s.intent, 200), background: bg, layers };
  }).filter((s): s is NonNullable<typeof s> => !!s);
  if (!slides.length) throw new Error("La IA no devolvió láminas válidas. Reintenta.");
  return {
    title: str(r.title, 120) || "Pieza sin título", hook: str(r.hook, 200), caption: str(r.caption, 2200), cta: str(r.cta, 200),
    concept: str(r.concept, 400), colors, fonts, imageStyle: str(r.imageStyle, 500) || "Editorial photography, natural light, rich color grading.",
    slides, sources,
  };
}
