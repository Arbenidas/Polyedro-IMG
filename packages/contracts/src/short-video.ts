import { z } from "zod";
import { knowledgeBriefSchema } from "./knowledge-brief.js";
import { topicSourceSchema } from "./sources.js";

export const shortVideoFormatSchema = z.enum(["viral", "story", "auto"]);
export const shortVideoResolvedFormatSchema = z.enum(["viral", "story"]);
export const shortVideoDurationSchema = z.union([
  z.literal("auto"),
  z.literal(30),
  z.literal(45),
  z.literal(60),
  z.literal(90),
  z.literal(120),
  z.literal(180),
  z.literal(240),
  z.literal(300),
  z.literal(360),
  z.literal(420),
  z.literal(480),
  z.literal(600),
]);
export const shortVideoResolvedDurationSchema = z.union([
  z.literal(30),
  z.literal(45),
  z.literal(60),
  z.literal(90),
  z.literal(120),
  z.literal(180),
  z.literal(240),
  z.literal(300),
  z.literal(360),
  z.literal(420),
  z.literal(480),
  z.literal(600),
]);
/** Los tres pilares de marca personal. Cada guion pertenece a uno y eso decide
 *  su columna narrativa, no solo su tono. */
export const shortVideoPillarSchema = z.enum(["educational", "storytelling", "authority"]);

export const shortVideoNarrativeArcSchema = z.enum([
  // Educativo: enseña algo aplicable.
  "explainer",
  "common-mistake",
  "myth-vs-fact",
  "step-tutorial",
  "framework",
  "quick-tips",
  "do-vs-dont",
  "experiment",
  "versus",
  // Storytelling: la experiencia propia sostiene la lección.
  "big-dream",
  "the-challenge",
  "breakthrough",
  "about-me",
  "hero-journey",
  "man-in-hole",
  "friction-pov",
  // Autoridad: demuestra de lo que somos capaces.
  "versus-benchmark",
  "from-scratch",
  "personal-transformation",
  "client-transformation",
  "teardown",
  // Arcos previos: guiones ya guardados los siguen usando.
  "start",
  "origin-story",
  "failure-lesson",
  "build-log",
  "case-study",
]);
export const shortVideoBeatPurposeSchema = z.enum([
  "stop",
  "tease",
  "add-value",
  "re-hook",
  "payoff",
  "cta",
  "hook",
  "context",
  "proof",
  "turn",
  "scene",
  "obstacle",
  "insight",
  "now",
]);

/** Los ejemplos son PLANTILLAS DE FORMA, no datos. Los corchetes se rellenan
 *  con cifras del KnowledgeBrief: si aquí hubiera números concretos, el modelo
 *  los copiaría como hechos y el guion citaría datos que nadie midió. */
export const shortVideoHookLibrary = [
  { id: "substitution", label: "Sustitución Económica", examples: ["Deja de pagar [precio del claim] por [producto]. Esta alternativa corre local.", "[Herramienta gratuita] reemplaza [producto de pago] para este caso."] },
  { id: "execution-error", label: "Error de Ejecución", examples: ["Si sigues [práctica del source], estás pagando [costo medido en el claim].", "El error de [área] que aparece en [caso concreto del source]."] },
  { id: "exclusive-knowledge", label: "Conocimiento Exclusivo", examples: ["[Ajuste concreto] cambia [comportamiento], y casi nadie lo toca.", "Lo que no dice el README de [herramienta] sobre [parámetro]."] },
  { id: "synthetic-interrupt", label: "Pattern Interrupt Sintético", examples: ["([Señal visual del source: error en rojo, alerta]) Antes de [acción obvia], mirá esto.", "([Estado roto concreto]) Este cambio de una línea lo arregla."] },
  { id: "outcome-first", label: "Demostración Inversa", examples: ["[Resultado medido del claim] en [contexto del source]. Te muestro cómo.", "Mirá el resultado primero: [salida concreta del source]."] },
  { id: "numeric-transformation", label: "Transformación Numérica", examples: ["Pasó de [valor antes] a [valor después] cambiando [una cosa].", "[Métrica] bajó a [valor], y el cambio fue [causa concreta]."] },
  { id: "contrarian", label: "Contraste / Opinión", examples: ["La mayoría resuelve esto al revés.", "Lo popular no es lo que mejor funciona."] },
  { id: "open-loop", label: "Tensión Abierta", examples: ["Hay una razón por la que esto se siente difícil.", "La parte importante no es la que parece."] },
  { id: "direct-value", label: "Valor Directo", examples: ["En 30 segundos entendés cuándo usarlo.", "Tres señales para decidir sin adivinar."] },
  { id: "visceral-friction", label: "Fricción Visceral", examples: ["Perdí 4 horas peleando con [librería] por culpa de una sola línea.", "No vuelvas a configurar [herramienta] hasta ver este fallo oculto."] },
  { id: "teardown-hook", label: "Autopsia / Desarme", examples: ["Así se cayó [sistema] en producción con 1000 usuarios activos.", "Desarmé el código de [herramienta] y encontré esta bomba de tiempo."] },
] as const;

/** Sin frases-comodín: el prompt exige que la retención salga del propio relato.
 *  Estas son formas neutras, no líneas para copiar tal cual. */
export const shortVideoRetentionLibrary = [
  "Pero aquí cambia la historia.", "La segunda parte contradice la primera.",
  "Mira qué ocurre cuando quitamos esto.", "Este es el punto que suele perderse.",
  "Ahora compáralo con el resultado.",
] as const;

export const shortVideoCtaLibrary = [
  { id: "dm-keyword", label: "Palabra Clave por DM", examples: ["Comenta PROMPT y te mando la guía completa por privado.", "Comenta STACK para recibir la lista de herramientas en tu DM."] },
  { id: "save-reference", label: "Guardado de Referencia", examples: ["Guárdalo para tu próxima decisión de stack.", "Guarda este video para cuando tengas que configurar el servidor."] },
  { id: "debate-polarization", label: "Debate / Comentarios", examples: ["¿Crees que esta IA va a reemplazar a los devs Junior este año? Déjalo en comentarios.", "¿Python o Rust para este caso de uso? Te leo abajo."] },
  { id: "cliffhanger-series", label: "Continuidad por Cliffhanger", examples: ["Aplica la parte 1 hoy. Mañana subo la parte 2, sígueme para no perdértela.", "En el siguiente video desarmo la arquitectura completa."] },
  { id: "save", label: "Guardar", examples: ["Guárdalo para tu próxima decisión.", "Úsalo como checklist la próxima vez."] },
  { id: "comment", label: "Comentar", examples: ["¿Cuál de estas dos opciones elegirías?", "Cuéntame dónde se rompe tu proceso."] },
  { id: "share", label: "Compartir", examples: ["Envíalo a quien todavía empieza por la herramienta.", "Compártelo con tu equipo antes de la próxima reunión."] },
  { id: "follow", label: "Seguir serie", examples: ["En el siguiente desarmo el paso que falta.", "Sigue la serie para ver el sistema completo."] },
  { id: "action", label: "Aplicar", examples: ["Pruébalo hoy con un caso pequeño.", "Cambia este paso y mide la diferencia."] },
] as const;

/** Canonical spine fields are Spanish. English names map 1:1 for UI/API callers. */
export const shortVideoSpineFieldMap = {
  impulse: "impulso",
  scene: "escena",
  obstacles: "obstaculos",
  turn: "giro",
  now: "ahora",
  lesson: "leccion",
} as const;

