import type { ContentGoal } from "../content/content.models";
import type {
  EditorialQualityAudit,
  IngestedLink as ContractIngestedLink,
  KnowledgeBrief,
  TopicSource as ContractTopicSource,
  TopicSourceOrigin as ContractTopicSourceOrigin,
} from "@polyedro/contracts";

/** Categorías editoriales de arbe.blog — espejo de los BrandPillar. */
export type TopicCategory = "news" | "problem-solved" | "ranking" | "field-notes" | "how-to" | "explainer";

/** De dónde salió la fuente: búsqueda web (Tavily), link pegado por la autora
 *  o texto escrito a mano cuando el link no se pudo leer. */
export type TopicSourceOrigin = ContractTopicSourceOrigin;

/** Fuente que respalda el brief: resultado de Tavily o link aportado. */
export type TopicSource = ContractTopicSource;

/** Resultado de leer un link pegado: lo que muestra la tarjeta editable. */
export type IngestedLink = ContractIngestedLink;

/** Fase 1 del flujo: el post largo estructurado, listo para revisión humana. */
export type TopicDraft = {
  id: string;
  /** Marca propietaria del borrador, necesaria para aislar bibliotecas locales. */
  brandId?: string;
  title: string;
  category: TopicCategory;
  /** Post largo en markdown-lite (## secciones, bullets). */
  body: string;
  sources: TopicSource[];
  keyTakeaways: string[];
  knowledgeBrief?: KnowledgeBrief;
  createdAt: string;
  provider?: string;
  model?: string;
  qualityAudit?: EditorialQualityAudit;
  /** Hallazgo del radar que originó este draft. */
  radarItemId?: string;
  /** Cuándo se salió a buscar de verdad para este tema. Ausente = todavía no se
   *  ha investigado, y el brief que haya es el esqueleto del radar. Es lo que
   *  permite reutilizar el research en vez de repetirlo en cada pieza. */
  researchedAt?: string;
};

/** Input del composer: idea corta (research) o texto pegado (rewrite). */
export type TopicInput = {
  mode: "research" | "rewrite";
  topic: string;
  category?: TopicCategory;
  goal: ContentGoal;
  audience?: string;
  readingLevel?: KnowledgeBrief["readingLevel"];
  /** En rewrite: true si el texto ya está estructurado y no debe reescribirse. */
  keepAsIs?: boolean;
  /** Links pegados y ya leídos. Refuerzan el brief, las láminas y el guion. */
  sources?: TopicSource[];
  /** Brief ya extraído (radar rico). Si viene, /topic/draft no vuelve a investigar. */
  knowledgeBrief?: KnowledgeBrief;
};
