// La IA como directora de arte: investiga la idea, escribe el texto y decide
// la composición de cada lámina (qué layout, qué imágenes, qué recursos de
// apoyo y con qué estilo visual). La web convierte esto en capas editables y
// el editor genera cada imagen con el mejor modelo de imagen de la cuenta.

export const LAYOUTS = ["full-bleed", "split-top", "split-side", "cutout-hero", "big-stat", "list", "quote", "cta"] as const;
export type Layout = typeof LAYOUTS[number];
export const FONTS = ["Inter Tight", "Anton", "Instrument Serif", "Space Grotesk Variable", "Merriweather", "Caveat"] as const;
const IMAGE_KINDS = ["photo", "illustration", "cutout"] as const;
const MAX_IMAGES = { carousel: 10, single: 3 };

type Json = Record<string, unknown>;
export type Palette = { primary: string; secondary: string; tertiary: string; background?: string };

export function directorPrompt(format: "carousel" | "single", palette?: Palette, style?: string, instruction?: string): string {
  const count = format === "single" ? "EXACTAMENTE 1 lámina (una sola imagen para redes que funcione sola: titular potente y una imagen protagonista)." : "5–7 láminas: la primera engancha (portada), las del medio enseñan una idea cada una, la última cierra con una llamada a la acción.";
  return `Eres el director de arte y editor de Polyedro IMG. Conviertes una idea en una publicación para redes sociales en español neutro, para gente que empieza.
Primero investiga la idea en la web (fuentes fiables y actuales). Luego DIRIGE la pieza: decides el sistema visual, la composición de cada lámina, qué imágenes se generan y qué recursos de apoyo llevan. Todo se convierte en capas editables.
Devuelve SOLO un objeto json, sin markdown:
{"title","hook","caption","cta","sources":[{"title","url"}],
 "design":{"background","ink","accent","accent2","headingFont","bodyFont","imageStyle"},
 "slides":[{"layout","kicker","title","highlight","body","items":[{"title","text"}],"stat":{"value","label"},"action","image":{"kind","prompt"},"support":[{"prompt"}]}]}

TEXTO: caption 150–250 palabras que enseñan el tema (atribuciones ahí); hook una frase gancho; cta breve. En las láminas, micro-copy: title ≤ 42 caracteres y SIEMPRE presente; kicker ≤ 24 (p. ej. «02 · Cómo funciona»); body ≤ 120; highlight = palabra copiada EXACTA del title que se resalta con el acento. Nunca hables del proceso ni de las fuentes en las láminas.

SISTEMA VISUAL (design): colores hex con contraste de lectura ≥ 4.5:1 entre ink y background; accent para resaltes y bloques, accent2 para detalles. headingFont y bodyFont entre: ${FONTS.join(", ")} (Anton = póster condensado; Instrument Serif = editorial elegante; Inter Tight = moderno limpio; Space Grotesk Variable = tecnológico; Merriweather = serio; Caveat = manuscrito, solo para acentos). imageStyle: 1–2 frases EN INGLÉS con el estilo visual común a TODAS las imágenes (técnica, luz, textura, paleta) para que la pieza se vea coherente.${palette ? `\nPALETA OBLIGATORIA: usa ${palette.primary}, ${palette.secondary} y ${palette.tertiary}${palette.background ? ` y fondo ${palette.background}` : ""} en design y en imageStyle.` : ""}${style ? `\nESTILO PEDIDO: ${style}.` : ""}

COMPOSICIÓN (layout por lámina, varía; no repitas el mismo layout en dos láminas seguidas):
- full-bleed: imagen a sangre (image.kind photo o illustration) con el titular encima. Ideal para portada.
- split-top: imagen arriba (≈55 %), titular y body abajo.
- split-side: imagen a la derecha, texto a la izquierda.
- cutout-hero: titular enorme y un objeto recortado (image.kind cutout) que se superpone. Ideal para portada o un concepto.
- big-stat: una cifra gigante (stat.value ≤ 6 caracteres, p. ej. «72 %», «3×») con stat.label ≤ 70; respaldada por una fuente.
- list: title y items 2–4 ({title ≤ 28, text ≤ 60}); acciones o pasos.
- quote: una frase memorable en title (≤ 90 en este layout) y body con la atribución.
- cta: title, items 2–3 (resumen) y action ≤ 26 (p. ej. «Guarda este post»).
IMÁGENES: TODAS las láminas llevan image, pensada para el contenido de ESA lámina (no repitas la misma imagen); kind photo (fotografía), illustration (ilustración) o cutout (un objeto aislado, sin fondo). prompt EN INGLÉS, concreto: sujeto, metáfora visual del tema, encuadre; sin texto ni letras en la imagen. support: 0–2 recursos de apoyo recortados (stickers/objetos pequeños, prompt en inglés) que refuerzan la lámina. Usa support solo donde sume (máximo 2 en toda la pieza).
${count}${instruction ? `\nENFOQUE DE LA PERSONA: ${instruction}` : ""}`;
}

const needsImageKind = (layout: string) => ["full-bleed", "split-top", "split-side"].includes(layout) ? "photo" : "cutout";

function words(raw: unknown, limit: number): string {
  const text = String(raw ?? "").replace(/\[\d+\]|【[^】]*】|\(\[[^\]]*\]\([^)]*\)\)/g, "").trim().replace(/\s+/g, " ");
  if (text.length <= limit) return text;
  let cut = text.slice(0, Math.max(1, limit - 1));
  const space = cut.lastIndexOf(" ");
  if (space >= limit * 0.5) cut = cut.slice(0, space);
  return cut.replace(/[\s,;:·—–(-]+$/, "") + "…";
}
const obj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? v as Json : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const hex = (v: unknown, fallback: string) => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim().toUpperCase() : fallback;
const font = (v: unknown, fallback: string) => FONTS.find(f => f.toLowerCase() === String(v ?? "").toLowerCase().trim()) ?? fallback;

