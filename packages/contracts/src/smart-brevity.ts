/** Auditoría Smart Brevity del borrador largo.
 *
 *  Vive en contracts porque la usan las dos puntas: el API para saber si el
 *  modelo cumplió, y el editor para dar feedback mientras la autora escribe.
 *  No lanza ni reescribe: un borrador con hallazgos sigue siendo publicable,
 *  la decisión es editorial. Las reglas anti-slop que solo viven en un prompt
 *  no se cumplen, y este módulo es la contraparte verificable de ese prompt.
 */

export type SmartBrevitySeverity = "high" | "medium" | "low";

export type SmartBrevityFinding = {
  id: string;
  severity: SmartBrevitySeverity;
  /** Redactado para mostrarse tal cual en la UI. */
  message: string;
  /** Fragmento del borrador que disparó el hallazgo, para poder ubicarlo. */
  sample?: string;
};

export type SmartBrevityAudit = {
  /** 0-100. Baja por hallazgo según severidad; es un semáforo, no una nota. */
  score: number;
  words: number;
  findings: SmartBrevityFinding[];
};

export const smartBrevityLabels = [
  "Lo esencial", "Por qué importa", "Los números", "El detalle",
  "Entre líneas", "El otro lado", "Dónde se rompe", "El dato", "Qué sigue",
] as const;

const GENERIC_HEADERS = [
  "introducción", "introduccion", "desarrollo", "contexto", "el problema real",
  "lo que encontré", "lo que encontre", "conclusión", "conclusiones", "conclusion",
  "resumen", "consideraciones finales",
];

const FILLER = [
  "hoy en día", "hoy en dia", "en el mundo de", "es importante destacar",
  "cabe destacar", "cabe mencionar", "todo lo que necesitas saber",
  "guía definitiva", "guia definitiva", "en este artículo", "en este articulo",
  "sin duda alguna", "a día de hoy", "a dia de hoy",
];

const MAX_SENTENCE_WORDS = 25;
const MAX_PARAGRAPH_SENTENCES = 2;
const MIN_WORDS = 450;
const MAX_WORDS = 800;
const PENALTY: Record<SmartBrevitySeverity, number> = { high: 18, medium: 9, low: 4 };

const clip = (value: string, max = 90) => value.length > max ? `${value.slice(0, max - 1)}…` : value;

const isHeader = (block: string) => block.startsWith("#");
const isBullet = (line: string) => /^\s*([-*+]|\d+[.)])\s/.test(line);
const isQuote = (block: string) => block.startsWith(">");

/** Separa oraciones sin partir decimales ("$3.96") ni siglas cortas. El punto
 *  cuenta como final solo si le sigue espacio y algo que abre oración. */
export function splitSentences(text: string): string[] {
  return text
    .replace(/([.!?…])\s+(?=[«"'¿¡A-ZÁÉÍÓÚÑ0-9])/g, "$1\u0000")
    .split("\u0000")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Bloques de prosa: sin headers, bullets, citas ni líneas de código. */
function proseBlocks(body: string): string[] {
  return body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .filter((block) => !isHeader(block) && !isQuote(block) && !block.startsWith("```"))
    .filter((block) => !block.split("\n").every(isBullet));
}

function headers(body: string): string[] {
  return body
    .split("\n")
    .filter((line) => /^#{1,6}\s/.test(line.trim()))
    .map((line) => line.replace(/^#{1,6}\s*/, "").trim());
}

/** Quita la etiqueta inicial ("**Por qué importa:**") para medir solo la prosa. */
const withoutLabel = (block: string) => block.replace(/^\*\*[^*]+:?\*\*:?\s*/, "");

export function auditSmartBrevity(body: string): SmartBrevityAudit {
  const clean = body.trim();
  const words = countWords(clean.replace(/[#*>`-]/g, " "));
  const findings: SmartBrevityFinding[] = [];
  if (!clean) {
    return { score: 0, words: 0, findings: [{ id: "empty", severity: "high", message: "El borrador está vacío." }] };
  }
  const lower = clean.toLowerCase();

  for (const label of ["Lo esencial", "Por qué importa", "Qué sigue"] as const) {
    if (!lower.includes(label.toLowerCase())) {
      findings.push({
        id: `missing-${label}`,
        severity: label === "Por qué importa" ? "high" : "medium",
        message: `Falta el bloque "${label}". Es una de las tres anclas del método.`,
      });
    }
  }

  if (!smartBrevityLabels.some((label) => label !== "Lo esencial" && label !== "Por qué importa" && label !== "Qué sigue" && lower.includes(label.toLowerCase()))) {
    findings.push({
      id: "no-mid-labels",
      severity: "medium",
      message: 'Sin etiquetas intermedias ("El detalle", "Entre líneas", "El otro lado"). El cuerpo se lee como prosa corrida.',
    });
  }

  if (!lower.includes("el otro lado")) {
    findings.push({
      id: "no-counterpoint",
      severity: "low",
      message: 'Sin "El otro lado". Un post sin contrapeso se lee como folleto.',
    });
  }

  for (const header of headers(clean)) {
    if (GENERIC_HEADERS.includes(header.toLowerCase().replace(/[:.]$/, ""))) {
      findings.push({ id: "generic-header", severity: "high", message: `Header genérico: "${header}". Debe anunciar una idea específica.`, sample: header });
    }
  }

  const blocks = proseBlocks(clean);
  const longParagraphs = blocks.filter((block) => splitSentences(withoutLabel(block)).length > MAX_PARAGRAPH_SENTENCES);
  if (longParagraphs.length) {
    findings.push({
      id: "long-paragraphs",
      severity: longParagraphs.length > 2 ? "high" : "medium",
      message: `${longParagraphs.length} párrafo${longParagraphs.length > 1 ? "s" : ""} de más de dos oraciones. Smart Brevity pide cortarlos.`,
      sample: clip(longParagraphs[0]!),
    });
  }

  const longSentences = blocks
    .flatMap((block) => splitSentences(withoutLabel(block)))
    .filter((sentence) => countWords(sentence) > MAX_SENTENCE_WORDS);
  if (longSentences.length) {
    findings.push({
      id: "long-sentences",
      severity: longSentences.length > 2 ? "medium" : "low",
      message: `${longSentences.length} ${longSentences.length > 1 ? "oraciones" : "oración"} de más de ${MAX_SENTENCE_WORDS} palabras.`,
      sample: clip(longSentences[0]!),
    });
  }

  const anchorless = blocks.filter((block) => !/^\*\*/.test(block));
  if (anchorless.length > 1) {
    findings.push({
      id: "no-bold-anchor",
      severity: "low",
      message: `${anchorless.length} párrafos sin ancla en negrita al inicio. La vista no tiene dónde agarrarse al escanear.`,
      sample: clip(anchorless[0]!),
    });
  }

  const filler = FILLER.filter((phrase) => lower.includes(phrase));
  if (filler.length) {
    findings.push({
      id: "filler",
      severity: "high",
      message: `Relleno detectado: ${filler.map((item) => `"${item}"`).join(", ")}.`,
    });
  }

  if (words < MIN_WORDS) {
    findings.push({ id: "too-short", severity: "medium", message: `${words} palabras: por debajo de ${MIN_WORDS}. Puede no dar material suficiente para el carrusel.` });
  } else if (words > MAX_WORDS) {
    findings.push({ id: "too-long", severity: "medium", message: `${words} palabras: por encima de ${MAX_WORDS}. Sobra algo que no cambia ninguna decisión.` });
  }

  const score = Math.max(0, 100 - findings.reduce((total, finding) => total + PENALTY[finding.severity], 0));
  return { score, words, findings };
}
