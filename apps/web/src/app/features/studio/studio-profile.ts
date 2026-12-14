import type { CarouselPalette } from "@polyedro/contracts";
import type { IconName } from "../../shared/icon.component";
import { CAROUSEL_STYLES, type StudioStyleId } from "./studio.service";

/** Para qué publica la persona: cambia ejemplos, campos, estilos recomendados y la guía a la IA. */
export type ContentType = "personal" | "technical" | "product";

export type ContentTypeInfo = {
  id: ContentType;
  label: string;
  detail: string;
  icon: IconName;
  placeholder: string;
  examples: string[];
  /** Estilos que mejor funcionan para este tipo, de más a menos. */
  styles: StudioStyleId[];
  /** Qué pedirle a la IA, en una frase. */
  guidance: string;
};

export const CONTENT_TYPES: ContentTypeInfo[] = [
  {
    id: "personal", label: "Marca personal", detail: "Consejos, opiniones e historias para redes", icon: "megaphone",
    placeholder: "¿Qué quieres contar? Un consejo, una lección, una opinión…",
    examples: ["3 hábitos que me ayudaron a ser constante", "Lo que aprendí en mi primer año como freelance", "Por qué dejé de publicar todos los días"],
    styles: ["photo-editorial", "zine-process", "sticker-desk", "editorial-paper", "retro-postit", "naive-imperfect", "mixed-media", "fluid-editorial"],
    guidance: "Publicación de marca personal para redes: tono cercano y en primera persona, una idea por lámina, frases cortas que inviten a guardar o comentar.",
  },
  {
    id: "technical", label: "Técnico", detail: "Tutoriales, comparativas y datos", icon: "code",
    placeholder: "Un tema técnico, una comparación o pega un enlace…",
    examples: ["API REST vs MCP: por qué cambia cómo conectamos servicios", "Supabase vs Firebase: cuál conviene para tu proyecto", "Cómo funciona un índice en una base de datos"],
    styles: ["web-card", "anatomy-grid", "data-editorial", "swiss-editorial", "swiss-grid", "paper-folder", "desk-photo", "composition-guide"],
    guidance: "Publicación técnica y educativa: explica paso a paso con precisión, usa comparaciones, cifras y esquemas claros, sin relleno.",
  },
  {
    id: "product", label: "Producto", detail: "Precio, detalles y fotos de lo que vendes", icon: "camera",
    placeholder: "Qué hace especial a tu producto: materiales, tallas, para quién es…",
    examples: [],
    styles: ["photo-editorial", "composition-guide", "desk-photo", "editorial-paper", "fluid-editorial", "clay-editorial", "swiss-grid", "sticker-desk"],
    guidance: "Publicación de producto para vender: el producto es el protagonista de cada lámina, con su precio y sus detalles (medidas, materiales, colores, tallas) claros y legibles; nada de personas tapando el producto en la portada; cierra con cómo comprarlo.",
  },
];

export const contentTypeInfo = (id: ContentType) => CONTENT_TYPES.find(t => t.id === id) ?? CONTENT_TYPES[0]!;

/** Datos de producto que se convierten en la idea que lee la IA. */
export type ProductFields = { name: string; price: string; details: string };

export function productIdea(p: ProductFields): string {
  return [p.name.trim() && `Producto: ${p.name.trim()}`, p.price.trim() && `Precio: ${p.price.trim()}`, p.details.trim() && `Detalles: ${p.details.trim()}`].filter(Boolean).join("\n");
}

/* ── Referencias: rasgos visuales medidos en el navegador ─────────────────── */

/** Rasgos de 0 a 1: luminosidad, contraste, saturación, calidez y textura (foto vs plano). */
export type VisualTraits = { light: number; contrast: number; sat: number; warm: number; texture: number };

const SIZE = 72;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("No se pudo leer la imagen."));
    img.src = src;
  });
}

function pixels(img: HTMLImageElement): Uint8ClampedArray {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE; canvas.height = Math.round(SIZE * 1.25);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}

