import type { KnowledgeBrief } from "./knowledge-brief.js";

export type EditorialSpecificitySeverity = "high" | "medium" | "low";

export type EditorialSpecificityFinding = {
  id: string;
  severity: EditorialSpecificitySeverity;
  message: string;
  sample?: string;
};

export type EditorialSpecificityAudit = {
  score: number;
  findings: EditorialSpecificityFinding[];
  matchedAnchors: string[];
};

export type EditorialQualityIssue = EditorialSpecificityFinding & {
  slideId?: string;
  term?: string;
};

export type EditorialQualityAudit = {
  score: number;
  passes: boolean;
  issues: EditorialQualityIssue[];
  metrics: {
    mustCover: number;
    coveredMustCover: number;
    unexplainedJargon: number;
    redundantPairs: number;
    /** Cortes entre láminas consecutivas que no comparten ninguna idea.
     *  Opcional: las auditorías guardadas antes de medir secuencia no lo traen. */
    sequenceJumps?: number;
    /** Láminas apoyadas en una frase comodín. Opcional por la misma razón. */
    hollowSlides?: number;
    /** Láminas sin cifra, entidad ni ejemplo propio. */
    anchorlessSlides?: number;
    /** Láminas intermedias que se quedan en el enunciado, sin segunda capa. */
    shallowSlides?: number;
    /** Láminas cuyo cuerpo solo reformula el titular. */
    echoBodies?: number;
    /** Cifras con fuente que la investigación dejó disponibles. */
    sourcedFigures?: number;
    /** Cifras de la pieza que no salen del brief ni de las fuentes. */
    unsourcedFigures?: number;
  };
};

/** Una cifra con unidad es una afirmación medible: o está en la evidencia o se
 *  inventó. El nivel de lectura regula el vocabulario, no si hay datos. */
// Sin segundos/minutos/horas/veces: "cada 5 minutos" es una analogía, no una
// medición, y marcarla convertía el gate en ruido.
const MEASURED_FIGURE =
  /(?:\$|us\$|€)\s?(\d[\d.,]*)|(\d[\d.,]*)\s?(?:%|x\b|ms\b|[kmg]b\b|tokens?\b|puntos?\b|usd\b|d[oó]lares\b)/gi;

/** "La mitad del tiempo" es una medición sin cifra: ningún regex de números la ve. */
const VAGUE_MAGNITUDE =
  /\b(?:la mitad|el doble|el triple|un tercio|un cuarto|(?:dos|tres|cuatro|cinco|diez) veces (?:m[aá]s|menos)|un orden de magnitud)\b/i;

/** 1,2 y 1.2 son la misma cifra; 1.200 y 1200 también. */
function normalizeFigure(raw: string): string {
  const value = raw.replace(/,/g, ".").replace(/\.+$/, "");
  return /^\d{1,3}(\.\d{3})+$/.test(value) ? value.replace(/\./g, "") : value;
}

function figuresIn(text: string): Set<string> {
  return new Set((text.match(/\d[\d.,]*/g) ?? []).map(normalizeFigure));
}

function sourcedFigures(brief?: KnowledgeBrief): string[] {
  return (brief?.claims ?? [])
    .filter((claim) => claim.kind === "number" && !!claim.sourceUrl)
    .map((claim) => `${claim.value ?? ""} ${claim.text}`);
}

function evidenceIssues(text: string, brief: KnowledgeBrief | undefined, evidence: string): EditorialQualityIssue[] {
  const issues: EditorialQualityIssue[] = [];
  const corpus = `${brief ? JSON.stringify(brief) : ""}\n${evidence}`;
  const known = figuresIn(corpus);
  const sourced = sourcedFigures(brief);
  const inPiece = figuresIn(text);
  if (sourced.length && !sourced.some((figure) => [...figuresIn(figure)].some((value) => inPiece.has(value)))) {
    issues.push({
      id: "evidence-unused",
      severity: "high",
      message: "La investigación trajo cifras con fuente y la pieza no cita ninguna.",
    });
  }
  const invented = new Set<string>();
  for (const match of text.matchAll(MEASURED_FIGURE)) {
    const raw = match[1] ?? match[2];
    if (raw && !known.has(normalizeFigure(raw))) invented.add(match[0].trim());
  }
  [...invented].slice(0, 4).forEach((figure) => issues.push({
    id: `unsourced-figure-${figure.replace(/\W+/g, "-")}`,
    severity: "high",
    message: `La cifra “${figure}” no sale del brief ni de las fuentes.`,
    sample: figure,
  }));
  if (VAGUE_MAGNITUDE.test(text) && !VAGUE_MAGNITUDE.test(corpus)) {
    issues.push({
      id: "magnitude-without-evidence",
      severity: sourced.length ? "medium" : "high",
      message: "La pieza afirma una magnitud (“la mitad”, “el doble”) que ninguna fuente midió.",
    });
  }
  return issues;
}

