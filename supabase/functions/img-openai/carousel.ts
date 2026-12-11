// Carrusel v2 de Polyedro: el mismo formato y los mismos límites que
// CarouselSpec.java del API de polyedro-editorial, para que el motor del
// editor lo dibuje igual. GPT investiga la idea en la web y llena las recetas.

export const STYLES = ["grid-stickers", "bento-dark", "neo-brutal", "swiss-orange"] as const;
const RECIPES = new Set(["hero", "versus", "chain", "hub", "steps", "stat", "myth", "cta"]);
const ICONS: Array<[string, string]> = [
  ["phone", "app móvil, cliente"], ["laptop", "computadora"], ["browser", "navegador, sitio web"], ["server", "servidor, backend"],
  ["database", "base de datos"], ["cloud", "nube, servicio externo"], ["api", "API, conexión, integración"], ["route", "ruta, endpoint fijo"],
  ["code", "código"], ["terminal", "terminal, comandos"], ["ai", "IA, modelo de lenguaje"], ["agent", "agente de IA"],
  ["brain", "razonamiento, decisión"], ["tool", "herramienta ejecutable"], ["file", "archivo, documento"], ["folder", "carpeta"],
  ["search", "búsqueda"], ["calendar", "calendario"], ["mail", "correo"], ["chat", "chat, petición del usuario"],
  ["user", "persona, usuario"], ["users", "equipo, comunidad"], ["key", "credencial, permiso"], ["lock", "seguridad"],
  ["shield", "protección, validación"], ["settings", "configuración"], ["workflow", "flujo, automatización"], ["network", "red de servicios"],
  ["layers", "capas, abstracción"], ["package", "paquete, librería"], ["puzzle", "extensión, plugin"], ["rocket", "despliegue, lanzamiento"],
  ["zap", "rapidez, evento"], ["clock", "tiempo, latencia"], ["chart", "métrica, datos"], ["trend", "crecimiento"],
  ["target", "objetivo"], ["idea", "idea, aprendizaje"], ["alert", "riesgo, error"], ["check", "correcto"],
  ["cross", "incorrecto"], ["bookmark", "guardar"], ["globe", "internet"], ["cursor", "clic, interacción"],
  ["send", "enviar, petición"], ["repeat", "ciclo"], ["branch", "rama, versión"], ["book", "documentación"],
];
const ICON_IDS = new Set(ICONS.map(([id]) => id));
const L = { KICKER: 24, HERO_TITLE: 32, TITLE: 48, HIGHLIGHT: 18, STICKER: 26, SUBTITLE: 90, SIDE_TITLE: 22, BADGE: 28, SIDE_CAPTION: 70, NODE_LABEL: 28, NODE_CAPTION: 48, HUB_LABEL: 20, HUB_CAPTION: 26, STEP_TITLE: 30, STEP_CAPTION: 64, STAT_VALUE: 8, STAT_CAPTION: 90, MYTH: 70, FACT: 110, POINT: 72, ACTION: 28, ART: 600 };

type Json = Record<string, unknown>;
export type Palette = { primary: string; secondary: string; tertiary: string; background?: string };

