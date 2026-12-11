import { knowledgeBriefSchema, type KnowledgeBrief } from "@polyedro/contracts";
import type { Database, Json } from "@polyedro/contracts/database";
import type { TopicCategory, TopicDraft, TopicSource } from "../topic/topic.models";

export type RadarRun = Database["public"]["Tables"]["editorial_radar_runs"]["Row"];
export type RadarItem = Database["public"]["Tables"]["editorial_radar_items"]["Row"] & { shared_item?: boolean };

export type RadarCitation = {
  url: string;
  title: string;
  snippet: string;
  author?: string;
  publishedAt?: string;
  siteName?: string;
  evidence?: string;
  discoveredBy?: "searxng" | "tavily" | "gemini";
};

export const RADAR_TZ = "America/El_Salvador";
const FALLBACK_WHY = /hallazgo grounded por gemini|deepseek no redactó/i;

export function editorialToday(now = new Date(), timeZone = RADAR_TZ): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function isStaleRadar(editorialDate: string | null | undefined, now = new Date()): boolean {
  if (!editorialDate) return true;
  return editorialDate < editorialToday(now);
}

export function selectHighlights(items: RadarItem[], limit = 10): RadarItem[] {
  return [...items]
    // `discarded` es el estado de lo que el ranker dejó fuera: vive en su propio
    // apartado y no compite por sitio en la portada.
    .filter((item) => item.status !== "dismissed" && item.status !== "discarded")
    .sort((a, b) => a.position - b.position)
    .slice(0, limit);
}

export function parseCitations(value: Json | null | undefined): RadarCitation[] {
  if (!Array.isArray(value)) return [];
  const out: RadarCitation[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const url = String(row["url"] ?? row["uri"] ?? "").trim();
    if (!url.startsWith("http")) continue;
    out.push({
      url,
      title: String(row["title"] ?? row["publisher"] ?? url).trim() || url,
      snippet: String(row["snippet"] ?? row["text"] ?? "").trim(),
      ...(typeof row["author"]==="string"?{author:row["author"]}:{}),
      ...(typeof row["publishedAt"]==="string"?{publishedAt:row["publishedAt"]}:{}),
      ...(typeof row["siteName"]==="string"?{siteName:row["siteName"]}:{}),
      ...(typeof row["evidence"]==="string"?{evidence:row["evidence"]}:{}),
      ...(["searxng","tavily","gemini"].includes(String(row["discoveredBy"])) ? {discoveredBy:row["discoveredBy"] as "searxng"|"tavily"|"gemini"} : {}),
    });
  }
  return out;
}

export function parseKnowledgeBrief(value: Json | null | undefined): KnowledgeBrief | undefined {
  const parsed = knowledgeBriefSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

export function briefIsRich(brief?: KnowledgeBrief): boolean {
  return (brief?.claims.length ?? 0) >= 4;
}

export function isFallbackWhy(text: string | null | undefined): boolean {
  return !!text && FALLBACK_WHY.test(text);
}

export function primerOf(item: RadarItem): string {
  return (item.primer_es ?? "").trim();
}

export function ledeOf(item: RadarItem): string {
  return primerOf(item) || item.summary_es;
}

export function previewTakeaways(item: RadarItem, limit = 3): string[] {
  const summary = item.summary_es.trim().toLowerCase();
  return item.takeaways
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line.toLowerCase() !== summary)
    .slice(0, limit);
}

export function showWhy(item: RadarItem): boolean {
  const why = item.why_it_matters.trim();
  if (!why || isFallbackWhy(why)) return false;
  return why.toLowerCase() !== item.summary_es.trim().toLowerCase();
}

export function citationsAsTopicSources(item: RadarItem): TopicSource[] {
  const citations = parseCitations(item.citations);
  const sources = citations.map((citation): TopicSource => ({
    title: citation.title,
    url: citation.url,
    snippet: citation.snippet,
    origin: "search",
    siteName: item.publisher,
  }));
  if (!sources.some((source) => source.url === item.canonical_url)) {
    sources.unshift({
      title: item.title,
      url: item.canonical_url,
      snippet: item.summary_es,
      origin: "search",
      siteName: item.publisher,
    });
  }
  return sources;
}