const GENERIC_PHRASES = [
  "en un mundo cada vez", "todo lo que necesitas saber", "descubre como",
  "cambia las reglas del juego", "marca un antes y un despues", "el futuro de",
  "lleva al siguiente nivel", "llevar al siguiente nivel", "transforma la forma",
  "una solucion innovadora", "una herramienta poderosa", "revoluciona",
  "no es solo", "mas que una herramienta",
];

/** Los cierres de la tabla fija de `narrative-blueprints.ts` y el respaldo del
 *  servidor. Viven aquí porque son la fuente única: el catálogo del cliente los
 *  importa de este módulo y el gate los reconoce como lo que son —una plantilla,
 *  no un cierre escrito para esta pieza. */
export const CANNED_CLOSINGS = [
  "Ponlo a prueba en tu próximo proyecto.",
  "Guárdalo como checklist.",
  "¿Qué cambiarías tú?",
  "Da el primer paso hoy.",
  "Haz el paso 1 hoy.",
  "¿Habrías decidido igual?",
  "¿Estás de acuerdo?",
  "Elige según tu contexto.",
  "Actualiza y prueba hoy.",
  "Guárdalo para consultarlo después.",
] as const;

export function isCannedClosing(cta: string | undefined): boolean {
  if (!cta?.trim()) return false;
  const normalized = fold(cta);
  return CANNED_CLOSINGS.some((phrase) => fold(phrase) === normalized);
}

const STOPWORDS = new Set([
  "para", "como", "desde", "hasta", "entre", "sobre", "esta", "este", "esto", "estos", "estas",
  "porque", "donde", "cuando", "quien", "cada", "todo", "toda", "tener", "hacer", "puede", "deberia",
  "antes", "despues", "solo", "sino", "pero", "algo", "forma", "manera", "mejor", "menos", "mucho",
  "the", "with", "from", "that", "this", "your", "into", "more",
]);

const PENALTY: Record<EditorialSpecificitySeverity, number> = { high: 20, medium: 10, low: 5 };

/** Sin "ci" ni "cd" sueltos: al ser "/" una frontera de palabra, una sola
 *  aparición de "CI/CD" disparaba tres hallazgos distintos. */
const TECHNICAL_TERMS = [
  "api", "cli", "sdk", "ci/cd", "yaml", "json", "sha", "vm", "docker",
  "runner", "workflow", "pipeline", "self-hosted", "webhook", "runtime", "backend", "frontend",
  "rls", "token", "deploy", "build", "pull request", "pr",
];

/** Términos que aparecen sin explicación, sin contar dos veces el mismo texto
 *  ("pr" dentro de "pull request"). */
export function unexplainedTerms(text: string): string[] {
  const present = TECHNICAL_TERMS.filter((term) =>
    new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text));
  return present
    .filter((term) => !present.some((other) => other !== term && other.includes(term)))
    .filter((term) => !termIsExplained(term, text));
}

