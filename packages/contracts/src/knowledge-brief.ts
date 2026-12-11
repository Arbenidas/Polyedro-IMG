import { z } from "zod";

export const claimKindSchema = z.enum([
  "number", "mechanism", "tradeoff", "quote", "anecdote", "principle",
]);

export const claimConfidenceSchema = z.enum([
  "sourced", "stable-knowledge", "editorial-judgment",
]);

export const entityRoleSchema = z.enum([
  "option-a", "option-b", "tool", "audience", "other",
]);

export const knowledgeClaimSchema = z.object({
  id: z.string().trim().min(1).max(20),
  text: z.string().trim().min(1).max(400),
  kind: claimKindSchema,
  value: z.string().trim().max(80).optional(),
  unit: z.string().trim().max(40).optional(),
  /** Dimensión de comparación a la que pertenece el dato (criteria[].id). */
  criterionId: z.string().trim().max(20).optional(),
  /** Opción que describe (entities[].name). Criterio + entidad son la matriz. */
  entity: z.string().trim().max(80).optional(),
  year: z.number().int().min(1990).max(2100).optional(),
  sourceUrl: z.string().trim().max(500).optional(),
  confidence: claimConfidenceSchema,
  usableInHook: z.boolean().default(false),
});

export const knowledgeEntitySchema = z.object({
  name: z.string().trim().min(1).max(80),
  role: entityRoleSchema,
});

export const knowledgeCriterionSchema = z.object({
  id: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(80),
  whyItMatters: z.string().trim().min(1).max(240),
});

export const knowledgeTensionSchema = z.object({
  commonBelief: z.string().trim().min(1).max(200),
  actual: z.string().trim().min(1).max(240),
  claimIds: z.array(z.string().trim().min(1).max(20)).max(6).default([]),
});

export const knowledgeVerdictSchema = z.object({
  choice: z.string().trim().min(1).max(160),
  because: z.string().trim().min(1).max(280),
  caveat: z.string().trim().max(240).default(""),
  claimIds: z.array(z.string().trim().min(1).max(20)).max(6).default([]),
});

export const researchMetadataSchema = z.object({
  depth: z.enum(["basic", "deep"]),
  retrievedAt: z.string().trim().max(80),
  queries: z.array(z.string().trim().min(1).max(1_000)).max(6).default([]),
  sourceCount: z.number().int().min(0).max(100),
  extractedSourceCount: z.number().int().min(0).max(100),
  searchCalls: z.number().int().min(0).max(12),
  elapsedMs: z.number().int().min(0),
  usage: z.object({
    promptTokens: z.number().int().min(0),
    outputTokens: z.number().int().min(0),
    totalTokens: z.number().int().min(0),
  }),
});

export const knowledgeGoalSchema = z.enum([
  "teach", "save", "discuss", "act",
]);

export const knowledgeReadingLevelSchema = z.enum([
  "beginner", "general", "technical", "expert",
]);

export const knowledgeBriefSchema = z.object({
  topic: z.string().trim().min(1).max(200),
  audience: z.string().trim().max(120).default(""),
  /** Borrador literal que inició la pieza. Sirve para comprobar que un ángulo
   *  interesante no termine respondiendo una pregunta diferente. */
  originalIdea: z.string().trim().max(2_000).optional(),
  /** Intención no negociable inferida desde originalIdea. */
  coreIntent: z.string().trim().max(400).optional(),
  /** Developed radar explanation; retained when the topic becomes a saved dossier. */
  explanation: z.string().trim().max(12_000).optional(),
  goal: knowledgeGoalSchema.optional(),
  readingLevel: knowledgeReadingLevelSchema.optional(),
  /** Ideas que la pieza debe cubrir para cumplir la promesa original. */
  mustCover: z.array(z.string().trim().min(1).max(200)).max(8).optional(),
  /** Desvíos válidos para otra pieza, pero no para esta salvo petición expresa. */
  avoidUnlessRequested: z.array(z.string().trim().min(1).max(200)).max(10).optional(),
  stance: z.string().trim().max(240).default(""),
  /** La lectura propia de esta pieza. Más específica que el tema y más útil
   *  para redactar que una etiqueta como "educar" o "generar engagement". */
  editorialAngle: z.string().trim().max(320).optional(),
  /** El hecho, cambio o momento que vuelve pertinente publicar la pieza hoy. */
  whyNow: z.string().trim().max(280).optional(),
  /** Qué suele creer la audiencia antes de leer/ver la pieza. */
  audienceBelief: z.string().trim().max(240).optional(),
  /** Qué debería entender, decidir o hacer distinto después de consumirla. */
  desiredShift: z.string().trim().max(280).optional(),
  /** Referencias breves de cadencia o actitud; no son frases para copiar. */
  voiceAnchors: z.array(z.string().trim().min(1).max(160)).max(6).optional(),
  /** La fricción, villano invisible, deuda técnica o dilema sistémico que crea tensión. */
  theConflict: z.string().trim().max(320).optional(),
  /** Metáfora visual o modelo físico cotidiano que aterriza lo abstracto inmediatamente. */
  visualAnalogy: z.string().trim().max(320).optional(),
  /** El giro o verdad contraintuitiva que desafía la creencia popular de la industria. */
  counterIntuitiveTake: z.string().trim().max(320).optional(),
  entities: z.array(knowledgeEntitySchema).max(12).default([]),
  criteria: z.array(knowledgeCriterionSchema).max(8).default([]),
  claims: z.array(knowledgeClaimSchema).max(24).default([]),
  tensions: z.array(knowledgeTensionSchema).max(6).default([]),
  verdict: knowledgeVerdictSchema.optional(),
  forbidden: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
  research: researchMetadataSchema.optional(),
});

export const visualPatternIdSchema = z.enum([
  "versus-duel", "poster-hook", "decision-stamp",
]);

export const posterHookPayloadSchema = z.object({
  kicker: z.string().trim().max(80).default(""),
  lead: z.string().trim().min(1).max(200),
  turn: z.string().trim().max(200).default(""),
  kickerRight: z.string().trim().max(40).default(""),
});

export const versusSideSchema = z.object({
  name: z.string().trim().min(1).max(48),
  tag: z.string().trim().max(48).default(""),
  points: z.array(z.string().trim().max(140)).max(5).default([]),
});

export const versusDuelPayloadSchema = z.object({
  kicker: z.string().trim().max(80).default(""),
  criterion: z.string().trim().max(180).default(""),
  left: versusSideSchema,
  right: versusSideSchema,
  winner: z.enum(["left", "right", "none"]).default("none"),
  verdict: z.string().trim().max(240).default(""),
});

export const decisionStampPayloadSchema = z.object({
  kicker: z.string().trim().max(80).default(""),
  verdict: z.string().trim().min(1).max(200),
  because: z.string().trim().max(240).default(""),
  action: z.string().trim().max(140).default(""),
});

/* ────────────────────────────────────────────────────────────────────────
 * Material estructurado, no prosa.
 *
 * Las tres formas de arriba nacieron una por receta. El problema es el resto
 * del catálogo: `code-block` hacía `slide.body || slide.headline` y pintaba un
 * párrafo dentro de un marco de código; `stack-pipeline` buscaba flechas en la
 * prosa y, si no las había, dibujaba el marco y dejaba la lámina al 34 %. La
 * estructura la tenía el modelo cuando escribió la lámina y se perdía al
 * aplanarla a un `body`.
 *
 * Estas cuatro son GENÉRICAS a propósito: cubren ~15 recetas entre todas, así
 * que el prompt gana cuatro formas que enseñar en vez de quince, y el
 * compilador tiene cuatro que dibujar. `kind` las discrimina: sin él la unión
 * de zod acepta la primera que encaje por casualidad.
 * ──────────────────────────────────────────────────────────────────────── */

/** Pasos, etapas, hitos o ítems de lista: lo que se lee en orden. */
export const stepsPayloadSchema = z.object({
  kind: z.literal("steps"),
  /** Etiqueta corta de la etapa. Es lo que se pinta dentro de la caja. */
  items: z.array(z.object({
    label: z.string().trim().min(1).max(48),
    note: z.string().trim().max(120).default(""),
  })).min(2).max(6),
  caption: z.string().trim().max(180).default(""),
});

/** Código de verdad, ya en líneas. `lines` en vez de un string con saltos
 *  porque el compilador pinta una capa por línea y partir aquí evita que cada
 *  receta invente su propio criterio. */
export const codePayloadSchema = z.object({
  kind: z.literal("code"),
  lang: z.string().trim().max(24).default(""),
  lines: z.array(z.string().max(120)).min(1).max(12),
  caption: z.string().trim().max(180).default(""),
});

/** Dos lados enfrentados con los mismos criterios. */
export const sidesPayloadSchema = z.object({
  kind: z.literal("sides"),
  criterion: z.string().trim().max(180).default(""),
  left: versusSideSchema,
  right: versusSideSchema,
  verdict: z.string().trim().max(240).default(""),
});

/** Cifras con su unidad y su etiqueta. El valor va aparte del texto porque es
 *  lo que se pinta en grande: extraerlo de la prosa con un regex es justo lo
 *  que hacía `extractStat`. */
export const metricsPayloadSchema = z.object({
  kind: z.literal("metrics"),
  items: z.array(z.object({
    value: z.string().trim().min(1).max(16),
    label: z.string().trim().min(1).max(48),
    note: z.string().trim().max(120).default(""),
  })).min(2).max(6),
  caption: z.string().trim().max(180).default(""),
});

export const visualPayloadSchema = z.union([
  posterHookPayloadSchema,
  versusDuelPayloadSchema,
  decisionStampPayloadSchema,
  stepsPayloadSchema,
  codePayloadSchema,
  sidesPayloadSchema,
  metricsPayloadSchema,
]);