export async function measure(src: string): Promise<VisualTraits> {
  const data = pixels(await loadImage(src));
  const w = SIZE, n = data.length / 4, lum = new Float32Array(n);
  let sumL = 0, sumS = 0, sumWarm = 0;
  for (let i = 0; i < n; i++) {
    const r = data[i * 4]! / 255, g = data[i * 4 + 1]! / 255, b = data[i * 4 + 2]! / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    lum[i] = l; sumL += l; sumS += max === 0 ? 0 : (max - min) / max; sumWarm += r - b;
  }
  const light = sumL / n;
  let varL = 0, edges = 0;
  for (let i = 0; i < n; i++) {
    varL += (lum[i]! - light) ** 2;
    const right = i % w < w - 1 ? lum[i + 1]! : lum[i]!, down = i + w < n ? lum[i + w]! : lum[i]!;
    const d = Math.abs(lum[i]! - right) + Math.abs(lum[i]! - down);
    if (d > 0.02 && d < 0.25) edges++; // gradación fina: típico de foto real, no de color plano
  }
  return { light, contrast: Math.min(1, Math.sqrt(varL / n) * 3), sat: sumS / n, warm: Math.max(0, Math.min(1, sumWarm / n * 2.5 + 0.5)), texture: edges / n };
}

export function average(list: VisualTraits[]): VisualTraits {
  const keys: Array<keyof VisualTraits> = ["light", "contrast", "sat", "warm", "texture"];
  return Object.fromEntries(keys.map(k => [k, list.reduce((a, t) => a + t[k], 0) / list.length])) as VisualTraits;
}

const WEIGHTS: VisualTraits = { light: 1.4, contrast: 0.8, sat: 1.2, warm: 0.8, texture: 1.6 };

function similarity(a: VisualTraits, b: VisualTraits): number {
  let d = 0, wsum = 0;
  for (const k of Object.keys(WEIGHTS) as Array<keyof VisualTraits>) { d += WEIGHTS[k] * (a[k] - b[k]) ** 2; wsum += WEIGHTS[k]; }
  return 1 - Math.min(1, Math.sqrt(d / wsum) * 2.2);
}

/** Describe en palabras lo que se ve en las referencias. */
export function describe(t: VisualTraits): string {
  const parts = [
    t.light > 0.62 ? "fondos claros" : t.light < 0.35 ? "tonos oscuros" : "luz media",
    t.texture > 0.34 ? "foto real" : t.texture < 0.2 ? "color plano" : "mezcla de foto y gráfico",
    t.sat > 0.45 ? "colores intensos" : t.sat < 0.18 ? "colores suaves" : t.warm > 0.62 ? "tonos cálidos" : "tonos fríos",
  ];
  return parts.join(", ");
}

const styleTraits = new Map<string, Promise<VisualTraits | null>>();
function traitsOfStyle(id: string, image: string) {
  if (!styleTraits.has(id)) styleTraits.set(id, measure(image).catch(() => null));
  return styleTraits.get(id)!;
}

export type StyleSuggestion = { id: StudioStyleId; score: number; reason: string };

/**
 * Ordena los estilos: con referencias pesa sobre todo el parecido visual; sin
 * ellas, lo que mejor funciona para el tipo de contenido.
 */
export async function recommendStyles(
  type: ContentType,
  refs: VisualTraits | null,
  extra: Array<{ id: StudioStyleId; detail: string; image: string; profiles: string[] }> = [],
): Promise<StyleSuggestion[]> {
  const info = contentTypeInfo(type);
  const fit = (id: StudioStyleId) => { const i = info.styles.indexOf(id); return i < 0 ? 0 : 1 - i / (info.styles.length + 2); };
  const all = [
    ...CAROUSEL_STYLES.map(s => ({ id: s.id as StudioStyleId, detail: s.detail, image: s.image, customFit: -1 })),
    ...extra
      .filter(s => !s.profiles.length || s.profiles.includes(type))
      .map(s => ({ id: s.id, detail: s.detail || "Estilo del estudio", image: s.image, customFit: 0.78 })),
  ];
  const scored = await Promise.all(all.map(async s => {
    const t = refs && s.image ? await traitsOfStyle(s.id, s.image) : null;
    const sim = refs && t ? similarity(refs, t) : 0;
    const baseFit = s.customFit >= 0 ? s.customFit : fit(s.id);
    const score = refs ? sim * 0.65 + baseFit * 0.35 : baseFit;
    const reason = refs && sim > 0.55
      ? (baseFit > 0 ? `Se parece a tus referencias y va bien para ${info.label.toLowerCase()}` : "Se parece a tus referencias")
      : baseFit > 0.7 ? `De los que mejor funcionan para ${info.label.toLowerCase()}` : s.detail;
    return { id: s.id, score, reason };
  }));
  return scored.sort((a, b) => b.score - a.score);
}