/** Por qué el ranker dejó fuera un tema, en castellano. La clave es el motivo
 *  crudo que guarda `discard_reason`; uno desconocido se muestra tal cual en
 *  vez de desaparecer, que es como se detecta un motivo nuevo sin traducir. */
const DISCARD_REASON: Record<string, string> = {
  "low-score": "No llegó al corte",
  "no-slot": "Bueno, pero sin hueco",
  "repeat-title": "Repetía algo de estas dos semanas",
  "repeat-url": "La misma página con otro titular",
  "repeat-angle": "El mismo ángulo ya publicado",
  "repeat-entities": "La misma historia, otra redacción",
  blocked: "Ya pasó por el radar",
  "hostname-title": "Sin titular editorial",
};

export function discardReasonLabel(reason: string): string {
  return DISCARD_REASON[reason] ?? reason;
}

/**
 * Lo que el ranker dejó fuera en esta corrida, de más a menos cerca de entrar.
 *
 * Son temas completos —gancho, primer, fuentes, brief—, así que se abren en el
 * mismo lector que los demás y se pueden rescatar. El estado `discarded` es del
 * RADAR; `dismissed` sigue siendo tuyo, y esa diferencia es la que hace que
 * revisarlos aquí no bloquee que el tema vuelva mañana.
 */
export function selectDiscarded(items: RadarItem[]): RadarItem[] {
  return items
    .filter((item) => item.status === "discarded")
    .sort((a, b) => b.score - a.score);
}

/** Los tres registros con los que se puede abrir la pieza. */
export type HookAngle = { angle: "tension" | "sorpresa" | "utilidad"; text: string };

const HOOK_ANGLE_LABEL: Record<HookAngle["angle"], string> = {
  tension: "Tensión",
  sorpresa: "Sorpresa",
  utilidad: "Utilidad",
};

export function hookAngleLabel(angle: string): string {
  return HOOK_ANGLE_LABEL[angle as HookAngle["angle"]] ?? angle;
}

/** Las entradas que escribió el editor. El radar guarda como máximo tres y la
 *  columna es jsonb, así que lo que llega puede ser cualquier cosa: se filtra
 *  aquí en vez de confiar en el tipo. */
export function hookAnglesOf(item: RadarItem): HookAngle[] {
  const raw = item.hook_angles;
  if (!Array.isArray(raw)) return [];
  const out: HookAngle[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const angle = (entry as Record<string, unknown>)["angle"];
    const text = (entry as Record<string, unknown>)["text"];
    if (typeof angle !== "string" || typeof text !== "string") continue;
    if (!(angle in HOOK_ANGLE_LABEL) || !text.trim()) continue;
    out.push({ angle: angle as HookAngle["angle"], text: text.trim() });
    if (out.length === 3) break;
  }
  return out;
}

/** La frase con la que se abre el video o el post. Los temas anteriores a los
 *  tres ángulos solo tienen `social_hook`; los nuevos traen los dos. */
export function hookOf(item: RadarItem): string {
  const stored = (item.social_hook ?? "").trim();
  if (stored) return stored;
  return hookAnglesOf(item)[0]?.text ?? "";
}

/** Lo que promete el resumen. Una noticia cuenta qué pasó; un fundamento, qué es;
 *  un cómo-se-hace, qué resuelve. Es la primera etiqueta que lee el redactor. */
function summaryLabel(topicCategory: string): string {
  switch (topicCategory) {
    case "how-to": return "Qué resuelve";
    case "explainer": return "Qué es y cómo funciona";
    default: return "Qué pasó";
  }
}

export function buildRadarSourceMaterial(item: RadarItem): string {
  const takeaways = item.takeaways.filter(Boolean).map((line) => `- ${line}`).join("\n");
  const citations = parseCitations(item.citations)
    .map((citation) => `- ${citation.title} — ${citation.url}`)
    .join("\n");
  const primer = primerOf(item);
  const hook = hookOf(item);
  return [
    item.title,
    "",
    hook ? `Gancho: ${hook}` : "",
    primer ? `Qué es:\n${primer}` : "",
    item.summary_es ? `${summaryLabel(item.topic_category)}:\n${item.summary_es}` : "",
    showWhy(item) ? `Por qué importa: ${item.why_it_matters}` : "",
    item.suggested_angle ? `Ángulo: ${item.suggested_angle}` : "",
    takeaways ? `Takeaways:\n${takeaways}` : "",
    citations ? `Fuentes:\n${citations}` : `Fuente: ${item.canonical_url}`,
  ].filter((block) => block.length > 0).join("\n\n");
}