/* ────────────────────────────────────────────────────────────────────────
 * La espina de la pieza.
 *
 * El compositor ya heredaba fondo, acento y dirección de la lámina anterior,
 * pero eso es ARRASTRE: da continuidad y no da significado. Lo que hace que
 * ocho láminas se lean como una sola pieza es que un término tenga siempre el
 * mismo acento —teal es REST y naranja es gRPC en las diez— y que el lector
 * aprenda ese código en la portada y lo use el resto del carrusel.
 *
 * El modelo declara SOLO lo que es decisión editorial: qué dos términos se
 * enfrentan en esta pieza y cuál es la lámina que gira. El ritmo lo deriva el
 * sistema, por la misma razón que las direcciones de arte son presets y no
 * vocabulario libre: así la peor pieza posible sigue siendo publicable.
 * ──────────────────────────────────────────────────────────────────────── */

export const spineAccentSchema = z.object({
  /** El término tal y como aparece en el copy: "REST", "gRPC", "L4". */
  term: z.string().trim().min(2).max(40),
  /** `warm` es el acento primario de la marca; `cool` el secundario. Se
   *  declara por rol y no por color: la paleta es de la marca, no de la pieza. */
  tone: z.enum(["warm", "cool"]),
  /** Qué representa. No se pinta: sirve para que el editor entienda el código
   *  y para que una reparación no reasigne los colores al azar. */
  means: z.string().trim().max(80).default(""),
});

export const editorialSpineSchema = z.object({
  /** Dos como mucho. Un tercer color deja de ser un código y vuelve a ser
   *  decoración: si todo está acentuado, nada lo está. */
  accents: z.array(spineAccentSchema).max(2).default([]),
  /** La lámina que gira —el veredicto, el contraste— en 1-based. 0 = ninguna.
   *  Es la única a la que se le permite gritar. */
  loudSlide: z.number().int().min(0).max(10).default(0),
});

export type SpineAccent = z.infer<typeof spineAccentSchema>;
export type EditorialSpine = z.infer<typeof editorialSpineSchema>;

/** Un término suelto dentro de un texto, no un trozo de otra palabra: "REST"
 *  no puede casar dentro de "RESTaurante". Sin límites de palabra el código de
 *  color se dispararía en mitad de cualquier cosa. */
const spineTermPattern = (term: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu");

/** El primer acento de la espina que este texto nombra. */
export function spineAccentIn(text: string, spine?: EditorialSpine): SpineAccent | undefined {
  if (!spine?.accents.length || !text) return undefined;
  return spine.accents.find((accent) => spineTermPattern(accent.term).test(text));
}

/** Dónde empieza el término dentro del texto, para poder marcarlo. -1 si no está. */
export function spineTermIndex(text: string, term: string): number {
  const match = spineTermPattern(term).exec(text ?? "");
  return match?.index ?? -1;
}

/** Qué material pide cada receta.
 *
 *  Es la tabla que faltaba: hasta ahora la receta se elegía por el tema y el
 *  material se buscaba después en la prosa. Con esto el orden se invierte —si
 *  no hay material, la receta no se usa— y las dos puntas del sistema (el
 *  prompt del servidor y el compilador del cliente) leen la MISMA tabla. */
export const RECIPE_PAYLOAD_KIND: Record<string, VisualPayloadKind> = {
  // pasos y listas ordenadas
  "stack-pipeline": "steps",
  "step-ladder": "steps",
  "timeline-beats": "steps",
  "checklist": "steps",
  "icon-list": "steps",
  "logo-flow": "steps",
  "arrow-transform": "steps",
  // código
  "code-block": "code",
  "code-diff": "code",
  "terminal-teardown": "code",
  // dos lados
  "split-comparison": "sides",
  "do-dont": "sides",
  "compare-table": "sides",
  "price-table": "sides",
  // cifras
  "metric-grid": "metrics",
  "bold-stat": "metrics",
  "logo-grid": "metrics",
};

/** Las recetas que NO se pueden dibujar sin material. Si el modelo nombra una
 *  de estas y no manda su `visualPayload`, la receta se descarta: vale más una
 *  lámina de prosa deliberada que el marco de un bloque de código con un
 *  párrafo dentro. */
export const requiresVisualPayload = (recipeId: string | undefined): boolean =>
  !!recipeId && recipeId in RECIPE_PAYLOAD_KIND;

export type KnowledgeClaim = z.infer<typeof knowledgeClaimSchema>;
export type KnowledgeEntity = z.infer<typeof knowledgeEntitySchema>;
export type KnowledgeCriterion = z.infer<typeof knowledgeCriterionSchema>;
export type KnowledgeTension = z.infer<typeof knowledgeTensionSchema>;
export type KnowledgeVerdict = z.infer<typeof knowledgeVerdictSchema>;
export type KnowledgeBrief = z.infer<typeof knowledgeBriefSchema>;
export type ResearchMetadata = z.infer<typeof researchMetadataSchema>;
export type VisualPatternId = z.infer<typeof visualPatternIdSchema>;
export type PosterHookPayload = z.infer<typeof posterHookPayloadSchema>;
export type VersusDuelPayload = z.infer<typeof versusDuelPayloadSchema>;
export type DecisionStampPayload = z.infer<typeof decisionStampPayloadSchema>;
export type StepsPayload = z.infer<typeof stepsPayloadSchema>;
export type CodePayload = z.infer<typeof codePayloadSchema>;
export type SidesPayload = z.infer<typeof sidesPayloadSchema>;
export type MetricsPayload = z.infer<typeof metricsPayloadSchema>;
export type VisualPayloadKind = "steps" | "code" | "sides" | "metrics";
export type VisualPayload =
  | PosterHookPayload | VersusDuelPayload | DecisionStampPayload
  | StepsPayload | CodePayload | SidesPayload | MetricsPayload;

export const isVisualPatternId = (value: string): value is VisualPatternId =>
  visualPatternIdSchema.safeParse(value).success;

export const diagramTypeSchema = z.enum([
  "architecture", "flowchart", "layers", "pyramid", "quadrant", "sequence", "comparison", "loop-flow",
]);

export const diagramNodeKindSchema = z.enum([
  "input", "backend", "focal", "store", "external",
]);

export const diagramEdgeWeightSchema = z.enum([
  "default", "accent", "dashed", "link",
]);

export const diagramIconPlacementSchema = z.enum([
  "top-left", "top-right", "left", "above", "none",
]);

export const diagramRecipeIdSchema = z.enum([
  "system-map", "layer-stack", "quadrant-matrix", "step-ladder", "loop-flow",
]);

export const diagramFallbackSchema = z.enum([
  "list", "comparison", "example", "statement", "none",
]);

export const diagramDecisionSchema = z.object({
  /** Un diagrama es una decisión editorial, no una consecuencia de la receta. */
  shouldDiagram: z.boolean(),
  reason: z.string().trim().min(1).max(220),
  confidence: z.number().min(0).max(1),
  fallback: diagramFallbackSchema.default("statement"),
  rejectedTypes: z.array(diagramTypeSchema).max(5).default([]),
});

export const diagramNodeSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(48),
  kind: diagramNodeKindSchema.default("backend"),
  sub: z.string().trim().max(72).optional().default(""),
  tag: z.string().trim().max(8).default(""),
  /** Icono de la librería para este nodo (`server`, `database`, `shield`…).
   *  Vacío deja que el compilador lo deduzca del label; `iconPlacement:"none"`
   *  los apaga todos. */
  icon: z.string().trim().max(40).optional(),
  claimIds: z.array(z.string().trim().min(1).max(20)).max(6).optional(),
  sourceRefs: z.array(z.string().trim().min(1).max(500)).max(4).optional(),
});

export const diagramZoneSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(24),
  nodes: z.array(z.string().trim().min(1).max(40)).min(1).max(6),
});

export const diagramEdgeSchema = z.object({
  from: z.string().trim().min(1).max(40),
  to: z.string().trim().min(1).max(40),
  label: z.string().trim().max(32).default(""),
  weight: diagramEdgeWeightSchema.default("default"),
  claimIds: z.array(z.string().trim().min(1).max(20)).max(6).optional(),
  sourceRefs: z.array(z.string().trim().min(1).max(500)).max(4).optional(),
});

export const diagramLoopSchema = z.object({
  label: z.string().trim().max(32).default("loop"),
  from: z.string().trim().min(1).max(40),
  to: z.string().trim().min(1).max(40),
});

export const diagramCalloutSchema = z.object({
  targetNodeId: z.string().trim().min(1).max(40).optional(),
  label: z.string().trim().min(1).max(120),
  note: z.string().trim().max(160).optional(),
});

export const diagramTipSchema = z.object({
  icon: z.enum(["bolt", "clock", "chat", "terminal", "check", "star"]).default("bolt"),
  title: z.string().trim().min(1).max(100),
  body: z.string().trim().max(240).default(""),
  code: z.string().trim().max(120).optional(),
});

export const diagramIrSchema = z.object({
  type: diagramTypeSchema,
  decision: diagramDecisionSchema.optional(),
  /** Pregunta concreta que el diagrama responde. No es un título decorativo. */
  question: z.string().trim().max(140).optional(),
  /** Lectura que debería quedar clara después de recorrer la relación visual. */
  takeaway: z.string().trim().max(180).optional(),
  focal: z.array(z.string().trim().min(1).max(40)).max(2).default([]),
  /** Dónde va el icono dentro de cada nodo. Es una decisión de composición,
   *  no de contenido: la cambia quien edita la lámina, no el modelo. */
  iconPlacement: diagramIconPlacementSchema.optional(),
  zones: z.array(diagramZoneSchema).max(3).default([]),
  nodes: z.array(diagramNodeSchema).min(2).max(9),
  edges: z.array(diagramEdgeSchema).max(12).default([]),
  loop: diagramLoopSchema.optional(),
  callout: diagramCalloutSchema.optional(),
  tips: z.array(diagramTipSchema).max(4).optional().default([]),
});