export const shortVideoMissingSpine = "No consta en el texto fuente.";
export const shortVideoStoryWordsPerMinute = 150;

/** Cuántas palabras entran realmente en la duración pedida. Sin este número el
 *  modelo entrega beats de cinco palabras y el guion "dura" 90 s sobre el papel
 *  pero se dice en veinte. */
/** Cuánto pesa cada propósito cuando se reparte el tiempo. El gancho y el CTA
 *  no entran aquí: tienen tope propio y se descuentan antes. */
const BEAT_WEIGHTS: Partial<Record<ShortVideoBeatPurpose, number>> = {
  tease: 1, context: 1, "re-hook": 0.7, "add-value": 1.4, proof: 1.2,
  payoff: 1.2, scene: 1.2, obstacle: 1.1, turn: 1, insight: 1.1, now: 0.9,
};

/** Los primeros segundos son los que deciden si alguien se queda, y el cierre
 *  necesita aire para que el CTA se entienda. Sin esto el modelo divide la
 *  duración en partes iguales —seis bloques de diez segundos— y el eje de
 *  tiempo deja de informar: si todo mide lo mismo, no hay ritmo que mirar.
 *
 *  Devuelve los segundos de cada beat, sumando exactamente `durationSeconds`.
 *  Devuelve `undefined` cuando el plan no cabe (demasiados beats para el
 *  tiempo pedido): ahí es mejor no imponer nada que imponer beats de un segundo. */
export function shortVideoBeatSeconds(
  durationSeconds: number,
  beatPurposes: readonly ShortVideoBeatPurpose[],
): number[] | undefined {
  const total = Math.round(durationSeconds);
  const count = beatPurposes.length;
  if (count < 2 || total < count * 2) return undefined;

  const opensWithHook = beatPurposes[0] === "stop" || beatPurposes[0] === "hook";
  const closesWithCta = beatPurposes[count - 1] === "cta";
  const hook = opensWithHook ? (total <= 60 ? 3 : 5) : 0;
  const cta = closesWithCta ? (total <= 60 ? 4 : 6) : 0;

  const middleFrom = opensWithHook ? 1 : 0;
  const middleTo = closesWithCta ? count - 1 : count;
  const middle = beatPurposes.slice(middleFrom, middleTo);
  const remaining = total - hook - cta;
  // Con muy poco aire en el medio, imponer el ritmo empeora el guion.
  if (!middle.length || remaining < middle.length * 2) return undefined;

  const weights = middle.map((purpose) => BEAT_WEIGHTS[purpose] ?? 1);
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  const seconds = new Array<number>(count).fill(0);
  if (opensWithHook) seconds[0] = hook;
  if (closesWithCta) seconds[count - 1] = cta;
  middle.forEach((_, index) => {
    seconds[middleFrom + index] = Math.max(2, Math.round((remaining * weights[index]!) / weightSum));
  });

  // El redondeo nunca cuadra solo: la diferencia se le carga al beat más largo
  // del medio, que es el único que puede absorberla sin quedarse sin aire.
  let drift = total - seconds.reduce((sum, value) => sum + value, 0);
  while (drift !== 0) {
    let target = middleFrom;
    for (let index = middleFrom; index < middleTo; index++) {
      if (seconds[index]! > seconds[target]!) target = index;
    }
    const step = drift > 0 ? 1 : -1;
    if (step < 0 && seconds[target]! <= 2) return undefined;
    seconds[target] = seconds[target]! + step;
    drift -= step;
  }
  return seconds;
}

export function shortVideoSpeechBudget(durationSeconds: number, beatCount: number) {
  const seconds = Math.max(1, Math.round(durationSeconds));
  const beats = Math.max(1, Math.round(beatCount));
  const totalWords = Math.round((seconds / 60) * shortVideoStoryWordsPerMinute);
  return {
    wordsPerMinute: shortVideoStoryWordsPerMinute,
    totalWords,
    wordsPerBeat: Math.max(8, Math.round(totalWords / beats)),
  };
}

/** Voz de marca que el guion necesita para sonar dicho por alguien. El plan
 *  editorial ya la recibía; el guion se generaba sin ella y salía neutro. */
export const shortVideoBrandVoiceSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(600).default(""),
  tone: z.string().trim().max(240).default(""),
  register: z.string().trim().max(60).default(""),
  humorStyle: z.string().trim().max(240).default(""),
  bilingualNote: z.string().trim().max(240).default(""),
  antiPatterns: z.array(z.string().trim().min(1).max(160)).max(8).default([]),
});

export type ShortVideoBrandVoice = z.infer<typeof shortVideoBrandVoiceSchema>;

/** El id suelto ("substitution") no le dice nada al modelo. Viaja la definición
 *  y las plantillas de forma para que la familia elegida cambie el resultado. */
export const shortVideoPatternHintSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(80),
  examples: z.array(z.string().trim().min(1).max(240)).max(3).default([]),
});

export type ShortVideoPatternHint = z.infer<typeof shortVideoPatternHintSchema>;

function patternHint(
  library: ReadonlyArray<{ id: string; label: string; examples: readonly string[] }>,
  id: string | undefined,
): ShortVideoPatternHint | undefined {
  const found = id ? library.find((item) => item.id === id) : undefined;
  if (!found) return undefined;
  return { id: found.id, label: found.label, examples: found.examples.slice(0, 3) };
}

export const shortVideoHookHint = (id?: string) => patternHint(shortVideoHookLibrary, id);
export const shortVideoCtaHint = (id?: string) => patternHint(shortVideoCtaLibrary, id);

/** Lo que el servidor necesita para escribir: qué pilar, qué arco, cuántos
 *  beats con qué propósito y cuántas palabras entran en la duración. */
export const shortVideoResolvedBlueprintSchema = z.object({
  pillar: shortVideoPillarSchema,
  narrativeArc: shortVideoNarrativeArcSchema,
  format: shortVideoResolvedFormatSchema,
  duration: shortVideoResolvedDurationSchema,
  intent: z.string().trim().max(240).default(""),
  guide: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
  beatPurposes: z.array(shortVideoBeatPurposeSchema).min(1).max(40),
  speechBudget: z.object({
    totalWords: z.number().int().min(1).max(2_600),
    wordsPerBeat: z.number().int().min(1).max(400),
  }),
  /** Segundos de cada beat. El gancho no dura lo mismo que un beat de valor, y
   *  el modelo repartía la duración en partes iguales. */
  beatSeconds: z.array(z.number().int().min(1).max(600)).max(40).optional(),
});

export type ShortVideoResolvedBlueprint = z.infer<typeof shortVideoResolvedBlueprintSchema>;

export const shortVideoSpineSchema = z.object({
  impulso: z.string().trim().min(1).max(400),
  escena: z.string().trim().min(1).max(400),
  obstaculos: z.array(z.string().trim().min(1).max(300)).max(8).default([]),
  giro: z.string().trim().min(1).max(400),
  ahora: z.string().trim().min(1).max(400),
  leccion: z.string().trim().min(1).max(400),
});