export function radarItemToDraft(item: RadarItem, brandId?: string): TopicDraft {
  const category = (["news", "problem-solved", "ranking", "field-notes", "how-to", "explainer"] as TopicCategory[]).includes(item.topic_category as TopicCategory)
    ? item.topic_category as TopicCategory
    : "news";
  return {
    id: crypto.randomUUID(),
    ...(brandId ? { brandId } : {}),
    title: item.title.slice(0, 120),
    category,
    body: buildRadarSourceMaterial(item),
    sources: citationsAsTopicSources(item),
    keyTakeaways: item.takeaways.filter(Boolean).slice(0, 8),
    knowledgeBrief: parseKnowledgeBrief(item.knowledge_brief),
    createdAt: new Date().toISOString(),
    radarItemId: item.id,
  };
}

export function sourceAge(publishedAt: string | null, now = new Date()): string {
  if (!publishedAt) return "sin fecha";
  const hours = Math.max(0, Math.round((now.getTime() - Date.parse(publishedAt)) / 3_600_000));
  if (hours < 24) return `hace ${Math.max(1, hours)} h`;
  return `hace ${Math.round(hours / 24)} d`;
}

/** Qué carril del perfil trajo el tema. El id es el del radar-profile.json;
 *  lo que no reconocemos se enseña tal cual en vez de mentir con un genérico. */
const LANE_LABELS: Record<string, string> = {
  "business": "Negocios y startups",
  "marketing": "Marketing y creadores",
  "economy": "Economía y consumo",
  "science-health": "Ciencia, salud y bienestar",
  "climate-energy": "Clima, energía y agricultura",
  "education-work": "Educación y trabajo",
  "design-culture": "Diseño y cultura",
  "hype-lanzamientos": "Lanzamientos",
  "hype-industria": "Industria",
  "hype-fx": "Video y FX",
  "hype-devtools": "Herramientas",
  "stack-flutter": "Flutter",
  "google-dev": "Google",
  "stack-web": "Angular y TS",
  // El carril "stack" se partió en tres, pero los temas ya guardados llevan su
  // id en `category`: sin esta entrada se enseñaría el id crudo.
  "stack": "Mi stack",
  "fundamentos-arquitectura": "Arquitectura",
  "fundamentos-datos": "Datos",
  "fundamentos-internals": "Por dentro",
  "fundamentos-oficio": "Oficio",
  "how-to": "Cómo se hace",
};

export function laneLabel(value: string): string {
  return LANE_LABELS[value] ?? value;
}

/** Los carriles presentes en un conjunto, en el orden del perfil, para poder
 *  filtrar por lo que hay de verdad y no por una lista fija que envejece. */
export function lanesPresent(items: RadarItem[]): string[] {
  const order = Object.keys(LANE_LABELS);
  const found = [...new Set(items.map((item) => item.category))];
  return found.sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    return (ia < 0 ? order.length : ia) - (ib < 0 ? order.length : ib);
  });
}

/**
 * El filtro `or` de PostgREST se parsea con comas y paréntesis, y usa `*` como
 * comodín: un término de búsqueda que los lleve rompe la consulta entera. Esto
 * no es defensa contra un atacante —RLS ya cubre eso— sino contra escribir un
 * paréntesis en el buscador y ver un error en vez de resultados.
 */
export function searchTerm(raw: string | null | undefined): string {
  return (raw ?? "").replace(/[,()*\\%]/g, " ").trim().slice(0, 80);
}

export function topicCategoryLabel(value: string): string {
  switch (value) {
    case "problem-solved": return "Problema resuelto";
    case "ranking": return "Ranking";
    case "field-notes": return "Notas de campo";
    case "how-to": return "Cómo se hace";
    case "explainer": return "Cómo funciona";
    default: return "Noticias";
  }
}