export type DiagramType = z.infer<typeof diagramTypeSchema>;
export type DiagramNodeKind = z.infer<typeof diagramNodeKindSchema>;
export type DiagramEdgeWeight = z.infer<typeof diagramEdgeWeightSchema>;
export type DiagramRecipeId = z.infer<typeof diagramRecipeIdSchema>;
export type DiagramFallback = z.infer<typeof diagramFallbackSchema>;
export type DiagramDecision = z.infer<typeof diagramDecisionSchema>;
export type DiagramIconPlacement = z.infer<typeof diagramIconPlacementSchema>;
export type DiagramNode = z.infer<typeof diagramNodeSchema>;
export type DiagramZone = z.infer<typeof diagramZoneSchema>;
export type DiagramEdge = z.infer<typeof diagramEdgeSchema>;
export type DiagramLoop = z.infer<typeof diagramLoopSchema>;
export type DiagramCallout = z.infer<typeof diagramCalloutSchema>;
export type DiagramTip = z.infer<typeof diagramTipSchema>;
export type DiagramIR = z.infer<typeof diagramIrSchema>;

export const isDiagramRecipeId = (value: string): value is DiagramRecipeId =>
  diagramRecipeIdSchema.safeParse(value).success;

export function diagramTypeForRecipe(recipeId: string): DiagramType | undefined {
  // `system-explainer` es la pieza única de "cómo funciona X": su centro ES el
  // diagrama, así que declara su tipo igual que el mapa de sistema.
  if (recipeId === "system-map" || recipeId === "system-explainer") return "architecture";
  if (recipeId === "layer-stack") return "layers";
  if (recipeId === "quadrant-matrix") return "quadrant";
  if (recipeId === "step-ladder") return "flowchart";
  if (recipeId === "loop-flow" || recipeId === "agentic-loop") return "loop-flow";
  return undefined;
}

export function shouldAutoProjectDiagram(recipeId: string) {
  return recipeId === "system-explainer"
    || recipeId === "system-map"
    || recipeId === "layer-stack"
    || recipeId === "quadrant-matrix"
    || recipeId === "step-ladder"
    || recipeId === "loop-flow"
    || recipeId === "agentic-loop";
}

const slug = (value: string, fallback: string) => {
  const next = value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  return next || fallback;
};

const clip = (value: string, max: number) => clipAtWord(value, max);

/** Corta en frontera de palabra. Un slice crudo deja "benchmarks, r" en el cover. */
export function clipAtWord(value: string, max: number): string {
  const compact = value.replace(/\s+/g, " ").trim();
  if (compact.length <= max) return compact;
  const sliced = compact.slice(0, max);
  const cut = sliced.replace(/\s+\S*$/, "").replace(/[,:;.-]+$/g, "");
  const floor = Math.min(24, Math.floor(max * 0.55));
  return (cut.length >= floor ? cut : sliced.trim()).replace(/[,:;.-]+$/g, "");
}

export function isJunkCopy(value: string): boolean {
  const compact = value.replace(/\s+/g, " ").trim();
  if (compact.length < 2) return true;
  return /^(awdaw+|asdf+|lorem\b|ipsum\b|placeholder\b|xxx+|test\d*|foo|bar|baz)\b/i.test(compact);
}

export function isPlaceholderName(value: string): boolean {
  return /^(opci[oó]n\s*[ab]|option\s*[ab]|[ab])$/i.test(value.replace(/\s+/g, " ").trim());
}

/** "Paso 1", "Etapa 3", "Lámina 2": relleno numerado.
 *
 *  Es la misma expresión que `PLACEHOLDER_COPY` en `EditorialQuality.java`,
 *  que ya la perseguía en el copy. Aquí hace falta para el material: una
 *  cadena de etapas llamadas "Paso 1" y "Paso 2" pasa el esquema, dibuja las
 *  cajas y no dice absolutamente nada. */
export function isNumberedPlaceholder(value: string): boolean {
  return /^(?:punto|paso|slide|l[aá]mina|hook|idea|etapa|fase|item)\s*\d+\.?$/i
    .test(value.replace(/\s+/g, " ").trim());
}

export type VisualSlideSeed = {
  recipeId?: string;
  role?: string;
  headline?: string;
  body?: string;
  visualPayload?: VisualPayload;
};

function claimsForEntity(brief: KnowledgeBrief, name: string): string[] {
  const needle = name.toLowerCase();
  return brief.claims
    .map((claim) => clip(claim.text, 140))
    .filter((text) => text.toLowerCase().includes(needle) && !isJunkCopy(text))
    .slice(0, 4);
}

function posterHookFromBrief(brief: KnowledgeBrief): PosterHookPayload | undefined {
  const tension = brief.tensions.find((item) => !isJunkCopy(item.commonBelief) && !isJunkCopy(item.actual));
  const lead = tension?.commonBelief ?? brief.audienceBelief ?? "";
  const turn = tension?.actual ?? brief.desiredShift ?? brief.editorialAngle ?? "";
  if (isJunkCopy(lead) || isJunkCopy(turn)) return undefined;
  return {
    kicker: clip(brief.whyNow ?? brief.criteria[0]?.name ?? "", 80),
    lead: clip(lead, 200),
    turn: clip(turn, 200),
    kickerRight: "",
  };
}

function versusFromBrief(brief: KnowledgeBrief): VersusDuelPayload | undefined {
  const left = brief.entities.find((entity) => entity.role === "option-a");
  const right = brief.entities.find((entity) => entity.role === "option-b");
  if (!left || !right || isPlaceholderName(left.name) || isPlaceholderName(right.name)) return undefined;
  const choice = brief.verdict?.choice.toLowerCase() ?? "";
  const leftHit = choice.includes(left.name.toLowerCase());
  const rightHit = choice.includes(right.name.toLowerCase());
  const verdict = brief.verdict && !isJunkCopy(brief.verdict.choice) ? clip(brief.verdict.choice, 240) : "";
  return {
    kicker: clip(brief.criteria[0]?.name ?? "", 80),
    criterion: clip(brief.criteria[0]?.name ?? "", 180),
    left: { name: clip(left.name, 48), tag: "", points: claimsForEntity(brief, left.name) },
    right: { name: clip(right.name, 48), tag: "", points: claimsForEntity(brief, right.name) },
    winner: leftHit && !rightHit ? "left" : rightHit && !leftHit ? "right" : "none",
    verdict,
  };
}

function decisionFromBrief(brief: KnowledgeBrief): DecisionStampPayload | undefined {
  const verdict = brief.verdict;
  const choice = verdict?.choice ?? brief.desiredShift ?? "";
  const because = verdict?.because ?? brief.editorialAngle ?? "";
  if (isJunkCopy(choice)) return undefined;
  return {
    kicker: clip(brief.whyNow ?? "", 80),
    verdict: clip(choice, 200),
    because: isJunkCopy(because) ? "" : clip(because, 240),
    action: "",
  };
}

export function projectVisualPayload(input: {
  recipeId?: string;
  brief?: KnowledgeBrief;
}): VisualPayload | undefined {
  const brief = input.brief;
  if (!brief) return undefined;
  if (input.recipeId === "poster-hook") return posterHookFromBrief(brief);
  if (input.recipeId === "versus-duel") return versusFromBrief(brief);
  if (input.recipeId === "decision-stamp") return decisionFromBrief(brief);
  return undefined;
}

export function visualPayloadFitsRecipe(recipeId: string | undefined, payload: VisualPayload | undefined): boolean {
  if (!payload) return false;
  if (recipeId === "poster-hook") return "lead" in payload && !isJunkCopy(payload.lead);
  if (recipeId === "versus-duel") {
    return "left" in payload
      && !isPlaceholderName(payload.left.name)
      && !isPlaceholderName(payload.right.name)
      && !isJunkCopy(payload.left.name)
      && !isJunkCopy(payload.right.name);
  }
  if (recipeId === "decision-stamp") return "verdict" in payload && !isJunkCopy(payload.verdict);

  // El material genérico. Se valida por `kind` Y por contenido: un `steps` con
  // dos etapas llamadas "Paso 1" y "Paso 2" pasa el esquema y no dibuja nada,
  // que es exactamente el relleno que el gate editorial ya persigue en el copy.
  const expected = RECIPE_PAYLOAD_KIND[recipeId ?? ""];
  if (!expected) return false;
  if (!("kind" in payload) || payload.kind !== expected) return false;
  if (payload.kind === "steps") {
    return payload.items.length >= 2
      && payload.items.every((item) => !isJunkCopy(item.label)
        && !isPlaceholderName(item.label)
        && !isNumberedPlaceholder(item.label));
  }
  if (payload.kind === "code") {
    return payload.lines.some((line) => line.trim().length > 0);
  }
  if (payload.kind === "sides") {
    return !isPlaceholderName(payload.left.name) && !isPlaceholderName(payload.right.name)
      && !isJunkCopy(payload.left.name) && !isJunkCopy(payload.right.name)
      && (payload.left.points.length > 0 || payload.right.points.length > 0);
  }
  if (payload.kind === "metrics") {
    // Una cifra sin dígito no es una cifra: es una etiqueta puesta en grande.
    return payload.items.length >= 2
      && payload.items.every((item) => /\d/.test(item.value) && !isJunkCopy(item.label));
  }
  return false;
}