export const shortVideoScriptInputSchema = z.object({
  mode: z.enum(["idea", "text"]),
  source: z.string().trim().min(3).max(30_000),
  audience: z.string().trim().max(120).optional(),
  format: shortVideoFormatSchema.default("auto"),
  duration: shortVideoDurationSchema.default("auto"),
  angle: z.string().trim().max(300).optional(),
  objective: z.enum(["teach", "save", "comment", "share", "follow", "action", "dm-keyword", "save-reference", "debate", "cliffhanger"]).default("teach"),
  hookFamily: z.string().trim().max(40).optional(),
  ctaFamily: z.string().trim().max(40).optional(),
  researchDepth: z.enum(["deep", "off"]).default("deep"),
  sources: z.array(topicSourceSchema).max(12).default([]),
  /** Hechos tipados del draft aprobado. Es la capa de evidencia del guion: sin
   *  esto el modelo solo tiene prosa cruda y termina inventando cifras. */
  knowledgeBrief: knowledgeBriefSchema.optional(),
  /** Cómo habla la marca. Sin esto el guion sale correcto y de nadie. */
  brand: shortVideoBrandVoiceSchema.optional(),
  /** Pilar y arco pedidos por el editor. Ausentes = los elige el clasificador. */
  pillar: shortVideoPillarSchema.optional(),
  narrativeArc: shortVideoNarrativeArcSchema.optional(),
  /** Columna narrativa ya resuelta por `resolveShortVideoRequest`. Es la única
   *  implementación: el servidor la aplica tal cual en vez de re-deducirla. */
  blueprint: shortVideoResolvedBlueprintSchema.optional(),
  hookGuide: shortVideoPatternHintSchema.optional(),
  ctaGuide: shortVideoPatternHintSchema.optional(),
}).superRefine((input, context) => {
  if (input.mode === "text" && input.source.length < 80) context.addIssue({ code: "custom", path: ["source"], message: "Pega un texto más completo o cambia a idea." });
});

export const shortVideoBeatSchema = z.object({
  start: z.number().min(0).max(600),
  end: z.number().min(1).max(600),
  purpose: shortVideoBeatPurposeSchema,
  voiceover: z.string().trim().min(1).max(900),
  onScreen: z.string().trim().max(120),
  visual: z.string().trim().min(1).max(240),
  edit: z.string().trim().min(1).max(180),
  /** Optional for old saved scripts. A concrete overlay or animation cue for the editor. */
  motionGraphic: z.string().trim().max(240).optional(),
});

/** Lo que el gate de voz encontró en el guion que se entrega. Viaja con el
 *  script para que el estudio diga qué línea hay que rehacer y por qué, en vez
 *  de un score suelto. `beat` es el índice del beat señalado. */
export const shortVideoVoiceIssueSchema = z.object({
  id: z.string().trim().min(1).max(60),
  severity: z.enum(["high", "medium", "low"]),
  message: z.string().trim().min(1).max(300),
  beat: z.number().int().min(0).max(39).optional(),
  sample: z.string().trim().max(200).optional(),
});

export const shortVideoVoiceAuditSchema = z.object({
  score: z.number().int().min(0).max(100),
  passes: z.boolean(),
  issues: z.array(shortVideoVoiceIssueSchema).max(14),
  metrics: z.object({
    registerSlips: z.number().int().min(0),
    unsayableLines: z.number().int().min(0),
    slopHits: z.number().int().min(0),
    hookIssues: z.number().int().min(0),
    interchangeableLines: z.number().int().min(0),
    /** Palabras dichas sobre las que caben en la duración. 1 = el guion llena
     *  su tiempo; 0.5 = se graba en la mitad. */
    speechFill: z.number().min(0),
  }),
});

export type ShortVideoVoiceIssue = z.infer<typeof shortVideoVoiceIssueSchema>;
export type ShortVideoVoiceAudit = z.infer<typeof shortVideoVoiceAuditSchema>;

export const shortVideoScriptSchema = z.object({
  version: z.literal(1),
  title: z.string().trim().min(1).max(160),
  topic: z.string().trim().min(1).max(500),
  angle: z.string().trim().min(1).max(300),
  hook: z.string().trim().min(1).max(240),
  hookFamily: z.string().trim().min(1).max(40),
  format: shortVideoResolvedFormatSchema,
  duration: z.number().int().min(15).max(600),
  narrativeArc: shortVideoNarrativeArcSchema,
  spine: shortVideoSpineSchema,
  beats: z.array(shortVideoBeatSchema).min(4).max(40),
  caption: z.string().trim().min(1).max(1_200),
  cta: z.string().trim().min(1).max(240),
  ctaFamily: z.string().trim().min(1).max(40),
  alternateHooks: z.array(z.string().trim().min(1).max(240)).min(3).max(6),
  retentionLines: z.array(z.string().trim().min(1).max(180)).min(2).max(6),
  hashtags: z.array(z.string().trim().min(2).max(40)).max(8),
  whyItWorks: z.array(z.string().trim().min(1).max(180)).min(2).max(6),
  /** Ausente en los guiones guardados antes del gate de voz. */
  voiceAudit: shortVideoVoiceAuditSchema.optional(),
}).superRefine((script, context) => {
  const minBeats = script.format === "story" ? 6 : 4;
  const maxBeats = script.format === "story" ? 40 : 10;
  if (script.beats.length < minBeats || script.beats.length > maxBeats) {
    context.addIssue({
      code: "custom",
      path: ["beats"],
      message: script.format === "story" ? "Una historia lleva de 6 a 40 beats." : "Un viral lleva de 4 a 10 beats.",
    });
  }
});

export type ShortVideoFormat = z.infer<typeof shortVideoFormatSchema>;
export type ShortVideoResolvedFormat = z.infer<typeof shortVideoResolvedFormatSchema>;
export type ShortVideoDuration = z.infer<typeof shortVideoDurationSchema>;
export type ShortVideoResolvedDuration = z.infer<typeof shortVideoResolvedDurationSchema>;
export type ShortVideoNarrativeArc = z.infer<typeof shortVideoNarrativeArcSchema>;
export type ShortVideoBeatPurpose = z.infer<typeof shortVideoBeatPurposeSchema>;
export type ShortVideoSpine = z.infer<typeof shortVideoSpineSchema>;
export type ShortVideoBeat = z.infer<typeof shortVideoBeatSchema>;
export type ShortVideoScriptInput = z.infer<typeof shortVideoScriptInputSchema>;
export type ShortVideoScript = z.infer<typeof shortVideoScriptSchema>;

export type ShortVideoClassification = {
  format: ShortVideoResolvedFormat;
  duration: ShortVideoResolvedDuration;
  pillar: ShortVideoPillar;
  narrativeArc: ShortVideoNarrativeArc;
  obstacleCount: number;
};

export type ShortVideoPillar = z.infer<typeof shortVideoPillarSchema>;

export type ShortVideoBlueprint = {
  id: ShortVideoNarrativeArc;
  pillar: ShortVideoPillar;
  format: ShortVideoResolvedFormat;
  label: string;
  /** Qué hace este arco. Viaja al prompt: es la instrucción de estructura. */
  intent: string;
  /** Qué debe contener cada beat, en orden. Una línea por beat. */
  guide: readonly string[];
  beatPurposes: readonly ShortVideoBeatPurpose[];
};