/** Tres colores dominantes y distintos de una o varias imágenes: oscuro, acento y claro. */
export async function extractPalette(sources: string[]): Promise<CarouselPalette | null> {
  const buckets = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (const src of sources) {
    const data = pixels(await loadImage(src));
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3]! < 128) continue; // ignora lo transparente de un logo
      const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!, key = `${r >> 5}-${g >> 5}-${b >> 5}`;
      const e = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
      e.n++; e.r += r; e.g += g; e.b += b; buckets.set(key, e);
    }
  }
  const colors = [...buckets.values()].filter(e => e.n > 3).map(e => ({ n: e.n, r: e.r / e.n, g: e.g / e.n, b: e.b / e.n }));
  if (!colors.length) return null;
  const lum = (c: { r: number; g: number; b: number }) => (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
  const sat = (c: { r: number; g: number; b: number }) => { const mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b); return mx ? (mx - mn) / mx : 0; };
  const hex = (c: { r: number; g: number; b: number }) => "#" + [c.r, c.g, c.b].map(v => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
  // Si la imagen no trae un oscuro o un claro (un logo de un color), se completa con tinta y papel neutros.
  const dark = [...colors].filter(c => lum(c) < 0.3).sort((a, b) => b.n - a.n)[0];
  const light = [...colors].filter(c => lum(c) > 0.78).sort((a, b) => b.n - a.n)[0];
  const accent = [...colors].filter(c => lum(c) > 0.15 && lum(c) < 0.85).sort((a, b) => sat(b) * Math.sqrt(b.n) - sat(a) * Math.sqrt(a.n))[0] ?? colors[0]!;
  return { primary: dark ? hex(dark) : "#171613", secondary: hex(accent), tertiary: light ? hex(light) : "#F5F2EB" };
}