/** Si el LLM no emitió payload (o no calza la receta), proyecta tensiones / versus / veredicto del brief. */
export function attachVisualPayloadsToSlides<T extends VisualSlideSeed>(slides: T[], brief?: KnowledgeBrief): T[] {
  return slides.map((slide) => {
    if (visualPayloadFitsRecipe(slide.recipeId, slide.visualPayload)) return slide;
    const projected = projectVisualPayload({ recipeId: slide.recipeId, brief });
    if (projected) return { ...slide, visualPayload: projected };
    // Sin material y con una receta que lo exige, la receta se cae.
    //
    // El orden estaba invertido: se elegía la forma por el tema y se buscaba
    // el material después, así que `code-block` acababa pintando un párrafo
    // dentro de un marco de terminal y `stack-pipeline` dibujaba el marco de
    // una cadena que no existía. Dejar `recipeId` vacío no deja la lámina sin
    // diseño: el cliente elige entonces por contenido, que es lo que pide la
    // regla 10 del prompt cuando la lámina es prosa corriente.
    const recipeId = requiresVisualPayload(slide.recipeId) ? "" : slide.recipeId;
    return { ...slide, recipeId, visualPayload: undefined };
  });
}

function uniqueId(base: string, used: Set<string>) {
  let id = base || "nodo";
  let index = 2;
  while (used.has(id)) {
    id = `${base.slice(0, 20)}-${index}`;
    index += 1;
  }
  used.add(id);
  return id;
}

function kindFromEntityRole(role: KnowledgeEntity["role"]): DiagramNodeKind {
  if (role === "tool") return "backend";
  if (role === "audience") return "external";
  if (role === "option-a" || role === "option-b") return "input";
  if (role === "other") return "store";
  return "backend";
}

function tagFromKind(kind: DiagramNodeKind) {
  if (kind === "input") return "APP";
  if (kind === "focal") return "FOCO";
  if (kind === "store") return "DB";
  if (kind === "external") return "EXT";
  return "API";
}

/** Los ítems ya no se recortan a 48 aquí: splitNodeLabel decide qué parte es
 *  nombre y qué parte es matiz. Recortar antes convertía la caja en un párrafo. */
function listItems(body: string) {
  const lines = body.split(/\n+/).map((item) => item.replace(/^\s*(?:[-*\u2022]|\d{1,2}[.)])\s+/, "").trim()).filter(Boolean);
  if (lines.length >= 2) return lines.slice(0, 9);
  // Sin saltos de línea las oraciones también son ítems: un cuerpo de una sola
  // línea con cuatro frases es exactamente un flujo de cuatro pasos.
  const sentences = body.split(/(?<=[.!?])\s+/).map((item) => item.trim()).filter((item) => item.length > 8);
  if (sentences.length >= 2) return sentences.slice(0, 9);
  const clauses = body.split(/\s*(?:;|\u00b7|\u2022|\s[\u2014\u2013]\s)\s*/).map((item) => item.trim()).filter((item) => item.length >= 2);
  return clauses.length >= 2 ? clauses.slice(0, 9) : [];
}

const stripEnd = (value: string) => value.replace(/\s*[.;,]+$/, "").trim();

const LEADING_ARTICLE = /^(el|la|los|las|un|una|unos|unas|tu|su|mi|the|a|an)\s+/i;
/** El sujeto termina donde empieza el verbo: "Cloud Run | recibe el job". */
const NODE_VERB = /^(env[ií]a|manda|valida|consulta|guarda|lee|escribe|genera|compila|transforma|llama|conecta|orquesta|devuelve|emite|recibe|alimenta|publica|registra|arma|responde|ejecuta|despacha|persiste|calcula|aplica|decide|mide|sigue|es|son|est[aá]|est[aá]n|tiene|sube|baja|cambia|cuesta|corre|pasa|define|se)$/i;

/** "Modelo — El precio base" → label "Modelo", sub "El precio base". El schema
 *  ya tenía `sub` y nadie lo llenaba, así que el nodo mostraba la oración entera
 *  con punto final y el diagrama era texto dentro de cajas. */
/** Arranques que NO pueden encabezar un nodo: una subordinada suelta ("Si tu
 *  proyecto") no nombra nada, solo deja la frase colgando. */
const SUBORDINATOR = /^(si|cuando|aunque|porque|mientras|pero|además|ademas|luego|entonces|como|donde|dónde|que|qué)$/i;
/** Un head negado antes del verbo parte mal: "Decisión no" | "es para siempre". */
const TRAILING_NEGATION = /^(no|nunca|jamás|jamas|ni|tampoco)$/i;

/** Un nodo se titula con un sintagma nominal, no con media frase.
 *
 *  Antes, cuando no encontraba verbo, cortaba a ciegas por la palabra 3: de ahí
 *  salían títulos como "Si tu proyecto" o "Decisión no". Ahora, si no hay un
 *  corte que deje un sujeto legible, la frase entera se queda como etiqueta. */
function splitNodeLabel(raw: string): { label: string; sub: string } {
  const compact = raw.replace(/\s+/g, " ").trim();
  const separated = compact.match(/^(.{2,28}?)\s*(?:[—–]|:)\s+(.+)$/);
  if (separated) return { label: clip(separated[1]!.trim(), 48), sub: clip(stripEnd(separated[2]!), 72) };

  const stripped = stripEnd(compact).replace(LEADING_ARTICLE, "");
  const words = stripped.split(" ");
  if (words.length <= 3) return { label: capitalize(clip(stripped, 48)), sub: "" };

  const whole = { label: capitalize(clip(stripped, 48)), sub: "" };
  // Una subordinada no puede encabezar: se queda entera y ya la recorta el clip.
  if (SUBORDINATOR.test(words[0] ?? "")) return whole;

  const verbAt = words.findIndex((word, index) => index > 0 && index <= 4 && NODE_VERB.test(word));
  if (verbAt <= 0) return whole;
  // "Decisión no" | "es para siempre" no es un sujeto: es una frase rota.
  if (TRAILING_NEGATION.test(words[verbAt - 1] ?? "")) return whole;

  return {
    label: capitalize(clip(words.slice(0, verbAt).join(" "), 48)),
    sub: clip(words.slice(verbAt).join(" "), 72),
  };
}

const capitalize = (value: string) => value ? value[0]!.toUpperCase() + value.slice(1) : value;

/** El verbo de la frase ES la relación. Una flecha sin nombre no aporta nada
 *  que el orden vertical no diga ya. */
function edgeLabelFromNode(node: DiagramNode): string {
  const match = `${node.label} ${node.sub}`.match(/\b(env[ií]a|manda|valida|consulta|guarda|lee|escribe|genera|compila|transforma|llama|conecta|orquesta|devuelve|emite|recibe|alimenta|publica|registra|arma|responde|ejecuta|despacha|persiste|calcula|aplica|decide|mide)\b/iu);
  return match ? match[0].toUpperCase() : "";
}

function nodeFromLabel(label: string, index: number, used: Set<string>, kind: DiagramNodeKind = "backend"): DiagramNode {
  const parts = splitNodeLabel(label);
  const id = uniqueId(slug(parts.label, `n${index + 1}`), used);
  return { id, label: parts.label || `Nodo ${index + 1}`, kind, sub: parts.sub, tag: tagFromKind(kind) };
}

function sequentialEdges(nodes: DiagramNode[]): DiagramEdge[] {
  return nodes.slice(0, -1).map((node, index) => ({
    from: node.id,
    to: nodes[index + 1]!.id,
    // El verbo sale del destino: "Router —DESPACHA→ Handler".
    label: edgeLabelFromNode(nodes[index + 1]!),
    weight: index === 0 ? "accent" as const : "default" as const,
  }));
}

const normalizeLabel = (value: string) => value.replace(/\s+/g, " ").trim().toLowerCase();

const resolveRawId = (value: unknown, aliases: Map<string, string>) => {
  const raw = String(value ?? "").trim();
  return aliases.get(raw) ?? aliases.get(slug(raw, ""));
};