export const shortVideoBlueprints: Record<ShortVideoNarrativeArc, ShortVideoBlueprint> = {
  // ── Educativo ────────────────────────────────────────────────────────────
  explainer: {
    id: "explainer", pillar: "educational", format: "story", label: "Explicativo a fondo",
    intent: "Explica un concepto que no se entiende a la primera con la escalera completa: qué es, para qué sirve, cómo funciona, analogía, ejemplo, error común y límites.",
    guide: [
      "El concepto y el malentendido que vamos a resolver.",
      "Qué es, en una frase que entienda alguien que nunca lo vio.",
      "Para qué sirve y qué problema resuelve; por qué existe.",
      "Cómo funciona por dentro: el mecanismo, paso a paso.",
      "La analogía cotidiana que lo aterriza.",
      "El ejemplo mínimo completo: la entrada y el resultado.",
      "El error o la confusión más común, y cómo darse cuenta.",
      "Cuándo NO aplica o qué cuidado exige.",
      "El siguiente paso concreto.",
    ],
    beatPurposes: ["stop", "context", "context", "add-value", "add-value", "insight", "proof", "obstacle", "turn", "cta"],
  },
  "common-mistake": {
    id: "common-mistake", pillar: "educational", format: "viral", label: "Error común",
    intent: "Señala un error frecuente del nicho y cómo evitarlo.",
    guide: [
      "Nombra el error tal como se comete, sin rodeos.",
      "Por qué casi todos caen: la razón parece sensata.",
      "Qué cuesta en concreto (tiempo, dinero, retrabajo).",
      "La corrección exacta, aplicable hoy.",
    ],
    beatPurposes: ["stop", "context", "proof", "add-value", "cta"],
  },
  "myth-vs-fact": {
    id: "myth-vs-fact", pillar: "educational", format: "viral", label: "Mito vs. hecho",
    intent: "Desmiente una creencia extendida con datos.",
    guide: [
      "Enuncia el mito como lo diría la audiencia.",
      "El hecho que lo contradice.",
      "La evidencia: cifra, fuente o mecanismo verificable.",
      "Qué cambia en su decisión ahora que lo sabe.",
    ],
    beatPurposes: ["stop", "turn", "proof", "add-value", "cta"],
  },
  "step-tutorial": {
    id: "step-tutorial", pillar: "educational", format: "viral", label: "Tutorial paso a paso",
    intent: "Desglosa un proceso completo de forma clara.",
    guide: [
      "El resultado que se consigue al final.",
      "Qué hace falta antes de empezar.",
      "Paso uno, concreto y verificable.",
      "Paso dos, encadenado al anterior.",
      "Paso tres y cómo saber que salió bien.",
    ],
    beatPurposes: ["stop", "tease", "add-value", "add-value", "payoff", "cta"],
  },
  framework: {
    id: "framework", pillar: "educational", format: "viral", label: "Marco / fórmula",
    intent: "Comparte un sistema repetible con nombre propio.",
    guide: [
      "Nombra el marco y qué problema resuelve.",
      "Por qué un sistema gana a improvisar cada vez.",
      "Cada componente del marco, uno por beat.",
      "Cómo se aplica a un caso real.",
    ],
    beatPurposes: ["stop", "tease", "add-value", "add-value", "payoff", "cta"],
  },
  "quick-tips": {
    id: "quick-tips", pillar: "educational", format: "viral", label: "Trucos rápidos",
    intent: "Consejos aplicables de inmediato, sin preámbulo.",
    guide: [
      "Cuántos son y para qué sirven.",
      "Truco uno, con el atajo exacto.",
      "Truco dos.",
      "Truco tres, el que menos se conoce.",
    ],
    beatPurposes: ["stop", "add-value", "add-value", "add-value", "cta"],
  },
  "do-vs-dont": {
    id: "do-vs-dont", pillar: "educational", format: "viral", label: "Qué hacer y qué no",
    intent: "Contrasta buena práctica contra mala práctica.",
    guide: [
      "El contraste en una frase.",
      "Qué NO hacer y qué provoca.",
      "Qué SÍ hacer en su lugar.",
      "La diferencia medible entre ambas.",
    ],
    beatPurposes: ["stop", "obstacle", "turn", "proof", "cta"],
  },
  experiment: {
    id: "experiment", pillar: "educational", format: "viral", label: "Experimento / Prueba extrema",
    intent: "Pone a prueba una creencia o herramienta con un test empírico extremo.",
    guide: [
      "La hipótesis o promesa que todos dan por sentada.",
      "El experimento extremo: cómo lo pusimos a prueba.",
      "Los datos reales del resultado que contradicen la intuición.",
      "La regla práctica para producción que se desprende de la prueba.",
    ],
    beatPurposes: ["stop", "scene", "proof", "turn", "cta"],
  },
  versus: {
    id: "versus", pillar: "educational", format: "viral", label: "Duelo directo / Versus",
    intent: "Choque frontal entre dos opciones técnicas sin diplomacia vacía y con veredicto contundente.",
    guide: [
      "El choque en una frase: dos herramientas, una decisión.",
      "Dónde gana la primera opción y qué costo oculto cobra.",
      "Dónde gana la segunda opción y cuál es su talón de Aquiles.",
      "Veredicto sin tibiezas: qué elegir según tu contexto real.",
    ],
    beatPurposes: ["stop", "turn", "proof", "insight", "cta"],
  },

  // ── Storytelling ─────────────────────────────────────────────────────────
  "big-dream": {
    id: "big-dream", pillar: "storytelling", format: "story", label: "Gran meta",
    intent: "El problema que arrastrabas, lo que probaste y el aprendizaje que quedó.",
    guide: [
      "El problema y el resultado negativo que se repetía.",
      "Lo que intentaste antes y por qué no alcanzó.",
      "El estándar que te pusiste.",
      "El aprendizaje que lo destrabó.",
      "Dónde queda hoy.",
    ],
    beatPurposes: ["stop", "obstacle", "scene", "insight", "now", "cta"],
  },
  "the-challenge": {
    id: "the-challenge", pillar: "storytelling", format: "story", label: "El reto",
    intent: "Te propusiste un reto acotado y cuentas qué pasó.",
    guide: [
      "La pregunta del reto: ¿es posible X manteniendo Y?",
      "El plan de juego, en pasos nombrados.",
      "Dónde se rompió el plan.",
      "Lo que cambió a mitad de camino.",
      "El resultado real y los efectos secundarios.",
    ],
    beatPurposes: ["stop", "scene", "obstacle", "turn", "payoff", "cta"],
  },
  breakthrough: {
    id: "breakthrough", pillar: "storytelling", format: "story", label: "Avance",
    intent: "El sueño, cuándo empezaste a perseguirlo y dónde vas.",
    guide: [
      "El sueño y de dónde viene.",
      "El día que decidiste que era ahora o nunca.",
      "El primer paso y lo que costó.",
      "El punto en que empezó a funcionar.",
      "Dónde estás hoy y qué falta.",
    ],
    beatPurposes: ["stop", "scene", "obstacle", "turn", "now", "cta"],
  },
  "about-me": {
    id: "about-me", pillar: "storytelling", format: "story", label: "Sobre mí",
    intent: "Zona de confort, detonante, crisis y recuperación.",
    guide: [
      "La vida antes: no estaba mal, pero faltaba algo.",
      "El evento que rompió la rutina.",
      "La crisis que provocó.",
      "La lección que dejó.",
      "Qué empezaste a hacer distinto.",
    ],
    beatPurposes: ["stop", "scene", "obstacle", "turn", "insight", "now", "cta"],
  },
  "hero-journey": {
    id: "hero-journey", pillar: "storytelling", format: "story", label: "Viaje del héroe",
    intent: "Héroe, problema, intentos fallidos y salida.",
    guide: [
      "Quién es el héroe y cuál es el problema.",
      "Los puntos de dolor concretos de tenerlo.",
      "Las soluciones que se intentaron y fallaron.",
      "Qué reveló ese fracaso.",
      "La salida que sí funcionó.",
    ],
    beatPurposes: ["stop", "scene", "obstacle", "obstacle", "turn", "payoff", "cta"],
  },
  "man-in-hole": {
    id: "man-in-hole", pillar: "storytelling", format: "story", label: "Hombre en un hoyo",
    intent: "Punto de partida, conflicto, epifanía y cambio.",
    guide: [
      "Dónde empezaba todo.",
      "El evento que te metió en el hoyo.",
      "La epifanía: de qué te diste cuenta.",
      "El cambio que hiciste después.",
      "El resultado que trajo.",
    ],
    beatPurposes: ["stop", "scene", "obstacle", "insight", "turn", "now", "cta"],
  },
  "friction-pov": {
    id: "friction-pov", pillar: "storytelling", format: "story", label: "POV Frustración real",
    intent: "El momento visceral de perder horas contra una librería o config hasta encontrar la causa raíz.",
    guide: [
      "La escena: 4 horas trabado con un bug o config que parecía imposible.",
      "Los intentos fallidos que casi todos hacen y empeoran el problema.",
      "El hallazgo: la línea o detalle ridículo donde estaba la trampa.",
      "La regla de oro para que quien escucha no pierda un día en esto.",
    ],
    beatPurposes: ["stop", "scene", "obstacle", "turn", "insight", "cta"],
  },

  // ── Autoridad ────────────────────────────────────────────────────────────
  "versus-benchmark": {
    id: "versus-benchmark", pillar: "authority", format: "viral", label: "Esto es mejor que…",
    intent: "Compara dos opciones reales y enseña la prueba que decide.",
    guide: [
      "La comparación en una frase: qué reemplaza a qué y para qué caso.",
      "El problema real que hace que la comparación importe.",
      "La prueba: la misma tarea en ambas, con lo que se ve en pantalla.",
      "El número que decide, y de dónde salió.",
      "Cuándo NO aplica: el caso donde la otra opción sigue ganando.",
    ],
    beatPurposes: ["stop", "context", "proof", "add-value", "payoff", "cta"],
  },
  "from-scratch": {
    id: "from-scratch", pillar: "authority", format: "story", label: "Si empezara de cero",
    intent: "Demuestra criterio: cómo lo harías hoy con lo que ya sabes.",
    guide: [
      "Si tuviera que empezar X desde cero, así lo haría.",
      "Qué NO repetiría de la primera vez.",
      "El primer movimiento y por qué ese.",
      "El siguiente, con el criterio detrás.",
      "Qué evidencia respalda que este orden funciona.",
      "En cuánto tiempo se ve el resultado.",
    ],
    beatPurposes: ["stop", "context", "add-value", "add-value", "proof", "payoff", "cta"],
  },
  "personal-transformation": {
    id: "personal-transformation", pillar: "authority", format: "story", label: "Mi antes y después",
    intent: "Tu propia transformación, con el método visible.",
    guide: [
      "El antes, en concreto y con cifra si existe.",
      "Qué estaba haciendo mal.",
      "El cambio de método.",
      "El después, medido.",
      "Qué de esto es replicable por quien escucha.",
    ],
    beatPurposes: ["stop", "scene", "obstacle", "turn", "payoff", "cta"],
  },
  "client-transformation": {
    id: "client-transformation", pillar: "authority", format: "story", label: "Antes y después de un cliente",
    intent: "Un caso ajeno que prueba el método.",
    guide: [
      "Cómo llegó el cliente y con qué problema.",
      "El diagnóstico real, distinto del que traía.",
      "Qué se cambió y en qué orden.",
      "El resultado con su número.",
      "Para quién aplica el mismo camino.",
    ],
    beatPurposes: ["stop", "scene", "obstacle", "turn", "proof", "cta"],
  },
  teardown: {
    id: "teardown", pillar: "authority", format: "story", label: "Desarme forense / Autopsia",
    intent: "Desarma una arquitectura, código o fallo real para revelar la decisión oculta o error crítico.",
    guide: [
      "El resultado roto o la promesa que se cayó en producción.",
      "El síntoma visible que engañó a todos.",
      "La autopsia: el lock, la query o la línea exacta que reventó el sistema.",
      "El benchmark o prueba que lo demuestra.",
      "El patrón defensivo que debió usarse.",
    ],
    beatPurposes: ["stop", "scene", "obstacle", "proof", "insight", "cta"],
  },

  // ── Arcos previos ────────────────────────────────────────────────────────
  start: {
    id: "start", pillar: "educational", format: "viral", label: "S.T.A.R.T.",
    intent: "Gancho, promesa, valor y cierre.",
    guide: ["Detén el scroll.", "Promete el beneficio.", "Entrega el valor.", "Vuelve a enganchar.", "Cumple la promesa."],
    beatPurposes: ["stop", "tease", "add-value", "re-hook", "payoff", "cta"],
  },
  "origin-story": {
    id: "origin-story", pillar: "storytelling", format: "story", label: "Historia de origen",
    intent: "De dónde nació esto.",
    guide: ["El punto de partida.", "La escena concreta.", "El obstáculo.", "El giro.", "Dónde queda hoy."],
    beatPurposes: ["stop", "scene", "obstacle", "turn", "now", "cta"],
  },
  "failure-lesson": {
    id: "failure-lesson", pillar: "storytelling", format: "story", label: "Fallo y lección",
    intent: "Qué se rompió y qué enseñó.",
    guide: ["El fallo.", "La escena.", "El obstáculo.", "El giro.", "La lección."],
    beatPurposes: ["stop", "scene", "obstacle", "turn", "insight", "cta"],
  },
  "build-log": {
    id: "build-log", pillar: "storytelling", format: "story", label: "Bitácora de construcción",
    intent: "Cómo se fue construyendo.",
    guide: ["El arranque.", "La escena.", "Primer obstáculo.", "Segundo obstáculo.", "El giro.", "Dónde va."],
    beatPurposes: ["stop", "scene", "obstacle", "obstacle", "turn", "now", "cta"],
  },
  "case-study": {
    id: "case-study", pillar: "authority", format: "story", label: "Caso",
    intent: "Un caso con resultado medido.",
    guide: ["El caso.", "La escena.", "El obstáculo.", "El giro.", "La lección.", "El resultado."],
    beatPurposes: ["stop", "scene", "obstacle", "turn", "insight", "now", "cta"],
  },
};