const fold = (value: string) => value
  .normalize("NFD")
  .replace(/\p{M}/gu, "")
  .toLowerCase()
  .replace(/[^a-z0-9+#.]+/g, " ")
  .replace(/\s+/g, " ")
  .trim();

const clip = (value: string, max = 100) => value.length > max ? `${value.slice(0, max - 1)}…` : value;

function meaningfulTokens(values: Array<string | undefined>): string[] {
  const tokens = values
    .flatMap((value) => fold(value ?? "").split(" "))
    .map((token) => token.replace(/^\.+|\.+$/g, ""))
    .filter((token) => token.length >= 5 && !STOPWORDS.has(token) && !/^\d+$/.test(token));
  return [...new Set(tokens)].slice(0, 80);
}

function overlapRatio(a: string, b: string) {
  const left = new Set(meaningfulTokens([a]));
  const right = new Set(meaningfulTokens([b]));
  if (!left.size || !right.size) return 0;
  const shared = [...left].filter((token) => right.has(token)).length;
  return shared / Math.min(left.size, right.size);
}

/** Sufijos del español ordenados de más largo a más corto. No es un stemmer
 *  completo: solo evita que "pagos" deje de reconocerse en "un pago" o
 *  "notificaciones" en "Slack te notifica", que era lo que hacía fallar la
 *  cobertura contra cualquier paráfrasis. */
const SUFFIXES = [
  "amientos", "imientos", "amiento", "imiento", "aciones", "iciones", "adores", "adoras",
  "ancias", "encias", "idades", "mente", "ciones", "cion", "ador", "adora", "anza", "ancia",
  "encia", "idad", "ivas", "ivos", "iva", "ivo", "ando", "iendo", "endo", "ados", "idos",
  "adas", "idas", "ado", "ada", "ido", "ida", "ar", "er", "ir", "as", "os", "es", "a", "o", "e", "s",
];

const MIN_STEM = 4;

export function stemToken(token: string): string {
  const folded = fold(token);
  for (const suffix of SUFFIXES) {
    if (folded.length - suffix.length >= MIN_STEM && folded.endsWith(suffix)) {
      return folded.slice(0, folded.length - suffix.length);
    }
  }
  return folded;
}

/** Vocabulario con el que se REDACTA un objetivo, no con el que se escribe la
 *  pieza. `coreIntent` se pide como "que una persona principiante entienda X":
 *  ningún carrusel va a contener esa frase, así que compararla entera
 *  garantizaba el falso positivo `core-intent-lost`. Lo que queda tras quitar
 *  el marco es el sujeto real, y eso sí tiene que aparecer. */
const INSTRUCTIONAL = new Set([
  "persona", "personas", "gente", "lector", "lectora", "lectores", "audiencia", "publico",
  "usuario", "usuaria", "usuarios", "principiante", "principiantes", "novato", "novatos",
  "entienda", "entiendan", "entender", "entendimiento", "comprenda", "comprendan", "comprender",
  "aprenda", "aprendan", "aprender", "sepa", "sepan", "saber", "pueda", "puedan", "poder",
  "decida", "decidan", "decidir", "logre", "logren", "lograr", "conozca", "conozcan", "conocer",
  "ayudar", "ayude", "explicar", "explique", "explicacion", "mostrar", "muestre", "ensenar",
  "ensene", "definir", "defina", "definicion", "usando", "mediante", "traves", "forma", "manera",
  "sencilla", "sencillo", "simple", "claro", "clara", "claridad", "basico", "basica",
  "objetivo", "meta", "pieza", "articulo", "carrusel", "publicacion", "post",
  // "cómo funciona y para qué sirve, con un ejemplo cotidiano" es el marco con
  // el que se pide la pieza, no el tema de la pieza.
  "funciona", "funcionan", "funcionar", "sirve", "sirven", "servir",
  "ejemplo", "ejemplos", "cotidiano", "cotidiana", "cotidianos",
  // "cómo se diferencia de X y en qué casos se usa" también es marco.
  "diferencia", "diferencias", "diferenciar", "caso", "casos", "tipo", "tipos", "uso", "usos",
]);

const INSTRUCTIONAL_STEMS = new Set([...INSTRUCTIONAL].map((word) => stemToken(word)));

/** Anclas concretas de una idea: sus términos propios, sin vocabulario de
 *  instrucción y reducidos a raíz para que la paráfrasis cuente. */
function coverageAnchors(idea: string): string[] {
  const tokens = fold(idea)
    .split(" ")
    .map((token) => token.replace(/^\.+|\.+$/g, ""))
    .filter((token) => token.length >= 4 && !STOPWORDS.has(token) && !/^\d+$/.test(token));
  const kept = tokens
    .filter((token) => !INSTRUCTIONAL.has(token))
    .map(stemToken)
    .filter((stem) => stem.length >= MIN_STEM && !INSTRUCTIONAL_STEMS.has(stem));
  // Si una idea es puro marco, no la damos por imposible: se compara con lo
  // que haya en vez de caer al match literal de la frase entera.
  const anchors = kept.length ? kept : tokens.map(stemToken).filter((stem) => stem.length >= MIN_STEM);
  return [...new Set(anchors)];
}

function textStems(text: string): Set<string> {
  return new Set(fold(text).split(" ").filter(Boolean).map(stemToken));
}

/** Una idea está cubierta cuando la pieza nombra sus anclas concretas. El
 *  umbral se topa en tres: antes pedía el 45% de TODOS los términos, así que
 *  cuanto más detallado era un `mustCover`, más imposible era satisfacerlo. */
function ideaIsCovered(idea: string, text: string) {
  const anchors = coverageAnchors(idea);
  if (!anchors.length) return fold(text).includes(fold(idea));
  const stems = textStems(text);
  const matches = anchors.filter((anchor) => stems.has(anchor)).length;
  // Tope de dos anclas: un coreIntent largo describe la pieza entera, y pedirle
  // tres términos textuales volvía a reprobar carruseles que sí lo cumplen.
  return matches >= Math.max(1, Math.min(2, Math.ceil(anchors.length * 0.34)));
}

/** Un término está explicado si el texto lo define cerca. Deliberadamente NO
 *  cuenta como explicación tener un artículo ("un", "una") al lado: con esa
 *  regla el gate de Java daba por explicado cualquier tecnicismo. */
function termIsExplained(term: string, text: string) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`${escaped}[^.]{0,70}?\\b(es|son|significa|significan|sirve para|sirven para|es decir|consiste en)\\b`, "i").test(text)
    || new RegExp(`\\b(es|son|significa|llamado|llamada|conocido como|conocida como)\\b[^.]{0,45}?${escaped}`, "i").test(text);
}