export type CreativeAngleId = "debate" | "practical" | "launch" | "architecture";

export const CREATIVE_ANGLES: ReadonlyArray<{
  id: CreativeAngleId;
  label: string;
  shortLabel: string;
  emoji: string;
}> = [
  { id: "debate", label: "Debate / Cambio en la industria", shortLabel: "Debate", emoji: "🔥" },
  { id: "practical", label: "Caso práctico paso a paso", shortLabel: "Caso práctico", emoji: "🛠️" },
  { id: "launch", label: "Lanzamiento clave", shortLabel: "Lanzamiento", emoji: "🚀" },
  { id: "architecture", label: "Error común / Arquitectura", shortLabel: "Arquitectura", emoji: "💡" },
];

export function creativeAngleOf(item: RadarItem): CreativeAngleId {
  const breakdown = item.score_breakdown;
  if (breakdown && typeof breakdown === "object" && !Array.isArray(breakdown)) {
    const raw = (breakdown as Record<string, unknown>)["creative_angle"];
    if (raw === "debate" || raw === "practical" || raw === "launch" || raw === "architecture") {
      return raw;
    }
  }
  const text = `${item.title ?? ""} ${item.summary_es ?? ""} ${item.suggested_angle ?? ""}`.toLowerCase();
  if (/\b(why |vs\.?|versus|dead|rethinking|migrating|postmortem|trade-?off|debate|controvers|por qu[eé]|mito|cambio)\b/.test(text)) return "debate";
  if (/\b(announcing|introducing|launch|launches|generally available|new in |lanzamiento|presenta|nueva versi[oó]n|v\d+\.0)\b/.test(text)) return "launch";
  if (item.topic_category === "how-to" || item.topic_category === "explainer" || /\b(how to|guide|tutorial|step|paso a paso|gu[ií]a|pr[aá]ctic)\b/.test(text)) return "practical";
  return "architecture";
}

export function creativeAngleMeta(angle: CreativeAngleId) {
  return CREATIVE_ANGLES.find(item => item.id === angle) ?? CREATIVE_ANGLES[3]!;
}

export function idealFormatsOf(item: RadarItem): string[] {
  const breakdown = item.score_breakdown;
  if (breakdown && typeof breakdown === "object" && !Array.isArray(breakdown)) {
    const raw = (breakdown as Record<string, unknown>)["ideal_formats"];
    if (Array.isArray(raw)) {
      const list = raw.filter((v): v is string => typeof v === "string" && v.trim().length > 0).slice(0, 2);
      if (list.length) return list;
    }
  }
  switch (creativeAngleOf(item)) {
    case "debate": return ["Video 60s", "Carrusel comparativo"];
    case "practical": return ["Carrusel paso a paso", "Video 60s"];
    case "launch": return ["Video 60s", "Carrusel novedades"];
    default: return ["Carrusel visual", "Video explicativo"];
  }
}

export function corroborationCountOf(item: RadarItem): number {
  const breakdown = item.score_breakdown;
  if (breakdown && typeof breakdown === "object" && !Array.isArray(breakdown)) {
    const raw = Number((breakdown as Record<string, unknown>)["corroboration_sources"]);
    if (Number.isFinite(raw) && raw >= 1) return Math.round(raw);
  }
  return 1;
}

/* ---------- Card ligera, vista rápida y detalle ---------- */

export type RadarFormat = "video" | "carrusel" | "articulo" | "guia";
export type RadarComplexity = "baja" | "media" | "alta";
export type QuickPoint = { label: string; text: string };
export type RadarAngles = {
  video?: { hook: string; twist: string };
  carrusel?: { slides: string[] };
  articulo?: { question: string };
  guia?: { task: string };
};
export type RadarDetail = {
  complexity: RadarComplexity;
  explanation: string;
  terms: Array<{ term: string; definition: string }>;
  angles: RadarAngles;
};
export type RadarExpansion = { quick?: { points: QuickPoint[] }; detail?: RadarDetail };
export type ExpansionLevel = "quick" | "detail";