/** Reduce una imagen subida para guardarla: JPEG para referencias, PNG (con transparencia) para logos. */
export async function shrink(file: Blob, max: number, type: "image/jpeg" | "image/png"): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * k); canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL(type, 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ── Kit de marca: se guarda en este navegador por marca ──────────────────── */

/** Datos de la tienda, para cerrar las publicaciones de producto con cómo comprar. */
export type StoreInfo = { url?: string; whatsapp?: string; city?: string; shipping?: string; payments?: string };

export type BrandKit = {
  name?: string;
  handle?: string;
  /** A qué se dedica o qué vende, en una frase. */
  bio?: string;
  logo?: string;
  palette: CarouselPalette;
  useColors: boolean;
  type: ContentType;
  /** Referencias de marca (data URL JPEG pequeñas): se usan si una publicación no trae las suyas. */
  refs?: string[];
  store?: StoreInfo;
  /** Brief de marca: opcional; cuanto más completo, más afinadas salen las publicaciones. */
  brief?: BrandBrief;
  /** Usar el color de acento de la marca en la propia app (botones, activos). */
  appColors?: boolean;
};

/** Lo que una agencia preguntaría antes de diseñar. Todo opcional. */
export type BrandBrief = { /** Brief completo pegado por quien ya lo tiene. */ raw?: string; audience?: string; offer?: string; tone?: string; pillars?: string; differentiator?: string; goal?: string; avoid?: string };

export const BRIEF_FIELDS: { key: keyof BrandBrief; short: string; label: string; help: string; placeholder: string; chips: string[] }[] = [
  { key: "audience", short: "Público", label: "¿A quién le hablas?", help: "Quién te compra o te sigue: edad, situación, qué le preocupa.", placeholder: "Mujeres de 25 a 40 que decoran su primera casa", chips: ["Emprendedores que empiezan", "Profesionales con poco tiempo", "Mamás y papás primerizos", "Estudiantes", "Pequeñas empresas"] },
  { key: "offer", short: "Oferta", label: "¿Qué ofreces?", help: "Tus productos o servicios principales.", placeholder: "Tazas, platos y jarrones de cerámica hechos a mano", chips: ["Productos hechos a mano", "Servicios de consultoría", "Cursos y mentorías", "Ropa y accesorios", "Software o apps"] },
  { key: "tone", short: "Tono", label: "¿Cómo hablas?", help: "El tono de tus textos.", placeholder: "Cercano y cálido, con humor suave", chips: ["Cercano y cálido", "Directo y sin rodeos", "Experto y didáctico", "Divertido", "Elegante y sobrio", "Inspirador"] },
  { key: "pillars", short: "Temas", label: "¿De qué temas publicas?", help: "3 o 4 temas que repites: así el contenido tiene coherencia.", placeholder: "Proceso de taller, cuidado de la cerámica, ideas para tu mesa", chips: ["Detrás de cámaras", "Consejos prácticos", "Casos y resultados", "Mi historia", "Novedades y lanzamientos", "Errores comunes"] },
  { key: "differentiator", short: "Diferencia", label: "¿Por qué tú y no otro?", help: "Lo que te hace distinto.", placeholder: "Cada pieza es única y se hornea en Lima", chips: ["Hecho a mano", "Envío rápido", "Precio justo", "Años de experiencia", "Sostenible", "Atención personal"] },
  { key: "goal", short: "Objetivo", label: "¿Qué buscas con tus publicaciones?", help: "Lo que quieres que haga quien te ve.", placeholder: "Que me escriban por WhatsApp para pedir", chips: ["Vender más", "Ganar seguidores", "Que me escriban", "Posicionarme como experto", "Llevar tráfico a mi web"] },
  { key: "avoid", short: "Evitar", label: "¿Qué evitar?", help: "Palabras, temas o estilos que no van contigo.", placeholder: "Nada de lenguaje agresivo de ventas ni emojis", chips: ["Lenguaje agresivo de ventas", "Demasiados emojis", "Tecnicismos", "Promesas exageradas"] },
];

export function briefProgress(kit: BrandKit): number {
  // Un brief pegado cuenta como el brief completo.
  const brief = kit.brief?.raw?.trim() ? BRIEF_FIELDS.map(() => "x") : BRIEF_FIELDS.map(f => kit.brief?.[f.key]);
  const filled = [kit.name, kit.bio, kit.logo, kit.refs?.length ? "x" : "", ...brief].filter(v => v && String(v).trim()).length;
  return Math.round(filled / (4 + BRIEF_FIELDS.length) * 100);
}

const DEFAULT_KIT: BrandKit = { palette: { primary: "#171613", secondary: "#E85527", tertiary: "#F5F2EB" }, useColors: false, type: "personal" };

/** El kit que se está editando ahora mismo (antes de que el guardado diferido llegue a localStorage). */
const liveKits = new Map<string, BrandKit>();
export function setLiveKit(brandId: string, kit: BrandKit) { liveKits.set(brandId, kit); }

export function loadKit(brandId: string): BrandKit {
  const live = liveKits.get(brandId);
  if (live) return live;
  try { return { ...DEFAULT_KIT, ...JSON.parse(localStorage.getItem(`polyedro-brand-kit:${brandId}`) ?? "{}") }; }
  catch { return { ...DEFAULT_KIT }; }
}

/** Guarda el kit en este navegador; false si no cupo (demasiadas imágenes). */
export function saveKit(brandId: string, kit: BrandKit): boolean {
  try { localStorage.setItem(`polyedro-brand-kit:${brandId}`, JSON.stringify(kit)); return true; } catch { return false; }
}

/** Lo que la IA debe saber de la marca: nombre real (o ninguno), a qué se dedica y, en producto, cómo comprar. */
export function brandContext(kit: BrandKit, type: ContentType): string {
  const n = kit.name?.trim(), parts = [n ? `La marca se llama «${n}»: si aparece un nombre de marca, usa exactamente ese.` : "No escribas ningún nombre de marca ni de empresa inventado."];
  if (kit.handle?.trim()) parts.push(`Su usuario es ${kit.handle.trim().startsWith("@") ? kit.handle.trim() : "@" + kit.handle.trim()}.`);
  if (kit.bio?.trim()) parts.push(`A qué se dedica: ${kit.bio.trim()}.`);
  const b = kit.brief ?? {}, line = (label: string, v?: string) => { if (v?.trim()) parts.push(`${label}: ${v.trim().slice(0, 160)}.`); };
  line("Público", b.audience); line("Qué ofrece", b.offer); line("Tono de los textos", b.tone); line("Temas de la marca", b.pillars);
  line("Lo que la hace distinta", b.differentiator); line("Objetivo de la publicación", b.goal); line("Evita", b.avoid);
  if (b.raw?.trim()) parts.push(`Brief de la marca: ${b.raw.trim().replace(/\s+/g, " ").slice(0, 700)}`);
  const st = kit.store;
  if (type === "product" && st) {
    const buy = [st.whatsapp && `WhatsApp ${st.whatsapp}`, st.url && `web ${st.url}`, st.city && `en ${st.city}`, st.shipping && `envíos: ${st.shipping}`, st.payments && `pagos: ${st.payments}`].filter(Boolean);
    if (buy.length) parts.push(`Para comprar (úsalo en la última lámina): ${buy.join(", ")}.`);
  }
  return parts.join(" ");
}

export function kitIsEmpty(kit: BrandKit): boolean {
  return !kit.name && !kit.logo && !kit.refs?.length && !kit.bio && !Object.values(kit.brief ?? {}).some(v => v?.trim());
}

/** Imagen que representa un estilo en el selector: una portada de ejemplo en ese estilo para el tipo elegido (design-lab/estilos-portadas). */
export function styleCover(id: StudioStyleId, type: ContentType): string {
  return `/styles/${type}/${id}.jpg`;
}

/* ── Colores de la marca en la app ─────────────────────────────────────────── */

function luminance(hex: string): number {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
function mix(hex: string, to: string, t: number): string {
  const a = parseInt(hex.slice(1, 7), 16), b = parseInt(to.slice(1, 7), 16);
  const ch = (x: number, y: number) => Math.round(x + (y - x) * t);
  const r = ch(a >> 16, b >> 16), g = ch((a >> 8) & 255, (b >> 8) & 255), bl = ch(a & 255, b & 255);
  return "#" + [r, g, bl].map(v => v.toString(16).padStart(2, "0")).join("");
}

/**
 * Pone el acento de la marca en toda la app. Ajusta el color para que se lea
 * sobre el fondo del tema (aclara en oscuro, oscurece en claro) y elige el
 * texto blanco o negro que va encima.
 */
export function applyBrandAccent(kit: BrandKit | null, theme: "dark" | "light") {
  const root = document.documentElement;
  const hex = kit && kit.appColors !== false && kit.useColors ? kit.palette.secondary : null;
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) { delete root.dataset["brandAccent"]; root.style.removeProperty("--brand-accent"); root.style.removeProperty("--brand-accent-ink"); return; }
  let c = hex, L = luminance(c);
  for (let i = 0; theme === "dark" && L < 0.16 && i < 6; i++) { c = mix(c, "#ffffff", 0.18); L = luminance(c); }
  for (let i = 0; theme === "light" && L > 0.5 && i < 6; i++) { c = mix(c, "#000000", 0.18); L = luminance(c); }
  root.style.setProperty("--brand-accent", c);
  root.style.setProperty("--brand-accent-ink", L > 0.42 ? "#171613" : "#ffffff");
  root.dataset["brandAccent"] = "on";
}