function editorialFields(brief?: KnowledgeBrief) {
  if (!brief) return [];
  return [brief.editorialAngle, brief.whyNow, brief.audienceBelief, brief.desiredShift];
}

/** Auditoría deliberadamente determinista: ayuda a localizar copy intercambiable
 *  sin intentar reemplazar el criterio humano con otra evaluación de IA. */
export function auditEditorialSpecificity(text: string, brief?: KnowledgeBrief): EditorialSpecificityAudit {
  const clean = text.trim();
  if (!clean) {
    return {
      score: 0,
      matchedAnchors: [],
      findings: [{ id: "empty", severity: "high", message: "Todavía no hay texto para auditar." }],
    };
  }

  const normalized = fold(clean);
  const findings: EditorialSpecificityFinding[] = [];
  const genericHits = GENERIC_PHRASES.filter((phrase) => normalized.includes(phrase));
  if (genericHits.length) {
    findings.push({
      id: "generic-language",
      severity: genericHits.length > 1 ? "high" : "medium",
      message: "Hay lenguaje comodín que podría pertenecer a cualquier publicación.",
      sample: genericHits.slice(0, 3).join(" · "),
    });
  }

  const hasDirection = editorialFields(brief).some((value) => value?.trim());
  if (brief && !hasDirection) {
    findings.push({
      id: "missing-editorial-direction",
      severity: "high",
      message: "El brief trae hechos, pero no un ángulo editorial ni un cambio deseado. El modelo tenderá a resumir.",
    });
  }

  const entityNames = brief?.entities.map((entity) => entity.name).filter((name) => name.length >= 2) ?? [];
  const matchedEntities = entityNames.filter((name) => normalized.includes(fold(name)));
  if (entityNames.length && !matchedEntities.length) {
    findings.push({
      id: "missing-entity",
      severity: "high",
      message: "No aparece ninguna entidad concreta del brief; el copy perdió contacto con el tema.",
      sample: entityNames.slice(0, 4).join(" · "),
    });
  }

  const anchors = meaningfulTokens([
    ...editorialFields(brief),
    ...(brief?.claims.map((claim) => claim.text) ?? []),
    ...(brief?.tensions.flatMap((tension) => [tension.commonBelief, tension.actual]) ?? []),
    brief?.verdict?.choice,
    brief?.verdict?.because,
  ]);
  const matchedAnchors = anchors.filter((anchor) => normalized.includes(anchor)).slice(0, 12);
  const requiredMatches = Math.min(2, anchors.length);
  if (requiredMatches && matchedAnchors.length < requiredMatches) {
    findings.push({
      id: "weak-brief-overlap",
      severity: "high",
      message: "El texto casi no conserva mecanismos, tensiones o decisiones del brief.",
      sample: anchors.slice(0, 6).join(" · "),
    });
  }

  const hasConcreteMarker = /\d|`[^`]+`|#[a-z0-9]+/iu.test(clean) || matchedEntities.length > 0 || matchedAnchors.length >= 2;
  if (!hasConcreteMarker) {
    findings.push({
      id: "abstract-only",
      severity: "medium",
      message: "Falta un nombre, mecanismo, decisión, ejemplo o dato concreto que haga esta pieza irrepetible.",
      sample: clip(clean),
    });
  }

  const opinionTokens = meaningfulTokens([brief?.editorialAngle, brief?.desiredShift]);
  if (opinionTokens.length && !opinionTokens.some((token) => normalized.includes(token))) {
    findings.push({
      id: "angle-lost",
      severity: "medium",
      message: "La redacción conserva el tema, pero no se reconoce la tesis o el cambio deseado del brief.",
    });
  }

  const score = Math.max(0, 100 - findings.reduce((total, finding) => total + PENALTY[finding.severity], 0));
  return { score, findings, matchedAnchors };
}

/** Posiciones (1-based) cuyas láminas no comparten ninguna idea con la
 *  anterior. Con menos de tres términos propios no hay señal: el copy display
 *  es corto por diseño y marcarlo sería ruido, no continuidad rota. */
function sequenceJumpPositions(slides: Array<{ headline: string; body?: string }>): number[] {
  const jumps: number[] = [];
  for (let index = 1; index < slides.length; index += 1) {
    const before = meaningfulTokens([slides[index - 1]!.headline, slides[index - 1]!.body]);
    const current = meaningfulTokens([slides[index]!.headline, slides[index]!.body]);
    if (before.length < 3 || current.length < 3) continue;
    if (current.some((token) => before.includes(token))) continue;
    jumps.push(index + 1);
  }
  return jumps;
}

const PLACEHOLDER_COPY = /^(?:punto|paso|slide|l[aá]mina|hook|idea)\s*\d+\.?$/i;

/** Lo que la auditoría no miraba: si el carrusel abre, cierra y se lee en un
 *  orden, y si alguna lámina llegó vacía o con copy de relleno numerado.
 *  Eran justo los defectos que se ven al pasar las láminas. */
function sequenceIssues(slides: Array<{ id?: string; headline: string; body?: string; role?: string }>): EditorialQualityIssue[] {
  const issues: EditorialQualityIssue[] = [];
  const last = slides.length - 1;
  const roles = slides.map((slide) => slide.role);
  const hasRoles = roles.some(Boolean);

  slides.forEach((slide, index) => {
    const headline = slide.headline?.trim() ?? "";
    if (!headline) {
      issues.push({
        id: `empty-slide-${index + 1}`,
        severity: "high",
        message: `La lámina ${index + 1} no tiene titular: llegaría en blanco al carrusel.`,
        slideId: slide.id,
      });
      return;
    }
    if (PLACEHOLDER_COPY.test(headline)) {
      issues.push({
        id: `placeholder-copy-${index + 1}`,
        severity: "high",
        message: `La lámina ${index + 1} tiene copy de relleno (“${headline}”) en vez de una idea.`,
        slideId: slide.id,
        sample: headline,
      });
    }
  });

  if (hasRoles && slides.length >= 3) {
    if (roles[0] !== "cover") {
      issues.push({
        id: "missing-cover",
        severity: "medium",
        message: "El carrusel no abre con una portada: la primera lámina entra a mitad del argumento.",
      });
    }
    if (roles[last] !== "cta") {
      issues.push({
        id: "missing-closing",
        severity: "medium",
        message: "El carrusel no cierra: la última lámina no propone ningún paso ni conclusión.",
      });
    }
    roles.forEach((role, index) => {
      if (index !== 0 && role === "cover") {
        issues.push({
          id: `misplaced-role-${index + 1}`,
          severity: "medium",
          message: `La lámina ${index + 1} vuelve a abrir la pieza en mitad de la secuencia.`,
          slideId: slides[index]!.id,
        });
      }
      if (index !== last && role === "cta") {
        issues.push({
          id: `misplaced-role-${index + 1}`,
          severity: "medium",
          message: `La lámina ${index + 1} cierra la pieza antes de tiempo: quedan láminas después.`,
          slideId: slides[index]!.id,
        });
      }
    });
  }

  const jumps = sequenceJumpPositions(slides);
  // Un corte suelto suele ser un sujeto implícito ("qué es X" → "un uso
  // cotidiano"), y marcarlo convertiría la auditoría en ruido. Lo que sí
  // importa es el patrón: la mayoría de las transiciones sin hilo común.
  if (jumps.length >= Math.max(2, Math.ceil((slides.length - 1) / 2))) {
    issues.push({
      id: "broken-thread",
      severity: "medium",
      message: `La secuencia no se sostiene: ${jumps.length} de ${slides.length - 1} transiciones no comparten ninguna idea con la lámina anterior.`,
      sample: jumps.map((position) => `${position - 1}→${position}`).join(" · "),
    });
  }

  return issues;
}

/** Gate de carrusel: verifica contrato de intención, nivel de lectura y que
 * cada lámina aporte algo distinto. No reescribe; devuelve instrucciones
 * concretas para que el proveedor haga una sola reparación dirigida. */
export type EditorialPlanSlideInput = {
  id?: string;
  headline: string;
  body?: string;
  role?: string;
  recipeId?: string;
  claimIds?: string[];
};

/** Frases huecas EN UNA LÁMINA concreta.
 *
 *  `generic-language` ya las buscaba, pero sobre el texto entero y sin decir
 *  dónde: el editor veía "hay lenguaje comodín" y tenía que encontrarlo a ojo
 *  entre diez láminas. Y en el gate del servidor —el que dispara la
 *  reparación— no existía siquiera, así que una portada que dijera "el futuro
 *  del desarrollo" pasaba sin que nadie la tocara. */
function hollowSlideIssues(slides: EditorialPlanSlideInput[]): EditorialQualityIssue[] {
  const issues: EditorialQualityIssue[] = [];
  slides.forEach((slide, index) => {
    const headline = fold(slide.headline);
    const body = fold(slide.body ?? "");
    const inHeadline = GENERIC_PHRASES.filter((phrase) => headline.includes(phrase));
    const inBody = GENERIC_PHRASES.filter((phrase) => body.includes(phrase));
    if (!inHeadline.length && !inBody.length) return;
    issues.push({
      id: `hollow-slide-${index + 1}`,
      // En el titular es lo primero que se lee; en el cuerpo, se puede reescribir.
      severity: inHeadline.length ? "high" : "medium",
      message: `La lámina ${index + 1} se apoya en una frase comodín: “${(inHeadline[0] ?? inBody[0])!}”.`,
      slideId: slide.id,
      sample: clip(slide.headline),
    });
  });
  return issues;
}

/** ¿La lámina nombra algo concreto? Cifra, claim del brief, entidad, código o
 *  un nombre propio / sigla en mitad de la frase —"Stripe", "GitHub", "POST"—,
 *  que es el ancla real de la mayoría del copy técnico aunque el brief venga
 *  sin `entities`. */
function slideHasAnchor(slide: EditorialPlanSlideInput, entities: string[]): boolean {
  const text = `${slide.headline} ${slide.body ?? ""}`;
  if (slide.claimIds?.length) return true;
  if (/\d/.test(text)) return true;
  if (/`[^`]+`/.test(text)) return true;
  const normalized = fold(text);
  if (entities.some((entity) => normalized.includes(entity))) return true;
  // Mayúscula que no abre oración: nombre propio, producto o sigla. Se borra
  // primero la palabra que abre cada línea y la que sigue a un punto, y se
  // busca en lo que queda. El gate de Java hace exactamente esto: comparar con
  // lookbehind daba veredictos distintos sobre el mismo carrusel.
  const withoutSentenceStarts = text.replace(/^\s*\S+|[.!?¡¿]\s+\S+/gm, " ");
  return /[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ]+/.test(withoutSentenceStarts);
}