const FORMAT_LABELS: Record<RadarFormat, string> = { video: "Video", carrusel: "Carrusel", articulo: "Artículo", guia: "Guía" };
const COMPLEXITY_LABELS: Record<RadarComplexity, string> = { baja: "Se entiende rápido", media: "Tiene matices", alta: "Necesita contexto" };
const COMPLEXITY_DESCRIPTIONS: Record<RadarComplexity, string> = {
  baja: "Tema directo, ideal para explicar en una pieza corta sin mucha introducción.",
  media: "Incluye condiciones, excepciones o contexto técnico que conviene aclarar para no simplificar de más.",
  alta: "Tema profundo o técnico; funciona mejor si primero explicas la base o lo divides en partes.",
};
const CARD_LINE_MAX = 180;

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
function text(value: unknown): string { return typeof value === "string" ? value.trim() : ""; }

/** Una sola línea bajo el título. Los temas anteriores traen resúmenes largos: se corta en la primera frase. */
export function cardLine(item: Pick<RadarItem, "summary_es" | "primer_es">): string {
  const source = (item.summary_es || item.primer_es || "").replace(/\s+/g, " ").trim();
  // Relleno del radar local cuando el feed no trae descripción: no dice nada del tema.
  if (/^abre la publicación original/i.test(source)) return "";
  if (source.length <= CARD_LINE_MAX) return source;
  const sentence = source.match(/^.{40,}?[.!?](?=\s|$)/)?.[0];
  if (sentence && sentence.length <= CARD_LINE_MAX) return sentence;
  const cut = source.slice(0, CARD_LINE_MAX);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), 120)).replace(/[,;:\s]+$/, "") + "…";
}

export function formatLabel(format: RadarFormat): string { return FORMAT_LABELS[format]; }
export function complexityLabel(complexity: RadarComplexity): string { return COMPLEXITY_LABELS[complexity]; }
export function complexityDescription(complexity: RadarComplexity): string { return COMPLEXITY_DESCRIPTIONS[complexity]; }

/** Lo que el radar ya sabe del tema sin abrirlo: complejidad, formatos y cuántas fuentes lo respaldan. */
export function radarSignals(item: RadarItem): { complexity: RadarComplexity | null; formats: RadarFormat[]; sources: number } {
  const breakdown = record(item.score_breakdown);
  const rawComplexity = text(breakdown?.["complexity"]);
  const complexity = (["baja", "media", "alta"] as const).find((value) => value === rawComplexity) ?? null;
  const formats: RadarFormat[] = [];
  const rawFormats = breakdown?.["formats"];
  if (Array.isArray(rawFormats)) for (const value of rawFormats) {
    if ((["video", "carrusel", "articulo", "guia"] as string[]).includes(value) && !formats.includes(value)) formats.push(value as RadarFormat);
  }
  return { complexity, formats, sources: parseCitations(item.citations).length };
}

export function parseExpansion(value: Json | null | undefined): RadarExpansion {
  const root = record(value);
  if (!root) return {};
  const out: RadarExpansion = {};
  const quick = record(root["quick"]);
  if (quick && Array.isArray(quick["points"])) {
    const points = quick["points"].map(record).filter((p): p is Record<string, unknown> => !!p)
      .map((p) => ({ label: text(p["label"]), text: text(p["text"]) })).filter((p) => p.label && p.text);
    if (points.length) out.quick = { points };
  }
  const detail = record(root["detail"]);
  const explanation = text(detail?.["explanation"]);
  if (detail && explanation) {
    const complexity = (["baja", "media", "alta"] as const).find((v) => v === detail["complexity"]) ?? "media";
    const terms = Array.isArray(detail["terms"]) ? detail["terms"].map(record).filter((t): t is Record<string, unknown> => !!t)
      .map((t) => ({ term: text(t["term"]), definition: text(t["definition"]) })).filter((t) => t.term && t.definition) : [];
    const raw = record(detail["angles"]) ?? {};
    const angles: RadarAngles = {};
    const video = record(raw["video"]);
    if (video && text(video["hook"])) angles.video = { hook: text(video["hook"]), twist: text(video["twist"]) };
    const carrusel = record(raw["carrusel"]);
    const slides = Array.isArray(carrusel?.["slides"]) ? (carrusel!["slides"] as unknown[]).map(text).filter(Boolean) : [];
    if (slides.length) angles.carrusel = { slides };
    const articulo = record(raw["articulo"]);
    if (articulo && text(articulo["question"])) angles.articulo = { question: text(articulo["question"]) };
    const guia = record(raw["guia"]);
    if (guia && text(guia["task"])) angles.guia = { task: text(guia["task"]) };
    out.detail = { complexity, explanation, terms, angles };
  }
  return out;
}