export function sanitizeDiagramIr(value: unknown, fallbackType?: DiagramType): DiagramIR | undefined {
  const raw = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
  const typeResult = diagramTypeSchema.safeParse(raw?.["type"]);
  const type = typeResult.success ? typeResult.data : fallbackType;
  if (!type) return undefined;
  const rawNodes = Array.isArray(raw?.["nodes"]) ? raw["nodes"] : [];
  const rawFocal = Array.isArray(raw?.["focal"]) ? raw["focal"].map(String) : [];
  const rawEdges = Array.isArray(raw?.["edges"]) ? raw["edges"] : [];
  const rawZones = Array.isArray(raw?.["zones"]) ? raw["zones"] : [];
  const used = new Set<string>();
  const seenLabels = new Set<string>();
  const aliases = new Map<string, string>();
  const nodes = rawNodes.slice(0, 9).flatMap((item, index) => {
    if (!item || typeof item !== "object") return [];
    const node = item as Record<string, unknown>;
    const parsed = diagramNodeSchema.safeParse({
      ...node,
      kind: node["kind"] ?? "backend",
      sub: node["sub"] ?? "",
      tag: node["tag"] ?? "",
    });
    if (!parsed.success) return [];
    const normalized = normalizeLabel(parsed.data.label);
    if (!normalized || seenLabels.has(normalized)) return [];
    seenLabels.add(normalized);
    const id = uniqueId(slug(parsed.data.id || parsed.data.label, `n${index + 1}`), used);
    aliases.set(String(node["id"] ?? ""), id);
    aliases.set(slug(String(node["id"] ?? ""), ""), id);
    aliases.set(parsed.data.label, id);
    aliases.set(slug(parsed.data.label, ""), id);
    const kind = rawFocal.includes(String(node["id"])) || rawFocal.includes(id) ? "focal" as const : parsed.data.kind;
    return [{
      id,
      label: clip(parsed.data.label, 48),
      kind,
      sub: clip(parsed.data.sub, 72),
      tag: clip((parsed.data.tag || tagFromKind(kind)).toUpperCase(), 8),
      ...(parsed.data.icon ? { icon: slug(parsed.data.icon, "") } : {}),
      ...(parsed.data.claimIds?.length ? { claimIds: parsed.data.claimIds } : {}),
      ...(parsed.data.sourceRefs?.length ? { sourceRefs: parsed.data.sourceRefs } : {}),
    }];
  });
  if (nodes.length < 2) return undefined;
  // Un mismo detalle repetido en varios nodos no informa: se lee como un bug.
  // Se conserva en el primero y se vacía en los demás.
  const seenSubs = new Set<string>();
  for (const node of nodes) {
    const key = normalizeLabel(node.sub);
    if (!key) continue;
    if (seenSubs.has(key)) node.sub = "";
    else seenSubs.add(key);
  }
  const ids = new Set(nodes.map((node) => node.id));
  const focal = [...new Set(rawFocal.map((id) => resolveRawId(id, aliases)).filter((id): id is string => typeof id === "string" && ids.has(id)))].slice(0, 2);
  if (!focal.length) {
    const marked = nodes.find((node) => node.kind === "focal");
    if (marked) focal.push(marked.id);
  }
  nodes.forEach((node) => {
    if (focal.includes(node.id)) node.kind = "focal";
  });
  const edges = rawEdges.slice(0, 12).flatMap((item) => {
    const parsed = diagramEdgeSchema.safeParse(item);
    if (!parsed.success) return [];
    const from = resolveRawId(parsed.data.from, aliases);
    const to = resolveRawId(parsed.data.to, aliases);
    if (!from || !to || !ids.has(from) || !ids.has(to) || from === to) return [];
    return [{
      from,
      to,
      label: clip(parsed.data.label, 32).toUpperCase(),
      weight: parsed.data.weight,
      ...(parsed.data.claimIds?.length ? { claimIds: parsed.data.claimIds } : {}),
      ...(parsed.data.sourceRefs?.length ? { sourceRefs: parsed.data.sourceRefs } : {}),
    }];
  });
  const zones = rawZones.slice(0, 3).flatMap((item) => {
    const parsed = diagramZoneSchema.safeParse(item);
    if (!parsed.success) return [];
    const zoneNodes = parsed.data.nodes
      .map((id) => resolveRawId(id, aliases))
      .filter((id): id is string => typeof id === "string" && ids.has(id))
      .slice(0, 6);
    if (!zoneNodes.length) return [];
    return [{ id: slug(parsed.data.id, "zona"), label: clip(parsed.data.label, 24).toUpperCase(), nodes: zoneNodes }];
  });
  const ordered = type === "flowchart" || type === "sequence" || type === "loop-flow";
  const question = typeof raw?.["question"] === "string" ? clip(raw["question"], 140) : "";
  const takeaway = typeof raw?.["takeaway"] === "string" ? clip(raw["takeaway"], 180) : "";
  const decisionResult = diagramDecisionSchema.safeParse(raw?.["decision"]);
  const rawLoop = raw?.["loop"] && typeof raw["loop"] === "object" ? raw["loop"] as Record<string, unknown> : undefined;
  const loopResult = rawLoop ? diagramLoopSchema.safeParse({
    label: rawLoop["label"] ?? "loop",
    from: resolveRawId(String(rawLoop["from"] ?? ""), aliases),
    to: resolveRawId(String(rawLoop["to"] ?? ""), aliases),
  }) : undefined;
  const loop = loopResult?.success && loopResult.data.from && loopResult.data.to && ids.has(loopResult.data.from) && ids.has(loopResult.data.to)
    ? loopResult.data
    : undefined;

  const rawCallout = raw?.["callout"] && typeof raw["callout"] === "object" ? raw["callout"] as Record<string, unknown> : undefined;
  const calloutResult = rawCallout ? diagramCalloutSchema.safeParse({
    ...rawCallout,
    targetNodeId: rawCallout["targetNodeId"] ? resolveRawId(String(rawCallout["targetNodeId"]), aliases) : undefined,
  }) : undefined;
  const callout = calloutResult?.success ? calloutResult.data : undefined;

  const rawTips = Array.isArray(raw?.["tips"]) ? raw["tips"] : [];
  const tips = rawTips.slice(0, 4).flatMap((item) => {
    const parsed = diagramTipSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });

  const placement = diagramIconPlacementSchema.safeParse(raw?.["iconPlacement"]);
  return {
    type,
    ...(decisionResult.success ? { decision: decisionResult.data } : {}),
    ...(question ? { question } : {}),
    ...(takeaway ? { takeaway } : {}),
    ...(placement.success ? { iconPlacement: placement.data } : {}),
    focal,
    zones,
    nodes,
    edges: edges.length ? edges : ordered ? sequentialEdges(nodes) : [],
    ...(loop ? { loop } : {}),
    ...(callout ? { callout } : {}),
    tips,
  };
}

function nodeSubFromBrief(brief: KnowledgeBrief, name: string) {
  const needle = name.toLowerCase();
  const claim = brief.claims.find((item) => item.text.toLowerCase().includes(needle));
  return claim ? clip(claim.value || claim.text, 72) : "";
}

function nodesFromBrief(brief: KnowledgeBrief, type: DiagramType, source: string): DiagramNode[] {
  const used = new Set<string>();
  const sourceLower = source.toLowerCase();
  const options = brief.entities.filter((entity) => entity.role === "option-a" || entity.role === "option-b");
  const structural = brief.entities.filter((entity) => entity.role === "tool" || entity.role === "other");
  if (type === "architecture" && options.length >= 2 && structural.length < 2) return [];
  const mentioned = brief.entities.filter((entity) => sourceLower.includes(entity.name.toLowerCase()));
  const entities = (type === "quadrant" && options.length >= 2 ? options : mentioned).slice(0, type === "quadrant" ? 4 : 8);
  if (entities.length >= 2) {
    const choice = brief.verdict?.choice.toLowerCase() ?? "";
    return entities.slice(0, 7).map((entity, index) => {
      const focal = choice.includes(entity.name.toLowerCase());
      const kind = focal ? "focal" : kindFromEntityRole(entity.role);
      const node = nodeFromLabel(entity.name, index, used, kind);
      node.sub = nodeSubFromBrief(brief, entity.name);
      const evidence = brief.claims.filter((claim) => claim.text.toLowerCase().includes(entity.name.toLowerCase()));
      node.claimIds = evidence.map((claim) => claim.id).slice(0, 6);
      node.sourceRefs = evidence.flatMap((claim) => claim.sourceUrl ? [claim.sourceUrl] : []).slice(0, 4);
      if (type === "quadrant") node.tag = `Q${index + 1}`;
      return node;
    });
  }
  return [];
}

function nodesFromCopy(type: DiagramType, body: string): DiagramNode[] {
  const items = listItems(body);
  if (items.length < 2) return [];
  const used = new Set<string>();
  return items.map((label, index) => {
    const kind: DiagramNodeKind = index === 0 && (type === "flowchart" || type === "sequence" || type === "loop-flow") ? "input" : "backend";
    const node = nodeFromLabel(label, index, used, kind);
    const prefix = type === "layers" ? "L" : type === "pyramid" ? "N" : type === "quadrant" ? "Q" : "";
    node.tag = `${prefix}${String(index + 1).padStart(2, "0")}`;
    return node;
  });
}

function zonesFromBrief(brief: KnowledgeBrief, nodes: DiagramNode[], type: DiagramType): DiagramZone[] {
  if (type === "quadrant") {
    return [
      { id: "eje-x", label: clip(brief.criteria[0]?.name || "EJE X", 24).toUpperCase(), nodes: nodes.slice(0, 2).map((node) => node.id) },
      { id: "eje-y", label: clip(brief.criteria[1]?.name || "EJE Y", 24).toUpperCase(), nodes: nodes.slice(-2).map((node) => node.id) },
    ].filter((zone) => zone.nodes.length);
  }
  if (type !== "architecture") return [];
  const byRole = new Map<string, string[]>();
  brief.entities.forEach((entity) => {
    const node = nodes.find((item) => item.label.toLowerCase() === entity.name.toLowerCase());
    if (!node) return;
    const key = entity.role === "tool" ? "COMPONENTES"
      : entity.role === "audience" ? "ACTORES"
      : entity.role === "other" ? "DATOS"
      : entity.role === "option-a" || entity.role === "option-b" ? "OPCIONES"
      : "SISTEMA";
    byRole.set(key, [...(byRole.get(key) ?? []), node.id]);
  });
  return [...byRole.entries()]
    .map(([label, ids]) => ({ id: slug(label, "zona"), label, nodes: ids.slice(0, 6) }))
    .filter((zone) => zone.nodes.length)
    .slice(0, 3);
}