/** Las láminas que tienen que traer material: todas menos la portada y el
 *  cierre, que viven de la promesa. */
function middleSlides(slides: EditorialPlanSlideInput[]): EditorialPlanSlideInput[] {
  return slides.filter((slide) => slide.role !== "cover" && slide.role !== "cta");
}

/** Palabras de un cuerpo. */
function bodyWords(value: string | undefined): number {
  const clean = (value ?? "").trim();
  return clean ? clean.split(/\s+/).length : 0;
}

/** Oraciones de verdad: el punto de "1.200" o de "vs." no abre una nueva, y un
 *  resto de dos palabras es una coletilla, no una oración. */
function bodySentences(value: string | undefined): number {
  const clean = (value ?? "").trim();
  if (!clean) return 0;
  return clean.split(/(?<![0-9])[.!?…]+(?![0-9])/).filter((part) => bodyWords(part) >= 3).length;
}

/** El listón de profundidad de una lámina intermedia: por debajo, el cuerpo es
 *  el titular dicho otra vez. */
const DEEP_BODY_WORDS = 24;

/** La lámina que enuncia y no explica.
 *
 *  `anchorless-piece` mide si la lámina NOMBRA algo concreto; esta mide si dice
 *  algo DE eso. "Z.ai reveló su autoría" tiene entidad, verbo y cero
 *  información: pasa el ancla y deja la lámina en un titular con punto final.
 *  La segunda capa —el mecanismo, la cifra comparada, lo que se rompe, lo que
 *  decide quien ya lo usa— no cabe en una frase de veinte palabras, así que el
 *  listón es de palabras Y de oraciones.
 *
 *  Se mide como patrón, igual que `anchorless-piece` y `broken-thread`: una
 *  lámina corta puede ser un respiro deliberado; la mitad de la pieza corta es
 *  un carrusel que no profundiza. */