/** Los tres formatos que se crean en un clic desde el radar. */
export const QUICK_CREATE_FORMATS: ReadonlyArray<RadarFormat> = ["video", "carrusel", "articulo"];

/** Qué pieza pide cada formato del radar al generador. */
export function draftSpec(format: RadarFormat): { kind: "script" | "social" | "blog"; format: string; depth?: "short" } {
  if (format === "video") return { kind: "script", format: "carousel", depth: "short" };
  if (format === "carrusel") return { kind: "social", format: "carousel" };
  return { kind: "blog", format: format === "guia" ? "guide" : "article" };
}

/** El ángulo del detalle convertido en el enfoque del borrador. Vacío si el tema todavía no tiene detalle. */
export function angleInstruction(format: RadarFormat, angles: RadarAngles | undefined): string {
  if (!angles) return "";
  const value = format === "video" ? [angles.video?.hook, angles.video?.twist].filter(Boolean).join(" · Giro: ")
    : format === "carrusel" ? (angles.carrusel?.slides ?? []).join(" → ")
    : format === "articulo" ? angles.articulo?.question ?? ""
    : angles.guia?.task ?? "";
  return value.slice(0, 1000);
}

/** El orden en que se ofrecen los formatos del detalle: primero los que sugirió el radar. */
export function angleFormats(detail: RadarDetail, suggested: RadarFormat[]): RadarFormat[] {
  const all: RadarFormat[] = ["video", "carrusel", "articulo", "guia"];
  return [...suggested, ...all.filter((f) => !suggested.includes(f))].filter((f) => !!detail.angles[f]);
}

export type TextSegment = { text: string; url?: string };
export type ExplanationBlock =
  | { kind: "heading"; segments: TextSegment[] }
  | { kind: "paragraph"; segments: TextSegment[] }
  | { kind: "list"; items: TextSegment[][] };

/** Enlaces markdown a segmentos; el resto del formato se descarta. Se pinta sin innerHTML. */
export function inlineSegments(line: string): TextSegment[] {
  const out: TextSegment[] = [];
  const pattern = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;
  let last = 0;
  for (const match of line.matchAll(pattern)) {
    if (match.index! > last) out.push({ text: line.slice(last, match.index) });
    out.push({ text: match[1]!, url: match[2]! });
    last = match.index! + match[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last) });
  return out.map((s) => ({ ...s, text: s.text.replace(/\*\*|__|`/g, "") })).filter((s) => s.text.length > 0);
}

export function explanationBlocks(markdown: string): ExplanationBlock[] {
  const blocks: ExplanationBlock[] = [];
  for (const chunk of markdown.replace(/\r/g, "").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    let paragraph: string[] = [];
    let list: TextSegment[][] = [];
    const flush = () => {
      if (paragraph.length) { blocks.push({ kind: "paragraph", segments: inlineSegments(paragraph.join(" ")) }); paragraph = []; }
      if (list.length) { blocks.push({ kind: "list", items: list }); list = []; }
    };
    for (const line of lines) {
      if (/^#{1,6}\s+/.test(line)) { flush(); blocks.push({ kind: "heading", segments: inlineSegments(line.replace(/^#{1,6}\s+/, "")) }); }
      else if (/^([-*]|\d+\.)\s+/.test(line)) { if (paragraph.length) flush(); list.push(inlineSegments(line.replace(/^([-*]|\d+\.)\s+/, ""))); }
      else { if (list.length) flush(); paragraph.push(line); }
    }
    flush();
  }
  return blocks;
}

/** Un tema anterior al cambio ya trae su ficha completa; no hace falta generar nada. */
export function hasLegacyDossier(item: RadarItem): boolean {
  return !!(primerOf(item) || item.why_it_matters?.trim() || item.takeaways?.length);
}