export function systemPrompt(format: "carousel" | "single", palette?: Palette, instruction?: string): string {
  const slides = format === "single"
    ? "slides: EXACTAMENTE 1 lámina, recipe hero (es una sola imagen para redes: titular potente, sticker y subtitle). art es obligatorio (photo u object), nunca none."
    : "slides: 5–7 láminas. La primera es hero y la última cta; no repitas la misma receta en dos láminas seguidas; incluye al menos una de chain, hub, steps o versus para mostrar cómo funciona el tema. Cada lámina aporta UNA idea nueva.";
  const colors = palette ? `\nPALETA OBLIGATORIA: principal ${palette.primary} (titulares y bloques), secundario ${palette.secondary} (acentos), terciario ${palette.tertiary} (detalles)${palette.background ? `, fondo ${palette.background}` : ""}. Úsala también en la descripción de la imagen.` : "";
  return `Eres el editor de Polyedro: conviertes una idea en una publicación educativa para redes sociales, en español neutro, para gente que empieza.
Primero investiga la idea en la web (fuentes fiables y actuales) y luego escribe. Devuelve SOLO un objeto JSON, sin markdown ni citas entre corchetes:
{"title","hook","caption","cta","carousel":{"style","art":{"kind","scene","object"},"slides":[...]},"sources":[{"title","url"}]}
El contenido cuenta EL TEMA a quien lo lee, nunca el proceso de escribirlo. caption: 150–250 palabras que enseñan el caso completo (ahí van las atribuciones). hook: una frase gancho. cta: llamada a la acción breve. Las láminas son micro-copy: frases cortas, concretas, escaneables.
style: grid-stickers (papel cuadriculado y stickers, cercano y didáctico) | bento-dark (oscuro con neón, tecnología e IA) | neo-brutal (bloques de color y bordes gruesos, enérgico) | swiss-orange (blanco, tipografía masiva y un acento naranja, sobrio). Elige el que mejor sirve al tema.
art: la imagen de portada, descrita EN INGLÉS para un generador de imágenes. kind: photo (escena fotográfica evocadora, metáfora visual del tema) | object (un solo objeto icónico y metafórico, fotografiado en estudio, que se recorta y pasa por delante del titular) | none. scene: 1–2 frases con la escena (photo) o el fondo de estudio y su color claro (object). object: solo con kind object, 1 frase con el objeto, material y color. Sin texto en la imagen.
${slides}
Cada lámina {recipe,kicker,title,highlight,...campos de su receta}; title es OBLIGATORIO en TODAS las láminas (es el titular grande). kicker ≤${L.KICKER} caracteres (p. ej. «02 / Cómo funciona»). title ≤${L.HERO_TITLE} en la portada y ≤${L.TITLE} en el resto. highlight: palabra o expresión corta (≤${L.HIGHLIGHT}) copiada EXACTA del title.
Recetas:
- hero: sticker ≤${L.STICKER} (aclaración o giro), subtitle ≤${L.SUBTITLE}, versus opcional [lado,lado] si el tema es una comparación.
- versus: left y right, cada lado {title ≤${L.SIDE_TITLE}, pictogram, badge ≤${L.BADGE}, caption ≤${L.SIDE_CAPTION}}. pictogram: {shape:"link",from,to} o {shape:"fan",from,to:[2–3 íconos]}.
- chain: nodes 3–4 {id,icon,label ≤${L.NODE_LABEL},caption ≤${L.NODE_CAPTION}}: pasos en orden.
- hub: center {id,icon,label ≤${L.HUB_LABEL}} y nodes 3–4 {id,icon,label ≤${L.HUB_LABEL},caption ≤${L.HUB_CAPTION}}.
- steps: steps 3 {title ≤${L.STEP_TITLE},caption ≤${L.STEP_CAPTION}}: acciones que quien lee puede hacer.
- stat: value ≤${L.STAT_VALUE} (cifra respaldada por una fuente) y caption ≤${L.STAT_CAPTION}.
- myth: myth ≤${L.MYTH} y fact ≤${L.FACT}.
- cta: points 2–3 (≤${L.POINT}) y action ≤${L.ACTION} (p. ej. «Guarda este post»).
Íconos (solo estos ids): ${ICONS.map(([id, meaning]) => `${id} (${meaning})`).join(", ")}.
sources: las páginas que usaste (título y URL reales).${colors}${instruction ? `\nENFOQUE DE LA PERSONA: ${instruction}` : ""}`;
}