function shallowPieceIssue(slides: EditorialPlanSlideInput[]): { issue?: EditorialQualityIssue; shallow: number } {
  const middle = middleSlides(slides);
  if (middle.length < 3) return { shallow: 0 };
  const shallow = middle.filter(
    (slide) => bodyWords(slide.body) < DEEP_BODY_WORDS || bodySentences(slide.body) < 2,
  );
  if (shallow.length * 2 <= middle.length) return { shallow: shallow.length };
  return {
    shallow: shallow.length,
    issue: {
      id: "shallow-piece",
      severity: "medium",
      message: `${shallow.length} de ${middle.length} láminas se quedan en el enunciado: menos de ${DEEP_BODY_WORDS} palabras o una sola oración, sin la segunda capa —el mecanismo, la comparación o lo que se rompe—.`,
      sample: clip(shallow[0]!.headline),
    },
  };
}

/** El cuerpo que reformula el titular.
 *
 *  Solo se marca el cuerpo CORTO: uno largo puede retomar el titular y seguir
 *  aportando, pero veinte palabras que repiten la cabecera son la lámina vacía
 *  en su forma más limpia. */
function echoBodyIssues(slides: EditorialPlanSlideInput[]): EditorialQualityIssue[] {
  const issues: EditorialQualityIssue[] = [];
  slides.forEach((slide, index) => {
    const body = slide.body ?? "";
    if (!bodyWords(body) || bodyWords(body) > 22) return;
    if (meaningfulTokens([slide.headline]).length < 3) return;
    if (overlapRatio(slide.headline, body) < 0.75) return;
    issues.push({
      id: `echo-body-${index + 1}`,
      severity: "medium",
      message: `La lámina ${index + 1} reformula el titular en el cuerpo: si tapas el titular, no queda información nueva.`,
      slideId: slide.id,
      sample: clip(body),
    });
  });
  return issues;
}