function relationLabel(value: string, nodes: DiagramNode[]): string {
  let compact = value;
  nodes.forEach((node) => {
    compact = compact.replace(new RegExp(node.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig"), " ");
  });
  const match = compact.match(/\b(env[ií]a|manda|valida|consulta|guarda|lee|escribe|genera|compila|transforma|llama|conecta|orquesta|devuelve|emite|recibe|alimenta|publica|renders?|sends?|validates?|reads?|writes?|calls?|returns?|feeds?|stores?|builds?)(?:\s+[\p{L}\p{N}-]+){0,2}/iu);
  return match ? clip(match[0], 32).toUpperCase() : "";
}

function relationalEdges(source: string, nodes: DiagramNode[]): DiagramEdge[] {
  const segments = source.split(/\n+|(?<=[.!?])\s+/).map((item) => item.trim()).filter(Boolean);
  const edges: DiagramEdge[] = [];
  segments.forEach((segment) => {
    const hits = nodes.filter((node) => segment.toLowerCase().includes(node.label.toLowerCase()));
    for (let index = 0; index < hits.length - 1; index += 1) {
      edges.push({
        from: hits[index]!.id,
        to: hits[index + 1]!.id,
        label: relationLabel(segment, hits),
        weight: index === 0 ? "accent" : "default",
      });
    }
  });
  if (!edges.length) {
    const steps = segments.flatMap((segment) => {
      const node = nodes.find((item) => segment.toLowerCase().includes(item.label.toLowerCase()));
      const label = relationLabel(segment, nodes);
      return node && label ? [{ node, label }] : [];
    });
    for (let index = 0; index < steps.length - 1; index += 1) {
      if (steps[index]!.node.id === steps[index + 1]!.node.id) continue;
      edges.push({
        from: steps[index]!.node.id,
        to: steps[index + 1]!.node.id,
        label: steps[index]!.label,
        weight: index === 0 ? "accent" : "default",
      });
    }
  }
  return edges;
}

function edgesFromBrief(brief: KnowledgeBrief, nodes: DiagramNode[]): DiagramEdge[] {
  return brief.claims
    .filter((claim) => claim.kind === "mechanism" || claim.kind === "principle")
    .flatMap((claim) => {
      const hits = nodes.filter((node) => claim.text.toLowerCase().includes(node.label.toLowerCase()));
      if (hits.length < 2) return [];
      return hits.slice(0, -1).map((node, index) => ({
        from: node.id,
        to: hits[index + 1]!.id,
        label: clip(claim.value || relationLabel(claim.text, hits), 32).toUpperCase(),
        weight: index === 0 ? "accent" as const : "default" as const,
        claimIds: [claim.id],
        sourceRefs: claim.sourceUrl ? [claim.sourceUrl] : [],
      }));
    })
    .slice(0, 12);
}

function uniqueEdges(edges: DiagramEdge[]) {
  const seen = new Map<string, DiagramEdge>();
  edges.forEach((edge) => {
    const key = `${edge.from}|${edge.to}|${edge.label}`;
    const previous = seen.get(key);
    if (!previous) {
      seen.set(key, edge);
      return;
    }
    seen.set(key, {
      ...previous,
      claimIds: [...new Set([...(previous.claimIds ?? []), ...(edge.claimIds ?? [])])].slice(0, 6),
      sourceRefs: [...new Set([...(previous.sourceRefs ?? []), ...(edge.sourceRefs ?? [])])].slice(0, 4),
      weight: previous.weight === "accent" || edge.weight === "accent" ? "accent" : previous.weight,
    });
  });
  return [...seen.values()].slice(0, 12);
}

/** El diagrama por defecto: interfaz → lógica → datos. No lo emite quien
 *  entendió el tema; lo emite quien no tenía nada que dibujar. Se acepta solo
 *  cuando la lámina trata precisamente de esa separación por capas. */
const GENERIC_STACK = [
  /^(interfaz|ui|frontend|cliente|capa de presentaci[oó]n|interfaz web|web|app)\b/i,
  /^(l[oó]gica|l[oó]gica de negocio|backend|servidor|capa de aplicaci[oó]n|api)\b/i,
  /^(base de datos|datos|bd|db|persistencia|almacenamiento)\b/i,
];

function isGenericStack(ir: DiagramIR): boolean {
  if (ir.type === "layers" || ir.type === "pyramid") return false;
  if (ir.nodes.length !== 3) return false;
  return GENERIC_STACK.every((pattern, index) => pattern.test(ir.nodes[index]!.label.trim()));
}

export function diagramValueIssues(ir: DiagramIR): string[] {
  const issues: string[] = [];
  const labels = ir.nodes.map((node) => normalizeLabel(node.label));
  if (new Set(labels).size !== labels.length) issues.push("duplicate-nodes");
  if (ir.nodes.some((node) => /^(nodo|node|paso|step|elemento|item)\s*\d*$/i.test(node.label))) issues.push("placeholder-node");
  if (isGenericStack(ir)) issues.push("default-stack");
  if (ir.type === "architecture") {
    const connected = new Set(ir.edges.flatMap((edge) => [edge.from, edge.to]));
    if (!ir.edges.length || connected.size < 2) issues.push("missing-real-relationships");
  }
  if ((ir.type === "flowchart" || ir.type === "sequence" || ir.type === "loop-flow") && ir.edges.length < ir.nodes.length - 1) {
    issues.push("incomplete-order");
  }
  if ((ir.type === "layers" || ir.type === "pyramid") && ir.nodes.length < 3) issues.push("missing-hierarchy");
  if (ir.type === "comparison") {
    // Una comparación necesita dos lados y algo que contrastar en cada uno.
    if (ir.nodes.length < 2) issues.push("missing-comparison-items");
    if (ir.nodes.every((node) => !node.sub)) issues.push("comparison-without-criteria");
  }
  if (ir.type === "quadrant") {
    const axes = ir.zones.slice(0, 2).map((zone) => normalizeLabel(zone.label));
    if (ir.nodes.length < 2) issues.push("missing-comparison-items");
    if (axes.length < 2 || axes[0] === axes[1] || axes.some((axis) => /^eje\s*[xy]$|^matriz$/i.test(axis))) {
      issues.push("missing-quadrant-axes");
    }
  }
  return issues;
}

export const diagramHasEditorialValue = (ir: DiagramIR) => diagramValueIssues(ir).length === 0;

export function diagramEvidenceCoverage(ir: DiagramIR) {
  const relations = ir.edges.length;
  const groundedRelations = ir.edges.filter((edge) => (edge.claimIds?.length ?? 0) > 0 || (edge.sourceRefs?.length ?? 0) > 0).length;
  return {
    relations,
    groundedRelations,
    ratio: relations ? groundedRelations / relations : 1,
  };
}

export function diagramComplexityBudget(
  channel: string = "instagram_portrait",
  readingLevel: KnowledgeBrief["readingLevel"] = "general",
) {
  const verticalPenalty = channel === "tiktok_vertical" ? 1 : 0;
  const base = readingLevel === "beginner" ? 5
    : readingLevel === "general" || !readingLevel ? 6
    : readingLevel === "technical" ? 7
    : 8;
  const maxNodes = Math.max(4, base - verticalPenalty);
  return { maxNodes, maxEdges: Math.max(3, maxNodes + 1), maxWordsPerNode: readingLevel === "beginner" ? 5 : 7 };
}

/** Reduce densidad sin alterar la semántica: conserva foco y orden, y elimina
 * relaciones cuyos extremos ya no existen. */
export function applyDiagramComplexityBudget(
  ir: DiagramIR,
  channel?: string,
  readingLevel?: KnowledgeBrief["readingLevel"],
): DiagramIR {
  const budget = diagramComplexityBudget(channel, readingLevel);
  // La prioridad decide QUÉ nodos sobreviven al recorte…
  const preferred = [
    ...ir.nodes.filter((node) => ir.focal.includes(node.id)),
    ...ir.nodes.filter((node) => !ir.focal.includes(node.id)),
  ];
  const kept = new Set(preferred.slice(0, budget.maxNodes).map((node) => node.id));
  // …pero se dibujan en el orden en que se declararon. En layers, sequence y
  // pyramid el orden ES el significado: reordenar por foco ponía las entidades
  // de Clean Architecture encima de los frameworks, que es justo lo contrario
  // de lo que el diagrama explica.
  const nodes = ir.nodes.filter((node) => kept.has(node.id));
  const ids = kept;
  const clippedNodes = nodes.map((node) => ({
    ...node,
    label: clip(node.label.split(/\s+/).slice(0, budget.maxWordsPerNode).join(" "), 48),
  }));
  const edges = ir.edges.filter((edge) => ids.has(edge.from) && ids.has(edge.to)).slice(0, budget.maxEdges);
  const zones = ir.zones
    .map((zone) => ({ ...zone, nodes: zone.nodes.filter((id) => ids.has(id)) }))
    .filter((zone) => zone.nodes.length > 0);
  return {
    ...ir,
    nodes: clippedNodes,
    edges,
    zones,
    focal: ir.focal.filter((id) => ids.has(id)),
  };
}

/** Los dos lados de una comparación: las opciones del brief, o los nombres que
 *  el copy contrasta con "vs". El sub de cada lado es lo que lo distingue. */
function comparisonNodes(brief: KnowledgeBrief | undefined, source: string, body: string): DiagramNode[] {
  const used = new Set<string>();
  const options = (brief?.entities ?? []).filter((entity) => entity.role === "option-a" || entity.role === "option-b");
  const winner = brief?.verdict?.choice.toLowerCase() ?? "";
  if (options.length >= 2) {
    return options.slice(0, 4).map((entity, index) => {
      const focal = winner.includes(entity.name.toLowerCase());
      // Los dos lados se dibujan iguales salvo que el veredicto elija uno.
      const node = nodeFromLabel(entity.name, index, used, focal ? "focal" : "backend");
      node.label = clip(entity.name, 48);
      node.sub = comparisonSub(brief, entity.name, body);
      node.tag = index === 0 ? "A" : index === 1 ? "B" : `C${index}`;
      const evidence = (brief?.claims ?? []).filter((claim) =>
        claim.entity === entity.name || claim.text.toLowerCase().includes(entity.name.toLowerCase()));
      if (evidence.length) {
        node.claimIds = evidence.map((claim) => claim.id).slice(0, 6);
        node.sourceRefs = evidence.flatMap((claim) => claim.sourceUrl ? [claim.sourceUrl] : []).slice(0, 4);
      }
      return node;
    });
  }
  // Sin brief, "A vs B" en el copy sigue siendo una comparación legítima.
  const versus = source.match(/([\p{L}\p{N}accent.+#-]{2,28}(?:\s[\p{L}\p{N}.+#-]{1,18})?)\s+(?:vs\.?|versus|contra|o)\s+([\p{L}\p{N}.+#-]{2,28}(?:\s[\p{L}\p{N}.+#-]{1,18})?)/iu);
  if (!versus) return [];
  return [versus[1]!, versus[2]!].map((name, index) => {
    const node = nodeFromLabel(name.trim(), index, used, index === 0 ? "input" : "backend");
    node.label = clip(name.trim(), 48);
    node.sub = comparisonSub(brief, name.trim(), body);
    node.tag = index === 0 ? "A" : "B";
    return node;
  });
}

/** Qué se dice de este lado en el cuerpo. Sin esto la comparación son dos
 *  cajas con nombres y nada que comparar. */
function comparisonSub(brief: KnowledgeBrief | undefined, name: string, body: string): string {
  // Un claim anclado a esta opción vence a cualquier frase que la nombre de
  // paso, y entre los anclados gana el que trae cifra: es lo único que hace
  // que la caja compare algo en vez de repetir el titular.
  const anchored = (brief?.claims ?? []).filter((claim) => claim.entity === name);
  const measured = anchored.find((claim) => claim.kind === "number" && !!claim.value) ?? anchored[0];
  if (measured) {
    const figure = measured.kind === "number" && measured.value
      ? `${measured.value}${measured.unit ? ` ${measured.unit}` : ""}`
      : "";
    const text = stripEnd(measured.text.replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig"), " ")
      .replace(/\s+/g, " ").replace(/^[\s,:;–—-]+/, "").trim());
    if (figure && text) return clipAtWord(`${figure} · ${text}`, 72);
    if (figure) return figure;
    if (text) return clipAtWord(text, 72);
  }
  // El copy suele usar la forma corta ("V4-Pro") aunque la entidad se llame
  // "DeepSeek V4-Pro". Se prueba el nombre completo y luego la forma corta.
  const words = name.split(/\s+/);
  const aliases = [name, ...(words.length > 1 ? [words[words.length - 1]!, words[0]!] : [])]
    .filter((alias) => alias.length >= 3);
  for (const alias of aliases) {
    const lower = alias.toLowerCase();
    const claim = (brief?.claims ?? []).find((item) => item.text.toLowerCase().includes(lower));
    const raw = claim
      ? (claim.value || claim.text)
      : body.split(/(?<=[.!?])\s+|\n+/).find((item) => item.toLowerCase().includes(lower)) ?? "";
    if (!raw) continue;
    // El nombre ya es el titular de la caja: repetirlo gasta el ancho y deja la
    // frase cortada a mitad.
    const withoutName = aliases.reduce(
      (text, item) => text.replace(new RegExp(item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig"), " "),
      raw,
    ).replace(/\s+/g, " ").trim();
    const cleaned = stripEnd(withoutName.replace(/^[\s,:;–—-]+/, ""));
    if (cleaned) return clipAtWord(cleaned, 72);
  }
  return "";
}

function projectedTakeaway(brief?: KnowledgeBrief) {
  const value = brief?.desiredShift || brief?.verdict?.because || brief?.stance || "";
  return value ? clip(value, 180) : "";
}

export function projectDiagramIr(input: {
  type: DiagramType;
  brief?: KnowledgeBrief;
  headline?: string;
  body?: string;
  decision?: DiagramDecision;
  channel?: string;
}): DiagramIR | undefined {
  const source = `${input.headline ?? ""}\n${input.body ?? ""}`.trim();
  const fromBrief = input.brief ? nodesFromBrief(input.brief, input.type, source) : [];
  const used = new Set(fromBrief.map((node) => node.id));
  const copyNodes = nodesFromCopy(input.type, input.body ?? "");
  // Una comparación se arma con las opciones del brief, no con las frases del
  // cuerpo: los lados son entidades, no pasos.
  if (input.type === "comparison") {
    const sides = comparisonNodes(input.brief, source, input.body ?? "");
    if (sides.length < 2) return undefined;
    const compared = sanitizeDiagramIr({
      type: "comparison",
      decision: input.decision,
      question: clip(input.headline ?? "", 140),
      takeaway: projectedTakeaway(input.brief),
      focal: sides.filter((node) => node.kind === "focal").map((node) => node.id).slice(0, 2),
      zones: input.brief?.criteria.length
        ? [{ id: "criterio", label: clip(input.brief.criteria[0]!.name, 24).toUpperCase(), nodes: sides.map((node) => node.id).slice(0, 6) }]
        : [],
      nodes: sides,
      edges: [],
    }, "comparison");
    if (!compared || !diagramHasEditorialValue(compared)) return undefined;
    return applyDiagramComplexityBudget(compared, input.channel, input.brief?.readingLevel);
  }
  const ordered = input.type === "flowchart" || input.type === "sequence" || input.type === "layers" || input.type === "pyramid" || input.type === "loop-flow";
  const minimumOrderedNodes = input.type === "layers" || input.type === "pyramid" ? 3 : 2;
  const primary = ordered && copyNodes.length >= minimumOrderedNodes ? copyNodes : fromBrief;
  const extra = copyNodes
    .filter((node) => !primary.some((item) => normalizeLabel(item.label) === normalizeLabel(node.label)))
    .map((node, index) => ({ ...node, id: uniqueId(slug(node.label, `n${primary.length + index + 1}`), used) }));
  const nodes = (primary.length >= 2 ? primary : [...primary, ...extra]).slice(0, 9);
  if (nodes.length < minimumOrderedNodes) return undefined;
  const focal = nodes.filter((node) => node.kind === "focal").map((node) => node.id).slice(0, 2);
  const edges = ordered
    ? sequentialEdges(nodes)
    : input.type === "architecture"
      ? uniqueEdges([...relationalEdges(source, nodes), ...(input.brief ? edgesFromBrief(input.brief, nodes) : [])])
      : [];
  const loop = input.type === "loop-flow" && nodes.length >= 2
    ? {
        label: "agentic loop",
        from: nodes[nodes.length - 1]!.id,
        to: nodes[0]!.id,
      }
    : undefined;
  const projected = sanitizeDiagramIr({
    type: input.type,
    decision: input.decision,
    question: clip(input.headline ?? "", 140),
    takeaway: projectedTakeaway(input.brief),
    focal,
    zones: input.brief ? zonesFromBrief(input.brief, nodes, input.type) : [],
    nodes,
    edges,
    loop,
  }, input.type);
  if (!projected || !diagramHasEditorialValue(projected)) return undefined;
  return applyDiagramComplexityBudget(projected, input.channel, input.brief?.readingLevel);
}

/**
 * Parsea sintaxis Mermaid (flowchart, graph, sequence) o DSL técnico a DiagramIR.
 * Permite que la IA o el usuario escriban relaciones limpias en texto.
 */
export function parseMermaidToDiagramIr(sourceText: string, fallbackType: DiagramType = "architecture"): DiagramIR | undefined {
  if (!sourceText || typeof sourceText !== "string") return undefined;
  const lines = sourceText.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("%%"));
  if (!lines.length) return undefined;

  let diagramType: DiagramType = fallbackType;
  const nodesMap = new Map<string, { label: string; kind: DiagramNodeKind; sub: string; tag: string }>();
  const rawEdges: Array<{ from: string; to: string; label: string; weight: DiagramEdgeWeight }> = [];
  const zonesMap = new Map<string, { label: string; nodeIds: string[] }>();
  let currentZone: { id: string; label: string; nodeIds: string[] } | null = null;
  const focalIds = new Set<string>();

  // Detectar tipo por directiva inicial
  const firstLine = lines[0]!.toLowerCase();
  if (firstLine.includes("sequencediagram")) {
    diagramType = "sequence";
  } else if (firstLine.includes("flowchart") || firstLine.includes("graph")) {
    if (firstLine.includes("lr") || firstLine.includes("rl")) {
      diagramType = "flowchart";
    } else {
      diagramType = "architecture";
    }
  }

  // Helper para inferir kind y tag a partir del texto y la forma
  const inferNodeKindAndTag = (label: string, shapeKind?: DiagramNodeKind): { kind: DiagramNodeKind; tag: string } => {
    if (shapeKind === "focal") return { kind: "focal", tag: "FOCO" };
    if (shapeKind === "store") return { kind: "store", tag: "DB" };
    if (shapeKind === "input") return { kind: "input", tag: "CLIENT" };
    if (shapeKind === "external") return { kind: "external", tag: "EXT" };

    const lower = label.toLowerCase();
    if (/\b(database|postgres|mysql|mongo|sqlite|redis|dynamodb|s3|storage|db|tabla)\b/.test(lower)) {
      return { kind: "store", tag: "DB" };
    }
    if (/\b(client|cliente|browser|navegador|mobile|app|usuario|user|frontend|ui|ios|android)\b/.test(lower)) {
      return { kind: "input", tag: "CLIENT" };
    }
    if (/\b(gateway|api|bff|ingress|router|proxy|nginx)\b/.test(lower)) {
      return { kind: "backend", tag: "GATEWAY" };
    }
    if (/\b(auth|jwt|oauth|keycloak|cognito|seguridad|login)\b/.test(lower)) {
      return { kind: "focal", tag: "AUTH" };
    }
    if (/\b(worker|queue|kafka|rabbitmq|job|cron|microservicio|service|backend|server)\b/.test(lower)) {
      return { kind: "backend", tag: "SERVICE" };
    }
    if (/\b(stripe|external|tercero|webhook|api externa|openai|gemini)\b/.test(lower)) {
      return { kind: "external", tag: "EXT" };
    }
    return { kind: "backend", tag: "NODE" };
  };

  const registerNode = (id: string, rawLabel?: string, shapeKind?: DiagramNodeKind) => {
    const cleanId = id.trim().replace(/[^a-zA-Z0-9_-]/g, "");
    if (!cleanId) return;
    const existing = nodesMap.get(cleanId);
    let label = rawLabel ? rawLabel.trim() : (existing?.label || cleanId);
    let sub = "";
    let tag = "";

    // Parsear "Label<br/>sub" o "Label<br>sub" o "Label | sub" o "[TAG] Label"
    const tagMatch = label.match(/^\[([A-Z0-9_-]{2,8})\]\s*(.*)$/i);
    if (tagMatch) {
      tag = tagMatch[1]!.toUpperCase();
      label = tagMatch[2]!.trim();
    }

    if (label.includes("<br/>") || label.includes("<br>") || label.includes("<br />")) {
      const parts = label.split(/<br\s*\/?>/i);
      label = parts[0]!.trim();
      sub = parts.slice(1).join(" ").trim();
    } else if (label.includes(" | ")) {
      const parts = label.split(" | ");
      label = parts[0]!.trim();
      sub = parts.slice(1).join(" ").trim();
    } else {
      const parenMatch = label.match(/^(.*?)\s*\((.*?)\)$/);
      if (parenMatch) {
        label = parenMatch[1]!.trim();
        sub = parenMatch[2]!.trim();
      }
    }

    const inferred = inferNodeKindAndTag(label, shapeKind);
    nodesMap.set(cleanId, {
      label: label || existing?.label || cleanId,
      kind: existing?.kind && existing.kind !== "backend" ? existing.kind : inferred.kind,
      sub: sub || existing?.sub || "",
      tag: tag || existing?.tag || inferred.tag,
    });

    if (currentZone && !currentZone.nodeIds.includes(cleanId)) {
      currentZone.nodeIds.push(cleanId);
    }
  };

  // Iterar líneas del diagrama
  for (const line of lines) {
    // Subgraph: subgraph ID ["Label"] o subgraph ID [Label]
    const subMatch = line.match(/^subgraph\s+([a-zA-Z0-9_-]+)(?:\s*\["?(.*?)"?\])?/i);
    if (subMatch) {
      const zid = subMatch[1]!.trim();
      const zlabel = (subMatch[2] || zid).trim();
      currentZone = { id: zid, label: zlabel, nodeIds: [] };
      continue;
    }
    if (line.toLowerCase() === "end") {
      if (currentZone && currentZone.nodeIds.length) {
        zonesMap.set(currentZone.id, { label: currentZone.label, nodeIds: currentZone.nodeIds });
      }
      currentZone = null;
      continue;
    }

    // Sequence diagram: Alice ->> Bob: Request label
    const seqMatch = line.match(/^([a-zA-Z0-9_-]+)\s*(?:->>|-->>|->|-->)\s*([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
    if (seqMatch) {
      diagramType = "sequence";
      const from = seqMatch[1]!.trim();
      const to = seqMatch[2]!.trim();
      const label = seqMatch[3]!.trim();
      registerNode(from);
      registerNode(to);
      rawEdges.push({ from, to, label, weight: line.includes("-->>") ? "dashed" : "default" });
      continue;
    }

    // Class / Focal assignment: class A focal / A:::focal
    const classMatch = line.match(/class\s+([a-zA-Z0-9_,-]+)\s+([a-zA-Z0-9_-]+)/i);
    if (classMatch) {
      const ids = classMatch[1]!.split(",").map((s) => s.trim());
      const cls = classMatch[2]!.toLowerCase();
      for (const cid of ids) {
        if (cls === "focal" || cls === "accent" || cls === "highlight") {
          focalIds.add(cid);
          const node = nodesMap.get(cid);
          if (node) node.kind = "focal";
        }
      }
      continue;
    }

    // Extraer definiciones de nodos explícitos en la línea (e.g. id[(Postgres)])
    const nodeDefRegex = /([a-zA-Z0-9_-]+)\s*(\(\[(.*?)\]\)|\{\{(.*?)\}\}|\{\[(.*?)\]\}|\[\((.*?)\)\]|\[\[(.*?)\]\]|\(\((.*?)\)\)|\((.*?)\)|\[(.*?)\]|\{(.*?)\}|>(.*?)\])/g;
    let match: RegExpExecArray | null;
    while ((match = nodeDefRegex.exec(line)) !== null) {
      const id = match[1]!;
      const shapeStr = match[2] || "";
      let shapeKind: DiagramNodeKind = "backend";

      if (shapeStr.startsWith("([")) {
        shapeKind = "input";
      } else if (shapeStr.startsWith("[(")) {
        shapeKind = "store";
      } else if (shapeStr.startsWith("[[")) {
        shapeKind = "external";
      } else if (shapeStr.startsWith(">") || shapeStr.startsWith("{")) {
        shapeKind = "focal";
      } else if (shapeStr.startsWith("(")) {
        shapeKind = "input";
      }

      const inner = shapeStr
        .replace(/^(\(\[|\[\(|\[\[|\(\(|\{|\[|>|\()/, "")
        .replace(/(\]\)|\)\]|\]\]|\)\)|\}|\]|\))$/, "")
        .replace(/^["']|["']$/g, "")
        .trim();

      const label = inner || id;
      registerNode(id, label, shapeKind);
    }

    // Extraer conexiones de flechas: A -->|label| B o A -- label --> B o A -.-> B o A ==> B
    const edgeRegex = /([a-zA-Z0-9_-]+)\s*(?:(?:-->\|(.*?)\||\s*--\s*(.*?)\s*-->|-->(?!\|)|==>(?:\|(.*?)\|)?|-\.->(?:\|(.*?)\|)?))\s*([a-zA-Z0-9_-]+)/g;
    while ((match = edgeRegex.exec(line)) !== null) {
      const from = match[1]!;
      const to = match[6]!;
      const label = (match[2] || match[3] || match[4] || match[5] || "").replace(/^["']|["']$/g, "").trim();
      let weight: DiagramEdgeWeight = "default";
      if (match[0].includes("==>")) weight = "accent";
      else if (match[0].includes("-.->")) weight = "dashed";

      registerNode(from);
      registerNode(to);
      rawEdges.push({ from, to, label, weight });
    }
  }

  // Convertir a estructura DiagramIR
  const nodes = Array.from(nodesMap.entries()).slice(0, 9).map(([id, data]) => ({
    id,
    label: clip(data.label, 48),
    kind: focalIds.has(id) ? ("focal" as const) : data.kind,
    sub: clip(data.sub, 72),
    tag: clip(data.tag || tagFromKind(data.kind), 8),
  }));

  if (nodes.length < 2) return undefined;

  const validIds = new Set(nodes.map((n) => n.id));
  const edges = rawEdges
    .filter((e) => validIds.has(e.from) && validIds.has(e.to) && e.from !== e.to)
    .slice(0, 12)
    .map((e) => ({
      from: e.from,
      to: e.to,
      label: clip(e.label, 32).toUpperCase(),
      weight: e.weight,
    }));

  const zones: DiagramZone[] = Array.from(zonesMap.entries())
    .slice(0, 3)
    .map(([id, z]) => ({
      id,
      label: clip(z.label.toUpperCase(), 24),
      nodes: z.nodeIds.filter((nid) => validIds.has(nid)).slice(0, 6),
    }))
    .filter((z) => z.nodes.length > 0);

  const focal = nodes.filter((n) => n.kind === "focal").map((n) => n.id).slice(0, 2);

  return sanitizeDiagramIr({
    type: diagramType,
    focal,
    zones,
    nodes,
    edges,
  }, diagramType);
}

/**
 * Convierte un DiagramIR en código Mermaid estándar y legible.
 */
export function diagramIrToMermaid(ir: DiagramIR): string {
  const isSeq = ir.type === "sequence";
  const isFlow = ir.type === "flowchart";
  const header = isSeq ? "sequenceDiagram" : isFlow ? "flowchart LR" : "flowchart TD";
  const lines: string[] = [header];

  const nodeMap = new Map<string, DiagramNode>(ir.nodes.map((n) => [n.id, n]));
  const inZones = new Set<string>();

  if (ir.zones && ir.zones.length > 0) {
    for (const zone of ir.zones) {
      lines.push(`  subgraph ${zone.id} ["${zone.label}"]`);
      for (const nid of zone.nodes) {
        const node = nodeMap.get(nid);
        if (node) {
          inZones.add(nid);
          lines.push(`    ${formatMermaidNode(node)}`);
        }
      }
      lines.push("  end");
    }
  }

  for (const node of ir.nodes) {
    if (!inZones.has(node.id)) {
      lines.push(`  ${formatMermaidNode(node)}`);
    }
  }

  for (const edge of ir.edges) {
    const label = edge.label ? `|${edge.label}|` : "";
    if (isSeq) {
      const arrow = edge.weight === "dashed" ? "-->>" : "->>";
      lines.push(`  ${edge.from} ${arrow} ${edge.to}: ${edge.label || "invoca"}`);
    } else if (edge.weight === "dashed") {
      lines.push(`  ${edge.from} -.->${label} ${edge.to}`);
    } else if (edge.weight === "accent") {
      lines.push(`  ${edge.from} ==>${label} ${edge.to}`);
    } else {
      lines.push(`  ${edge.from} -->${label} ${edge.to}`);
    }
  }

  return lines.join("\n");
}

function formatMermaidNode(node: DiagramNode): string {
  const content = node.sub ? `${node.label} (${node.sub})` : node.label;
  if (node.kind === "store") return `${node.id}[("${content}")]`;
  if (node.kind === "input") return `${node.id}(["${content}"])`;
  if (node.kind === "external") return `${node.id}[["${content}"]]`;
  if (node.kind === "focal") return `${node.id}>"${content}"]`;
  return `${node.id}["${content}"]`;
}

/**
 * Parser de texto rápido estilo DSL (e.g. `[Cliente] -> [API Gateway] -> [(Postgres)]`).
 */
export function parseQuickDslToDiagramIr(text: string): DiagramIR | undefined {
  return parseMermaidToDiagramIr(text);
}