/** Recorta en la última palabra completa. */
function words(raw: unknown, limit: number): string {
  const text = String(raw ?? "").replace(/\[\d+\]|【[^】]*】/g, "").trim().replace(/\s+/g, " ");
  if (text.length <= limit) return text;
  let cut = text.slice(0, Math.max(1, limit - 1));
  const space = cut.lastIndexOf(" ");
  if (space >= limit * 0.5) cut = cut.slice(0, space);
  return cut.replace(/[\s,;:·—–(-]+$/, "") + "…";
}
const obj = (value: unknown): Json => (value && typeof value === "object" && !Array.isArray(value) ? value as Json : {});
const arr = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const icon = (value: unknown) => { const id = String(value ?? "").trim().toLowerCase(); return ICON_IDS.has(id) ? id : "idea"; };

function node(raw: unknown, index: number, label: number, caption: number): Json {
  const r = obj(raw);
  const out: Json = { id: String(r.id ?? `n${index}`), icon: icon(r.icon), label: words(r.label, label) };
  const text = caption ? words(r.caption, caption) : "";
  if (text) out.caption = text;
  return out;
}
function pictogram(raw: unknown): Json {
  const r = obj(raw);
  const fan = r.shape === "fan" || Array.isArray(r.to);
  if (!fan) return { shape: "link", from: icon(r.from), to: icon(r.to) };
  const to = arr(r.to).slice(0, 3).map(icon);
  while (to.length < 2) to.push(to.length ? "file" : "tool");
  return { shape: "fan", from: icon(r.from), to };
}
function side(raw: unknown): Json {
  const r = obj(raw);
  const out: Json = { title: words(r.title, L.SIDE_TITLE), pictogram: pictogram(r.pictogram), caption: words(r.caption, L.SIDE_CAPTION) };
  const badge = words(r.badge, L.BADGE);
  if (badge) out.badge = badge;
  return out;
}

/** La receta declarada o, si falta o no existe, la que delatan sus campos. */
function recipeOf(r: Json, first: boolean): string {
  const declared = String(r.recipe ?? r.type ?? "").toLowerCase();
  if (RECIPES.has(declared)) return declared;
  if (r.left && r.right) return "versus";
  if (r.center && Array.isArray(r.nodes)) return "hub";
  if (Array.isArray(r.nodes)) return "chain";
  if (Array.isArray(r.steps)) return "steps";
  if (r.myth && r.fact) return "myth";
  if (r.value) return "stat";
  if (Array.isArray(r.points) || r.action) return "cta";
  return first ? "hero" : "";
}

function slide(raw: unknown, index = 1): Json | null {
  const r = obj(raw);
  const recipe = recipeOf(r, index === 0);
  // GPT a veces deja el título solo en el kicker: se rescata de otro campo.
  const fromKicker = String(r.kicker ?? "").replace(/^\s*\d+\s*[\/·.-]\s*/, "");
  const generic: Record<string, string> = { hero: "", versus: "Dos caminos", chain: "Cómo funciona", hub: "Las piezas", steps: "Cómo empezar", stat: "El dato", myth: "Mito y realidad", cta: "En resumen" };
  r.title = [r.title, r.heading, r.headline, fromKicker, r.sticker, r.subtitle, generic[recipe]].map(v => String(v ?? "").trim()).find(Boolean) ?? "";
  if (!RECIPES.has(recipe)) return null;
  const title = words(r.title, recipe === "hero" ? L.HERO_TITLE + 8 : L.TITLE + 8);
  if (!title) return null;
  const out: Json = { recipe, title };
  const kicker = words(r.kicker, L.KICKER);
  if (kicker) out.kicker = kicker;
  const highlight = words(r.highlight, L.HIGHLIGHT + 6);
  if (highlight && title.toLowerCase().includes(highlight.toLowerCase())) out.highlight = highlight;
  const subtitle = (limit: number) => { const s = words(r.subtitle, limit); if (s) out.subtitle = s; };
  switch (recipe) {
    case "hero": {
      const sticker = words(r.sticker, L.STICKER); if (sticker) out.sticker = sticker;
      subtitle(L.SUBTITLE + 10);
      const versus = arr(r.versus); if (versus.length >= 2) out.versus = [side(versus[0]), side(versus[1])];
      break;
    }
    case "versus": subtitle(L.SUBTITLE); out.left = side(r.left); out.right = side(r.right); break;
    case "chain": out.nodes = arr(r.nodes).slice(0, 4).map((n, i) => node(n, i, L.NODE_LABEL, L.NODE_CAPTION)); break;
    case "hub": subtitle(L.SUBTITLE); out.center = { ...node(r.center, 0, L.HUB_LABEL, 0), id: "center" }; out.nodes = arr(r.nodes).slice(0, 4).map((n, i) => node(n, i, L.HUB_LABEL, L.HUB_CAPTION)); break;
    case "steps": out.steps = arr(r.steps).map(s => obj(s)).filter(s => words(s.title, L.STEP_TITLE)).slice(0, 4).map(s => ({ title: words(s.title, L.STEP_TITLE), caption: words(s.caption, L.STEP_CAPTION) })); break;
    case "stat": out.value = words(r.value, L.STAT_VALUE); out.caption = words(r.caption, L.STAT_CAPTION); break;
    case "myth": out.myth = words(r.myth, L.MYTH); out.fact = words(r.fact, L.FACT); break;
    case "cta": out.points = arr(r.points).map(p => words(p, L.POINT)).filter(Boolean).slice(0, 3); out.action = words(r.action, L.ACTION) || "Guarda este post"; break;
  }
  return out;
}

/** Documento v2 validado: estilo, ficha de arte y láminas que el motor sabe dibujar. */
export function normalize(raw: unknown, format: "carousel" | "single", fallbackTitle = "", fallbackSubtitle = ""): Json {
  const r = obj(raw);
  const style = STYLES.includes(r.style as typeof STYLES[number]) ? r.style : "grid-stickers";
  const a = obj(r.art);
  let kind = ["photo", "object", "none"].includes(String(a.kind)) ? String(a.kind) : "photo";
  const scene = words(a.scene, L.ART), object = words(a.object, L.ART);
  if (kind === "object" && !object) kind = scene ? "photo" : "none";
  if (kind === "photo" && !scene) kind = "none";
  let slides = arr(r.slides).map((s, i) => slide(s, i)).filter((s): s is Json => !!s);
  const hero = slides.findIndex(s => s.recipe === "hero");
  if (hero > 0) slides.unshift(...slides.splice(hero, 1));
  if (hero < 0 && fallbackTitle) slides.unshift(slide({ recipe: "hero", title: fallbackTitle, subtitle: fallbackSubtitle })!);
  slides = slides.slice(0, format === "single" ? 1 : 8);
  if (!slides.length) throw new Error("La IA no devolvió láminas. Reintenta.");
  if (format === "carousel" && slides.length < 3) throw new Error("La IA devolvió muy pocas láminas. Reintenta.");
  return { version: 2, style, art: { kind, scene, object }, slides };
}

export function piece(raw: unknown, format: "carousel" | "single", citations: Array<{ title: string; url: string }>) {
  const r = obj(raw);
  const doc = obj(r.carousel);
  if (!Array.isArray(doc.slides)) doc.slides = r.slides ?? r.slides_ ?? [];
  if (!doc.art && r.art) doc.art = r.art;
  if (!doc.style && r.style) doc.style = r.style;
  const carousel = normalize(doc, format, words(r.title, 40), words(r.hook, 100));
  const listed = arr(r.sources).map(s => obj(s)).filter(s => /^https:\/\//.test(String(s.url ?? ""))).map(s => ({ title: words(s.title, 160) || String(s.url), url: String(s.url) }));
  const seen = new Set<string>();
  const sources = [...citations, ...listed].filter(s => !seen.has(s.url) && seen.add(s.url)).slice(0, 8);
  const title = words(r.title, 120) || String((carousel.slides as Json[])[0]!.title);
  return { title, hook: words(r.hook, 200), caption: words(r.caption, 2200), cta: words(r.cta, 200), carousel, sources };
}