export const shortVideoPillarLabels: Record<ShortVideoPillar, string> = {
  educational: "Educativo",
  storytelling: "Historia",
  authority: "Autoridad",
};

/** Arcos que solo existen para no invalidar guiones ya guardados. No se ofrecen. */
const LEGACY_ARCS = new Set<ShortVideoNarrativeArc>(["start", "origin-story", "failure-lesson", "build-log", "case-study"]);

export const shortVideoArcsByPillar = (pillar: ShortVideoPillar): ShortVideoBlueprint[] =>
  Object.values(shortVideoBlueprints).filter((item) => item.pillar === pillar && !LEGACY_ARCS.has(item.id));

const VIRAL_DURATIONS = [30, 45, 60] as const;
const STORY_DURATIONS = [90, 120, 180, 240, 300, 360, 420, 480, 600] as const;

const OBSTACLE_CLUSTERS = [
  /ide\b|ides\b|cursor|vscode|vs code|jetbrains|intellij|neovim|vim\b/i,
  /plantilla|template/i,
  /b[uú]squeda|search|google|seo\b|discover/i,
];

const isResolvedDuration = (value: unknown): value is ShortVideoResolvedDuration =>
  shortVideoResolvedDurationSchema.safeParse(value).success;

/** Un relato con más obstáculos necesita más beats de obstáculo; el resto del
 *  arco no se toca. Los arcos educativos y de autoridad no se expanden. */