/** La pieza entera hecha de aire.
 *
 *  La regla 8 del prompt exige un ancla concreta por lámina, y nadie la
 *  comprobaba. Pero marcarlo lámina a lámina reprobaba carruseles buenos: una
 *  lámina de síntesis vive del concepto y pedirle una cifra la empeora. Se
 *  mide como patrón, igual que `broken-thread`: solo cuando la MAYORÍA de las
 *  láminas intermedias no nombra nada propio. */
function anchorlessPieceIssue(
  slides: EditorialPlanSlideInput[],
  brief?: KnowledgeBrief,
): EditorialQualityIssue | undefined {
  const entities = (brief?.entities ?? [])
    .map((entity) => fold(entity.name))
    .filter((name) => name.length >= 3);
  // La portada y el cierre viven de la promesa: exigirles un dato los
  // convertiría en una lámina de datos más.
  const middle = middleSlides(slides);
  if (middle.length < 3) return undefined;
  const anchorless = middle.filter((slide) => !slideHasAnchor(slide, entities));
  if (anchorless.length <= middle.length / 2) return undefined;
  return {
    id: "anchorless-piece",
    severity: "medium",
    message: `${anchorless.length} de ${middle.length} láminas no nombran ningún dato, entidad ni ejemplo: la pieza podría ser sobre cualquier cosa.`,
    sample: clip(anchorless[0]!.headline),
  };
}

/** Todas las láminas con la misma forma.
 *
 *  Solo cuenta las recetas DECLARADAS: dejar `recipeId` vacío es legítimo —la
 *  regla 10 del prompt lo pide cuando la lámina es prosa corriente y el arco
 *  decide— así que un plan sin recetas no es un muro, es una delegación. */
function uniformShapeIssue(slides: EditorialPlanSlideInput[]): EditorialQualityIssue | undefined {
  const declared = slides.map((slide) => slide.recipeId?.trim()).filter((id): id is string => Boolean(id));
  if (declared.length < 4) return undefined;
  const counts = new Map<string, number>();
  for (const id of declared) counts.set(id, (counts.get(id) ?? 0) + 1);
  const [top, times] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]!;
  if (times / declared.length <= 0.6) return undefined;
  return {
    id: "uniform-shape",
    severity: "medium",
    message: `${times} de ${declared.length} láminas usan la misma plantilla (${top}): la pieza se lee como un muro.`,
    sample: top,
  };
}