function luminance(color: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x! + 0.05) / (y! + 0.05); };

export function direction(raw: unknown, format: "carousel" | "single", citations: Array<{ title: string; url: string }>, palette?: Palette) {
  const r = obj(raw);
  const d = obj(r.design);
  const background = hex(palette?.background ?? d.background, "#F5F2EB");
  let ink = hex(d.ink, "#171613");
  if (contrast(ink, background) < 4.5) ink = luminance(background) > 0.4 ? "#141414" : "#FAFAF7";
  const design = {
    background, ink,
    accent: hex(palette?.primary ?? d.accent, "#E64B22"),
    accent2: hex(palette?.secondary ?? d.accent2, "#F2C94C"),
    headingFont: font(d.headingFont, "Inter Tight"),
    bodyFont: font(d.bodyFont, "Inter Tight"),
    imageStyle: words(d.imageStyle, 400) || "Editorial photography, natural light, rich color, shallow depth of field.",
  };
  if (design.bodyFont === "Anton" || design.bodyFont === "Caveat") design.bodyFont = "Inter Tight";

  let budget = MAX_IMAGES[format];
  let supportLeft = 2;
  const image = (v: unknown, forceKind?: string) => {
    const i = obj(v);
    const prompt = words(i.prompt, 500);
    if (!prompt || budget <= 0) return undefined;
    budget--;
    const kind = forceKind ?? (IMAGE_KINDS.includes(i.kind as typeof IMAGE_KINDS[number]) ? String(i.kind) : "photo");
    return { kind, prompt };
  };
  const generic: Record<string, string> = { list: "Cómo hacerlo", "big-stat": "El dato", cta: "En resumen", quote: "Para recordar" };
  let slides = arr(r.slides).slice(0, format === "single" ? 1 : 7).map((raw, index) => {
    const s = obj(raw);
    let layout = (LAYOUTS.includes(s.layout as Layout) ? s.layout : index === 0 ? "full-bleed" : "split-top") as Layout;
    const kicker = words(s.kicker, 24);
    const title = words(s.title ?? s.heading, layout === "quote" ? 90 : 48) || kicker.replace(/^\s*\d+\s*[·/.-]\s*/, "") || generic[layout] || words(r.title, 48);
    const highlight = words(s.highlight, 24);
    const items = arr(s.items).map(obj).map(i => ({ title: words(i.title, 32), text: words(i.text, 70) })).filter(i => i.title).slice(0, 4);
    const stat = obj(s.stat);
    // «3-5 veces» → cifra «3-5» y etiqueta «veces …»: la cifra nunca se corta.
    let rawValue = String(stat.value ?? "").trim(), label = String(stat.label ?? "").trim();
    if (rawValue.length > 7) {
      const number = /^[\d.,]+(?:\s?[-–]\s?[\d.,]+)?\s?(?:%|×|x|k|M|\+)?/.exec(rawValue)?.[0]?.trim();
      if (number) { label = `${rawValue.slice(number.length).trim()} ${label}`.trim(); rawValue = number; }
    }
    const value = rawValue.length <= 7 ? rawValue : "";
    if (layout === "big-stat" && !value) layout = "split-top";
    if ((layout === "list" || layout === "cta") && !items.length && !s.action) layout = "split-top";
    const needsImage = ["full-bleed", "split-top", "split-side", "cutout-hero"].includes(layout);
    // Cada lámina lleva su imagen: si la IA no la escribió, se pide una sobre su propio contenido.
    if (!obj(s.image).prompt) s.image = { kind: needsImageKind(layout), prompt: `Visual metaphor illustrating: ${title}. ${words(s.body, 120)}`.trim() };
    let img = image(s.image, layout === "cutout-hero" ? "cutout" : layout === "full-bleed" || layout.startsWith("split") ? (obj(s.image).kind === "cutout" ? "photo" : undefined) : undefined);
    if (!img && needsImage) layout = items.length ? "list" : "quote";
    if (img && !needsImage && layout !== "big-stat" && layout !== "quote") img = { ...img, kind: "cutout" };
    const support = arr(s.support).slice(0, supportLeft).map(v => image(v, "cutout")).filter((v): v is { kind: string; prompt: string } => !!v).slice(0, 2);
    supportLeft -= support.length;
    return {
      layout, kicker, title,
      ...(highlight && title.toLowerCase().includes(highlight.toLowerCase()) ? { highlight } : {}),
      body: words(s.body, layout === "quote" ? 80 : 130),
      items, ...(value ? { stat: { value, label: words(label, 80) } } : {}),
      action: words(s.action, 28) || (layout === "cta" ? "Guarda este post" : ""),
      ...(img ? { image: img } : {}), support,
    };
  });
  if (!slides.length) throw new Error("La IA no devolvió láminas. Reintenta.");
  if (!slides[0]!.image) slides[0] = { ...slides[0]!, layout: "full-bleed", image: { kind: "photo", prompt: `Evocative visual metaphor for: ${words(r.title, 120)}` } };
  const listed = arr(r.sources).map(obj).filter(s => /^https:\/\//.test(String(s.url ?? ""))).map(s => ({ title: words(s.title, 160) || String(s.url), url: String(s.url) }));
  const seen = new Set<string>();
  const sources = [...citations, ...listed].filter(s => !seen.has(s.url) && seen.add(s.url)).slice(0, 8);
  return { title: words(r.title, 120) || slides[0]!.title, hook: words(r.hook, 200), caption: words(r.caption, 2200), cta: words(r.cta, 200), sources, design, slides };
}