export function expandStoryBlueprint(arc: ShortVideoNarrativeArc, obstacleCount = 1): ShortVideoBeatPurpose[] {
  const blueprint = shortVideoBlueprints[arc];
  const base = [...blueprint.beatPurposes];
  if (blueprint.pillar !== "storytelling") return base;
  const extra = Math.max(1, Math.min(4, Math.round(obstacleCount))) - base.filter((item) => item === "obstacle").length;
  if (extra <= 0) return base;
  const at = base.lastIndexOf("obstacle");
  if (at < 0) return base;
  base.splice(at + 1, 0, ...Array.from({ length: extra }, () => "obstacle" as const));
  return base;
}

/** Un explicativo largo necesita más tramos, no tramos más largos: un beat de
 *  noventa palabras seguidas no se sostiene en cámara. Añade valor extra antes
 *  del giro, sin tocar el gancho ni el cierre. */
export function explainerBeatPurposes(duration: number): ShortVideoBeatPurpose[] {
  const base = [...shortVideoBlueprints.explainer.beatPurposes];
  const extra = duration >= 540 ? 6 : duration >= 420 ? 4 : duration >= 300 ? 2 : 0;
  if (extra <= 0) return base;
  const at = base.indexOf("insight");
  base.splice(at < 0 ? base.length - 1 : at, 0, ...Array.from({ length: extra }, () => "add-value" as const));
  return base;
}

function isFirstPerson(source: string) {
  return /\b(yo|me cans|me hart|me pas[oó]|me encontr|mi (primer|propia|propio|origen)|empec[eé]|constru[ií]|arm[eé]|fall[eé]|aprend[ií]|decid[ií]|tuve que|estuvimos|nosotros|nuestras?)\b/i.test(source)
    || /\b(i (built|started|failed|learned|was tired)|my (first|own|origin))\b/i.test(source);
}

function hasOrigin(source: string) {
  return /\bel origen\b|\borigen de\b|origin story|c[oó]mo naci[oó]|c[oó]mo empez[oóé]|c[oó]mo empec[eé]|naci[oó] de|historia de origen|from scratch|how i (built|started)/i.test(source);
}

function hasViralShape(source: string) {
  const compact = source.trim();
  if (/(alternativa|reemplaza|en \d+\s*s(?:egundos)?|tips?|trucos?|\d+\s*pasos|lista de|c[oó]mo (hacer|usar|configurar))/i.test(compact) && compact.length < 400) return true;
  return compact.length < 160 && !isFirstPerson(compact) && !hasOrigin(compact);
}

function isLongNarrative(source: string) {
  const sentences = source.split(/[.!?¡¿\n]+/).filter((part) => part.trim().length > 20);
  return source.trim().length >= 500 || sentences.length >= 6;
}

/** El material pide entender un concepto, no ejecutar una tarea. Distingue un
 *  explicativo a fondo de un tutorial: "cómo funciona X por dentro" no es
 *  "cómo configurar X". */
function looksLikeConceptExplain(source: string) {
  return /\b(qu[eé] es|qu[eé] significa|c[oó]mo funciona( por dentro)?|por qu[eé] (existe|funciona|pasa)|explicar(lo|me)?|a fondo|el concepto de|los conceptos)\b/i.test(source);
}

export function countStoryObstacles(source: string) {
  const clusterHits = OBSTACLE_CLUSTERS.filter((pattern) => pattern.test(source)).length;
  const phrases = source.match(/problemas?|obst[aá]culos?|no funcionaba|se romp[ií]|fall[oó]|frustraci[oó]n|me cans[eé]|pelear|bloqueo|tampoco|el segundo|el tercero|otra vez/gi) ?? [];
  return Math.max(clusterHits, Math.min(4, phrases.length));
}

/** Autoridad: el texto demuestra criterio propio o un resultado ajeno medido. */
function pickAuthorityArc(source: string): ShortVideoNarrativeArc | undefined {
  if (/\b(teardown|autopsia|desarme|an[aá]lisis forense|se rompi[oó] en producci[oó]n|qu[eé] fall[oó] en|bomba de tiempo)\b/i.test(source)) return "teardown";
  if (/\b(si (tuviera|tuviese) que (empezar|arrancar)|desde cero|empezar de nuevo|from scratch|lo har[ií]a as[ií])\b/i.test(source)) return "from-scratch";
  if (/\b(mi cliente|un cliente|le llev[eé]|ayud[eé] a|caso de (cliente|estudio))\b/i.test(source)) return "client-transformation";
  if (/\b(antes y despu[eé]s|pas[eé] de .+ a |mi transformaci[oó]n|c[oó]mo pas[eé])\b/i.test(source)) return "personal-transformation";
  return undefined;
}

/** Educativo: el texto enseña algo aplicable sin apoyarse en tu experiencia. */
function pickEducationalArc(source: string): ShortVideoNarrativeArc {
  if (/\b(experimento|prueba extrema|benchmark|test extremo|pusimos a prueba|qu[eé] pasa si|bajo estr[eé]s)\b/i.test(source)) return "experiment";
  if (/\b(versus|duelo| vs | frente a |contra|comparativa a fondo)\b/i.test(source)) return "versus";
  if (/\b(mito|creencia|en realidad no|falso que|desmiente)\b/i.test(source)) return "myth-vs-fact";
  if (/\b(qu[eé] hacer|qu[eé] no hacer|buenas? pr[aá]cticas?|malas? pr[aá]cticas?|do'?s? and don'?ts?|s[ií] vs no)\b/i.test(source)) return "do-vs-dont";
  if (/\b(error(es)? (com[uú]n|frecuente|t[ií]pico)|se equivocan|fallo com[uú]n|no cometas)\b/i.test(source)) return "common-mistake";
  if (/\b(marco|framework|f[oó]rmula|acr[oó]nimo|m[eé]todo|sistema) (de|para|que)\b/i.test(source)) return "framework";
  if (/\b(tips?|trucos?|atajos?|consejos? r[aá]pidos?)\b/i.test(source)) return "quick-tips";
  if (/\b(paso a paso|c[oó]mo (hacer|crear|usar|configurar|montar)|\d+\s*pasos|tutorial)\b/i.test(source)) return "step-tutorial";
  return "step-tutorial";
}

/** Storytelling: hay una experiencia en primera persona que sostiene la lección. */
function pickStoryArc(source: string, obstacleCount: number): ShortVideoNarrativeArc {
  if (/\b(frustraci[oó]n|perd[ií] \d+ horas|me volv[ií] loco|bug absurdo|no compilaba|peleando con|atascado con)\b/i.test(source)) return "friction-pov";
  if (/\b(reto|desaf[ií]o|durante \d+ (d[ií]as|semanas|meses)|intent[eé] durante)\b/i.test(source)) return "the-challenge";
  if (/\b(me di cuenta|epifan[ií]a|todo cambi[oó] cuando|hasta que un d[ií]a)\b/i.test(source)) return "man-in-hole";
  if (/\b(sue[nñ]o|siempre quise|desde que ten[ií]a|meta grande)\b/i.test(source)) return /\b(hasta ahora|voy|actualmente)\b/i.test(source) ? "breakthrough" : "big-dream";
  if (/\b(qui[eé]n soy|sobre m[ií]|mi historia|zona de confort)\b/i.test(source)) return "about-me";
  if (obstacleCount >= 2) return "hero-journey";
  return hasOrigin(source) ? "big-dream" : "about-me";
}