export function auditEditorialPlanQuality(
  slides: EditorialPlanSlideInput[],
  brief?: KnowledgeBrief,
  options: { cta?: string; evidence?: string } = {},
): EditorialQualityAudit {
  const fullText = slides.map((slide) => `${slide.headline}\n${slide.body ?? ""}`).join("\n");
  const specificity = auditEditorialSpecificity(fullText, brief);
  const issues: EditorialQualityIssue[] = [...specificity.findings];
  const mustCover = brief?.mustCover ?? [];
  // El número del hallazgo apunta a la posición en el brief, no al orden en que
  // se detectó: así el id de un mismo punto no cambia según cuántos fallen.
  const missing = mustCover.filter((idea) => !ideaIsCovered(idea, fullText));
  mustCover.forEach((idea, index) => {
    if (!missing.includes(idea)) return;
    issues.push({
      id: `must-cover-${index + 1}`,
      severity: "high",
      message: `Falta cubrir una parte obligatoria del brief: ${idea}`,
      sample: idea,
    });
  });

  const coreIntent = brief?.coreIntent?.trim();
  if (coreIntent && !ideaIsCovered(coreIntent, fullText)) {
    issues.push({
      id: "core-intent-lost",
      severity: "high",
      message: "El carrusel no cumple de forma reconocible la intención principal del borrador.",
      sample: coreIntent,
    });
  }

  const avoidList = brief?.avoidUnlessRequested ?? [];
  const avoided = avoidList.filter((idea) =>
    ideaIsCovered(idea, fullText) && !ideaIsCovered(idea, brief?.originalIdea ?? ""),
  );
  // Una frase de contexto no es lo mismo que un desvío: la redacción permite
  // mencionar de pasada lo que el brief aparta. Bloquea cuando el detalle se
  // reparte por la pieza, no cuando asoma una vez.
  avoidList.forEach((idea, index) => {
    if (!avoided.includes(idea)) return;
    const slidesTouched = slides.filter((slide) => ideaIsCovered(idea, `${slide.headline}\n${slide.body ?? ""}`)).length;
    issues.push({
      id: `unrequested-detail-${index + 1}`,
      severity: slidesTouched >= 2 ? "high" : "medium",
      message: slidesTouched >= 2
        ? `Un detalle expresamente secundario se volvió protagonista: ${idea}`
        : `Aparece un detalle que el brief dejó para otra pieza: ${idea}`,
      sample: idea,
    });
  });

  const unexplained = brief?.readingLevel === "beginner" ? unexplainedTerms(fullText) : [];
  unexplained.slice(0, 8).forEach((term) => issues.push({
    id: `jargon-${term.replace(/\W+/g, "-")}`,
    severity: unexplained.length > 4 ? "high" : "medium",
    message: `El término “${term}” aparece sin una explicación sencilla para una audiencia principiante.`,
    term,
  }));

  issues.push(...evidenceIssues(fullText, brief, options.evidence ?? ""));
  issues.push(...sequenceIssues(slides));
  issues.push(...hollowSlideIssues(slides));
  const anchorless = anchorlessPieceIssue(slides, brief);
  if (anchorless) issues.push(anchorless);
  const shallow = shallowPieceIssue(slides);
  if (shallow.issue) issues.push(shallow.issue);
  const echoes = echoBodyIssues(slides);
  issues.push(...echoes);
  const uniformShape = uniformShapeIssue(slides);
  if (uniformShape) issues.push(uniformShape);
  if (isCannedClosing(options.cta)) {
    issues.push({
      id: "template-closing",
      severity: "low",
      message: "El cierre sale de la tabla de frases fijas, no de esta pieza.",
      sample: options.cta,
    });
  }

  let redundantPairs = 0;
  for (let left = 0; left < slides.length; left += 1) {
    for (let right = left + 1; right < slides.length; right += 1) {
      const a = `${slides[left]!.headline} ${slides[left]!.body ?? ""}`;
      const b = `${slides[right]!.headline} ${slides[right]!.body ?? ""}`;
      if (overlapRatio(a, b) < 0.62) continue;
      redundantPairs += 1;
      issues.push({
        id: `redundancy-${left + 1}-${right + 1}`,
        severity: "medium",
        message: `Las láminas ${left + 1} y ${right + 1} repiten casi la misma idea.`,
        slideId: slides[right]!.id,
      });
    }
  }

  const penalty = issues.reduce((total, issue) => total + PENALTY[issue.severity], 0);
  const score = Math.max(0, 100 - penalty);
  return {
    score,
    passes: !issues.some((issue) => issue.severity === "high") && score >= 70,
    issues,
    metrics: {
      mustCover: mustCover.length,
      coveredMustCover: mustCover.length - missing.length,
      unexplainedJargon: unexplained.length,
      redundantPairs,
      sequenceJumps: sequenceJumpPositions(slides).length,
      hollowSlides: issues.filter((issue) => issue.id.startsWith("hollow-slide-")).length,
      anchorlessSlides: anchorless ? 1 : 0,
      shallowSlides: shallow.shallow,
      echoBodies: echoes.length,
      sourcedFigures: sourcedFigures(brief).length,
      unsourcedFigures: issues.filter((issue) => issue.id.startsWith("unsourced-figure-")).length,
    },
  };
}