/** El pilar decide la forma antes que el arco: educativo enseña, storytelling
 *  narra, autoridad demuestra. */
function pickPillar(source: string): ShortVideoPillar {
  if (pickAuthorityArc(source)) return "authority";
  if (isFirstPerson(source) || hasOrigin(source)) return "storytelling";
  return "educational";
}

function viralDurationFor(source: string): Extract<ShortVideoResolvedDuration, 30 | 45 | 60> {
  const lower = source.toLowerCase();
  if (/\b60\s*s\b|un minuto/.test(lower) || source.trim().length > 280) return 60;
  if (/\b30\s*s\b/.test(lower) && !/\b10\s*s\b/.test(lower)) return 30;
  return 45;
}

function storyDurationFor(source: string, obstacleCount: number): Extract<ShortVideoResolvedDuration, 90 | 120 | 180 | 240> {
  if (obstacleCount >= 4 || source.trim().length >= 2_000) return 240;
  if (obstacleCount >= 2) return 180;
  return source.trim().length >= 700 ? 120 : 90;
}

function nearestDuration(value: number, allowed: readonly ShortVideoResolvedDuration[]): ShortVideoResolvedDuration {
  return allowed.reduce((best, item) => Math.abs(item - value) < Math.abs(best - value) ? item : best);
}

function classifyFormat(source: string): ShortVideoResolvedFormat {
  const story = isFirstPerson(source) || hasOrigin(source) || countStoryObstacles(source) >= 2 || isLongNarrative(source);
  const viral = hasViralShape(source);
  if (story && viral) {
    if (hasOrigin(source) || countStoryObstacles(source) >= 2 || (isFirstPerson(source) && isLongNarrative(source))) return "story";
    return "viral";
  }
  if (story) return "story";
  return "viral";
}

export function classifyShortVideo(input: Pick<ShortVideoScriptInput, "source"> & {
  format?: ShortVideoFormat;
  duration?: ShortVideoDuration;
  pillar?: ShortVideoPillar;
  narrativeArc?: ShortVideoNarrativeArc;
}): ShortVideoClassification {
  const requestedFormat = input.format ?? "auto";
  const requestedDuration = input.duration ?? "auto";
  const obstacleCount = countStoryObstacles(input.source);
  // Un arco elegido a mano manda sobre la heurística de formato: si el editor
  // pidió "Historia", un texto corto no debe degradarlo a viral.
  const chosenArc = input.narrativeArc ? shortVideoBlueprints[input.narrativeArc] : undefined;
  const pillar: ShortVideoPillar = chosenArc?.pillar ?? input.pillar ?? pickPillar(input.source);
  // El explicativo pide tiempo: un concepto difícil no cabe en un viral de 45 s.
  // Se activa cuando el editor lo elige o cuando el material pide entender un
  // concepto y nadie fijó formato ni duración; nunca pisa una elección manual.
  const autoShape = requestedFormat === "auto" && requestedDuration === "auto";
  const explainer = chosenArc?.id === "explainer"
    || (!chosenArc && pillar === "educational" && autoShape && looksLikeConceptExplain(input.source));
  let format: ShortVideoResolvedFormat = chosenArc
    ? (requestedFormat === "auto" ? chosenArc.format : requestedFormat)
    : explainer ? "story"
      : requestedFormat === "auto" ? classifyFormat(input.source) : requestedFormat;
  if (!chosenArc && !explainer && requestedFormat === "auto" && isResolvedDuration(requestedDuration)) {
    if ((STORY_DURATIONS as readonly number[]).includes(requestedDuration)) format = "story";
    else if (format !== "story") format = "viral";
  }

  let duration: ShortVideoResolvedDuration;
  if (isResolvedDuration(requestedDuration)) {
    duration = format === "story"
      ? (requestedDuration >= 90 ? nearestDuration(requestedDuration, STORY_DURATIONS) : storyDurationFor(input.source, obstacleCount))
      : nearestDuration(requestedDuration, VIRAL_DURATIONS);
  } else if (explainer) {
    duration = 360;
  } else {
    duration = format === "story" ? storyDurationFor(input.source, obstacleCount) : viralDurationFor(input.source);
  }

  if (!chosenArc && !explainer && format === "viral" && duration >= 90) {
    format = "story";
    duration = nearestDuration(duration, STORY_DURATIONS);
  }
  if (format === "story" && duration < 90) duration = storyDurationFor(input.source, obstacleCount);

  const narrativeArc = chosenArc?.id ?? (explainer ? "explainer" : (
    pillar === "authority" ? (pickAuthorityArc(input.source) ?? "from-scratch")
      : pillar === "storytelling" ? pickStoryArc(input.source, obstacleCount)
        : pickEducationalArc(input.source)
  ));
  return { format, duration, pillar, narrativeArc, obstacleCount };
}

export function resolveShortVideoRequest(input: Pick<ShortVideoScriptInput, "source"> & {
  format?: ShortVideoFormat;
  duration?: ShortVideoDuration;
  pillar?: ShortVideoPillar;
  narrativeArc?: ShortVideoNarrativeArc;
}) {
  const classified = classifyShortVideo(input);
  const blueprint = shortVideoBlueprints[classified.narrativeArc];
  const beatPurposes = classified.narrativeArc === "explainer"
    ? explainerBeatPurposes(classified.duration)
    : expandStoryBlueprint(classified.narrativeArc, Math.max(1, classified.obstacleCount));
  const resolved: ShortVideoResolvedBlueprint = {
    pillar: classified.pillar,
    narrativeArc: classified.narrativeArc,
    format: classified.format,
    duration: classified.duration,
    intent: blueprint.intent,
    guide: [...blueprint.guide],
    beatPurposes,
    speechBudget: shortVideoSpeechBudget(classified.duration, beatPurposes.length),
    beatSeconds: shortVideoBeatSeconds(classified.duration, beatPurposes),
  };
  return { ...classified, blueprint, beatPurposes, resolved };
}

const PURPOSE_ALIASES: Record<string, ShortVideoBeatPurpose> = {
  stop: "stop",
  gancho: "stop",
  hook: "hook",
  tease: "tease",
  promesa: "tease",
  "add-value": "add-value",
  addvalue: "add-value",
  valor: "add-value",
  value: "add-value",
  "re-hook": "re-hook",
  rehook: "re-hook",
  "re-gancho": "re-hook",
  regancho: "re-hook",
  payoff: "payoff",
  entrega: "payoff",
  cta: "cta",
  accion: "cta",
  action: "cta",
  context: "context",
  contexto: "context",
  proof: "proof",
  prueba: "proof",
  turn: "turn",
  giro: "turn",
  scene: "scene",
  escena: "scene",
  obstacle: "obstacle",
  obstaculo: "obstacle",
  insight: "insight",
  leccion: "insight",
  now: "now",
  ahora: "now",
};

const VOICEOVER_KEYS = ["voiceover", "voiceOver", "voice_over", "locucion", "voz", "line", "narration", "spoken", "texto"];
const ONSCREEN_KEYS = ["onScreen", "on_screen", "onscreen", "enPantalla", "en_pantalla", "overlay", "pantalla", "super"];
const VISUAL_KEYS = ["visual", "plano", "shot", "camera", "broll"];
const EDIT_KEYS = ["edit", "edicion", "corte", "cut", "transition"];

function foldKey(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function flattenUnknown(value: unknown, depth = 0): string {
  if (value == null || depth > 3) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value).trim();
  if (Array.isArray(value)) return value.map((item) => flattenUnknown(item, depth + 1)).filter(Boolean).join(" ");
  const record = asRecord(value);
  if (!record) return "";
  for (const key of ["text", "voiceover", "locucion", "line", "value", "content"]) {
    const part = flattenUnknown(record[key], depth + 1);
    if (part) return part;
  }
  return "";
}

function pickText(record: Record<string, unknown> | null, keys: string[], max: number) {
  if (!record) return "";
  for (const key of keys) {
    const text = flattenUnknown(record[key]);
    if (text) return text.slice(0, max);
  }
  return "";
}

function asList(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  const record = asRecord(value);
  if (!record) return [];
  const keys = Object.keys(record).filter((key) => /^\d+$/.test(key)).sort((a, b) => Number(a) - Number(b));
  return keys.map((key) => record[key]);
}

function beatList(record: Record<string, unknown> | null): unknown[] {
  if (!record) return [];
  for (const key of ["beats", "scenes", "takes"]) {
    const list = asList(record[key]);
    if (list.length) return list;
  }
  return [];
}

function unwrapScript(raw: unknown): Record<string, unknown> | null {
  const record = asRecord(raw);
  if (!record) return null;
  if (beatList(record).length) return record;
  const nested = asRecord(record["script"]);
  return nested && beatList(nested).length ? nested : record;
}

function purposeOf(item: Record<string, unknown> | null, index: number, count: number): ShortVideoBeatPurpose {
  const raw = foldKey(pickText(item, ["purpose", "proposito", "beat", "role", "type"], 40)).replace(/[\s_]+/g, "-");
  if (raw && PURPOSE_ALIASES[raw]) return PURPOSE_ALIASES[raw];
  const parsed = shortVideoBeatPurposeSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  if (index === 0) return "stop";
  if (index === count - 1) return "cta";
  return "add-value";
}

function secondsOf(item: Record<string, unknown> | null, fallback: number, keys: string[]) {
  if (!item) return Math.max(0, fallback);
  for (const key of keys) {
    const value = item[key];
    if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.round(value));
    if (typeof value !== "string") continue;
    const text = value.trim();
    if (text.includes(":")) {
      const [minutes, seconds] = text.split(":");
      const parsed = Number(minutes) * 60 + Number(seconds);
      if (Number.isFinite(parsed)) return Math.max(0, Math.round(parsed));
    }
    const numeric = Number(text);
    if (Number.isFinite(numeric)) return Math.max(0, Math.round(numeric));
  }
  return Math.max(0, fallback);
}

function stringList(record: Record<string, unknown> | null, keys: string[], max: number) {
  if (!record) return [] as string[];
  for (const key of keys) {
    const list = asList(record[key]).map((item) => flattenUnknown(item)).filter(Boolean);
    if (list.length) return list.slice(0, max);
  }
  return [] as string[];
}

/** DeepSeek a veces entrega locucion/enPantalla o un shot list sin voiceover. */
export function coerceShortVideoScript(raw: unknown): ShortVideoScript | null {
  const root = unwrapScript(raw);
  const items = beatList(root);
  if (!root || !items.length) return null;
  const hook = pickText(root, ["hook", "gancho", "hookText"], 240);
  const spokenLines = stringList(root, ["lines", "voiceovers", "locuciones"], 16);
  const beats: ShortVideoBeat[] = [];
  let cursor = 0;
  for (let index = 0; index < Math.min(40, items.length); index++) {
    const item = asRecord(items[index]) ?? {};
    const start = secondsOf(item, cursor, ["start", "from", "inicio", "t0"]);
    let end = secondsOf(item, Math.max(start + 1, cursor + 4), ["end", "to", "fin", "t1"]);
    if (end <= start) end = start + 4;
    let voiceover = pickText(item, VOICEOVER_KEYS, 900);
    const spoken = spokenLines[index];
    if (!voiceover && spoken) voiceover = spoken.slice(0, 900);
    const onScreen = pickText(item, ONSCREEN_KEYS, 120);
    if (!voiceover && index === 0) voiceover = hook;
    if (!voiceover) voiceover = onScreen;
    beats.push({
      start,
      end,
      purpose: purposeOf(item, index, items.length),
      voiceover,
      onScreen,
      visual: pickText(item, VISUAL_KEYS, 240) || "Talking head, plano medio",
      edit: pickText(item, EDIT_KEYS, 180) || "Corte seco",
      ...(pickText(item, ["motionGraphic", "motion_graphic", "graphic", "animacion", "motion"], 240)
        ? { motionGraphic: pickText(item, ["motionGraphic", "motion_graphic", "graphic", "animacion", "motion"], 240) }
        : {}),
    });
    cursor = end;
  }
  const firstLine = beats[0]?.voiceover || hook;
  const spineSource = asRecord(root["spine"]) ?? {};
  const formatValue = foldKey(String(root["format"] ?? ""));
  const durationValue = root["duration"];
  const narrativeArc = root["narrativeArc"];
  // El gate de voz viaja dentro del script: si se perdiera aquí, el estudio
  // mostraría el guion reparado sin decir qué se le reparó.
  const voiceAudit = shortVideoVoiceAuditSchema.safeParse(root["voiceAudit"]);
  return {
    ...(voiceAudit.success ? { voiceAudit: voiceAudit.data } : {}),
    version: 1,
    title: pickText(root, ["title", "titulo"], 160) || "Guion corto",
    topic: pickText(root, ["topic", "tema"], 500) || firstLine,
    angle: pickText(root, ["angle", "angulo"], 300) || firstLine,
    hook: hook || firstLine,
    hookFamily: pickText(root, ["hookFamily", "hook_family"], 40) || "contrarian",
    format: formatValue === "story" ? "story" : "viral",
    duration: typeof durationValue === "number" && Number.isFinite(durationValue) ? Math.max(15, Math.min(600, Math.round(durationValue))) : 45,
    narrativeArc: shortVideoNarrativeArcSchema.safeParse(narrativeArc).success
      ? narrativeArc as ShortVideoNarrativeArc
      : formatValue === "story" ? "origin-story" : "start",
    spine: {
      impulso: pickText(spineSource, ["impulso", "impulse"], 400),
      escena: pickText(spineSource, ["escena", "scene"], 400),
      obstaculos: stringList(spineSource, ["obstaculos", "obstacles"], 8),
      giro: pickText(spineSource, ["giro", "turn"], 400),
      ahora: pickText(spineSource, ["ahora", "now"], 400),
      leccion: pickText(spineSource, ["leccion", "lesson"], 400),
    },
    beats,
    caption: pickText(root, ["caption", "descripcion", "description"], 1_200) || firstLine,
    cta: pickText(root, ["cta"], 240) || firstLine,
    ctaFamily: pickText(root, ["ctaFamily", "cta_family"], 40) || "action",
    alternateHooks: stringList(root, ["alternateHooks", "ganchos"], 6),
    retentionLines: stringList(root, ["retentionLines"], 6),
    hashtags: stringList(root, ["hashtags"], 8),
    whyItWorks: stringList(root, ["whyItWorks"], 6),
  };
}

export function scriptHasVoiceover(script: Pick<ShortVideoScript, "beats"> | null | undefined) {
  return !!script?.beats.some((beat) => beat.voiceover.trim());
}
