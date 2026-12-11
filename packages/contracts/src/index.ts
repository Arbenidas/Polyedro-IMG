import { z } from "zod";
import { knowledgeBriefSchema, knowledgeGoalSchema, knowledgeReadingLevelSchema } from "./knowledge-brief.js";
import { topicSourceSchema } from "./sources.js";

export * from "./knowledge-brief.js";
export * from "./sources.js";

export const topicCategorySchema = z.enum([
  "news",
  "problem-solved",
  "ranking",
  "field-notes",
  "how-to",
  "explainer"
]);

export const topicInputSchema = z.object({
  mode: z.enum(["research", "rewrite"]),
  topic: z.string().trim().min(1).max(30_000),
  category: topicCategorySchema.optional(),
  goal: knowledgeGoalSchema.default("teach"),
  audience: z.string().trim().max(120).optional(),
  readingLevel: knowledgeReadingLevelSchema.optional(),
  keepAsIs: z.boolean().optional(),
  sources: z.array(topicSourceSchema).max(12).default([]),
  knowledgeBrief: knowledgeBriefSchema.optional()
});

export const topicWriteInputSchema = topicInputSchema.extend({
  knowledgeBrief: knowledgeBriefSchema.optional()
});

export const editorialPlanInputSchema = z.object({
  brand: z.object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(2_000).optional(),
    voice: z.object({
      tone: z.string().trim().max(300),
      register: z.enum(["formal", "casual", "mixto"]),
      humorStyle: z.string().trim().max(300),
      bilingualNote: z.string().trim().max(300).optional()
    }).optional(),
    pillars: z.array(topicCategorySchema).max(8).optional(),
    antiPatterns: z.array(z.string().trim().max(200)).max(20).optional(),
    references: z.array(z.string().trim().max(200)).max(20).optional()
  }),
  sourceText: z.string().trim().min(1).max(32_000),
  preferences: z.object({
    channel: z.string().trim().max(40).optional(),
    format: z.enum(["auto", "single", "carousel"]).optional(),
    slideCount: z.union([z.literal("auto"), z.number().int().min(1).max(10)]).optional(),
    visualDirection: z.string().trim().max(40).optional(),
    goal: z.enum(["teach", "save", "discuss", "act"]).optional(),
    audience: z.string().trim().max(120).optional()
  }).optional(),
  availableAssets: z.array(z.object({
    id: z.string(),
    name: z.string(),
    tags: z.array(z.string()).optional()
  })).max(80).optional(),
  feedbackProfile: z.object({
    preferredReadingLevel: knowledgeReadingLevelSchema.optional(),
    avoidTerms: z.array(z.string().trim().max(200)).max(12).default([]),
    preferredHookAngles: z.array(z.string().trim().max(40)).max(6).default([]),
    removedRecipes: z.array(z.string().trim().max(60)).max(12).default([]),
    preferredDiagramFallback: z.enum(["list", "comparison", "example", "statement", "none"]).optional(),
    updatedAt: z.string().trim().max(80).optional()
  }).optional(),
  draft: z.object({
    title: z.string().trim().max(200),
    category: z.string().trim().max(40).optional(),
    keyTakeaways: z.array(z.string().trim().max(300)).max(10).optional(),
    sources: z.array(z.string().trim().max(500)).max(10).optional(),
    knowledgeBrief: knowledgeBriefSchema.optional()
  }).optional(),
  /** Arcos disponibles, intención por rol y número exacto de láminas. Sin
   *  esto el modelo escribía láminas sueltas y el storyboard les imponía
   *  después una secuencia que el modelo nunca vio. */
  narrative: z.object({
    slideCount: z.number().int().min(1).max(10).optional(),
    roleIntentions: z.record(z.string().trim().max(20), z.string().trim().max(300)).optional(),
    arcs: z.array(z.object({
      id: z.string().trim().max(40),
      description: z.string().trim().max(300),
      sequence: z.array(z.string().trim().max(20)).max(12)
    })).max(12).optional()
  }).optional()
});

export const slideRegenerateInputSchema = z.object({
  slide: z.object({
    headline: z.string().trim().min(1).max(200),
    body: z.string().trim().max(2_000),
    role: z.string().trim().max(40)
  }),
  brand: z.object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(2_000).optional()
  }).optional(),
  planContext: z.object({
    topic: z.string().trim().max(200).optional(),
    caption: z.string().trim().max(2_000).optional(),
    cta: z.string().trim().max(200).optional(),
    contentType: z.string().trim().max(40).optional(),
    narrativeArc: z.string().trim().max(40).optional(),
    /** Posición real dentro del carrusel: una lámina intermedia reescrita
     *  como cierre es la forma más rápida de romper la continuidad. */
    slidePosition: z.number().int().min(1).max(10).optional(),
    slideTotal: z.number().int().min(1).max(10).optional(),
    previousSlide: z.object({
      headline: z.string().trim().max(300),
      body: z.string().trim().max(1_000).optional()
    }).optional(),
    nextSlide: z.object({
      headline: z.string().trim().max(300),
      body: z.string().trim().max(1_000).optional()
    }).optional()
  }).optional(),
  goal: z.string().trim().max(40).optional(),
  audience: z.string().trim().max(120).optional(),
  knowledgeBrief: knowledgeBriefSchema.optional()
});

export const copyInputSchema = z.object({
  mode: z.enum(["short", "long"]),
  topic: z.string().trim().min(1).max(300),
  contentType: z.string().trim().max(40).optional(),
  goal: z.string().trim().max(40).optional(),
  audience: z.string().trim().max(120).optional(),
  caption: z.string().trim().max(5_000).optional(),
  hook: z.string().trim().max(300).optional(),
  channel: z.string().trim().max(40).optional(),
  slides: z.array(z.object({
    role: z.string().optional(),
    headline: z.string().trim().max(300),
    body: z.string().trim().max(2_000).optional()
  })).max(10).optional(),
  brand: z.object({
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(2_000).optional(),
    voice: z.string().trim().max(300).optional()
  }).optional(),
  takeaways: z.array(z.string().trim().max(300)).max(8).optional(),
  knowledgeBrief: knowledgeBriefSchema.optional()
});

export const visualIntentInputSchema = z.object({
  selectedText: z.string().max(4_000).optional(),
  slideContext: z.string().max(8_000),
  palette: z.array(z.string()).max(4).default([]),
  previousSignatures: z.array(z.string()).max(20).default([]),
  requestedMode: z.enum(["auto", "diagram", "image"]).default("auto"),
  assetOnly: z.boolean().optional(),
  knowledgeBrief: knowledgeBriefSchema.optional()
});

export const referenceImageInputSchema = z.object({
  imageBase64: z.string().min(1).max(12_000_000),
  draftContext: z.string().max(8_000),
  theme: z.string().max(1_000).optional(),
  palette: z.array(z.string()).max(4).optional()
});

export const referenceTemplateFrameSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().min(0.01).max(1),
  height: z.number().min(0.01).max(1)
});

export const referenceTemplateAnalysisBlockSchema = z.object({
  kind: z.enum(["headline", "body", "meta", "shape", "asset"]),
  content: z.string().trim().max(240).optional(),
  frame: referenceTemplateFrameSchema,
  alignment: z.enum(["left", "center", "right"]).default("left"),
  rotation: z.number().min(-18).max(18).default(0),
  prominence: z.number().int().min(1).max(5).default(2),
  shape: z.enum(["rect", "circle", "ellipse", "line", "arrow"]).optional()
});

export const referenceTemplateAnalysisSchema = z.object({
  version: z.literal(1),
  aspectRatio: z.number().min(0.5).max(2),
  background: z.enum(["light", "dark", "color"]),
  compositionSummary: z.string().trim().min(1).max(800),
  rhythm: z.string().trim().min(1).max(400),
  typeDirection: z.string().trim().min(1).max(400),
  blocks: z.array(referenceTemplateAnalysisBlockSchema).min(1).max(36),
  slopRisks: z.array(z.string().trim().min(1).max(180)).max(12),
  assetNotes: z.array(z.string().trim().min(1).max(180)).max(12),
  fingerprint: z.string().trim().min(1).max(120)
});

export const referenceTemplateBlueprintElementSchema = z.object({
  id: z.string().trim().min(1).max(40),
  kind: z.enum(["text", "shape", "asset-slot"]),
  semanticRole: z.enum(["headline", "body", "meta", "decoration", "asset"]),
  content: z.string().trim().max(500).optional(),
  frame: referenceTemplateFrameSchema,
  alignment: z.enum(["left", "center", "right"]).default("left"),
  rotation: z.number().min(-18).max(18).default(0),
  fontRole: z.enum(["display", "body", "mono"]).optional(),
  fontScale: z.number().min(0.01).max(0.18).optional(),
  fontWeight: z.union([z.literal(400), z.literal(500), z.literal(600), z.literal(700)]).optional(),
  lineHeight: z.number().min(0.8).max(1.5).optional(),
  fillToken: z.enum(["paper", "ink", "accent-warm", "accent-cool", "muted", "transparent"]),
  strokeToken: z.enum(["paper", "ink", "accent-warm", "accent-cool", "muted", "transparent"]).optional(),
  strokeWidth: z.number().min(0).max(8).optional(),
  opacity: z.number().min(0.1).max(1).default(1),
  shape: z.enum(["rect", "circle", "ellipse", "line", "arrow"]).optional(),
  radius: z.number().min(0).max(0.12).optional()
});

export const editorialGrammarSchema = z.enum([
  "contrast", "sequence", "system", "layers", "timeline", "map", "evidence", "statement",
  "technical-index", "blueprint-grid", "security-shield", "release-changelog"
]);

export const referenceTemplateCompositionSchema = z.enum([
  "split-comparison", "step-ladder", "system-map", "layer-stack",
  "timeline", "evidence-board", "editorial-poster", "technical-index",
  "blueprint-grid", "security-shield", "release-changelog"
]);

export const referenceTemplateModuleSchema = z.object({
  id: z.string().trim().min(1).max(40),
  group: z.enum(["left", "right", "main"]).default("main"),
  label: z.string().trim().max(60).default(""),
  title: z.string().trim().min(1).max(100),
  body: z.string().trim().max(240).default(""),
  iconConcept: z.string().trim().max(60).default(""),
  accentToken: z.enum(["accent-warm", "accent-cool", "ink", "muted"]).default("ink"),
  nodeType: z.enum(["box", "database", "service", "gateway", "process", "decision"]).default("box"),
});

export const diagramConnectionSchema = z.object({
  from: z.string().trim().min(1).max(40),
  to: z.string().trim().min(1).max(40),
  direction: z.enum(["down", "right", "left", "up", "bidirectional"]).default("down"),
  label: z.string().trim().max(60).default(""),
  style: z.enum(["solid", "dashed"]).default("solid"),
});

export const analysisColumnSchema = z.object({
  title: z.string().trim().min(1).max(60),
  items: z.array(z.string().trim().min(1).max(200)).min(1).max(8),
});

export const referenceTemplateDecisionSchema = z.object({
  channel: z.enum(["instagram_portrait", "instagram_square", "linkedin_portrait", "tiktok_vertical"]),
  headline: z.string().trim().min(1).max(200),
  body: z.string().trim().max(1_000).default(""),
  useWhen: z.string().trim().min(1).max(300),
  avoidWhen: z.string().trim().min(1).max(300),
  grammar: editorialGrammarSchema,
  composition: referenceTemplateCompositionSchema.default("editorial-poster"),
  density: z.enum(["low", "medium", "high"]).default("medium"),
  kicker: z.string().trim().max(100).default(""),
  footer: z.string().trim().max(180).default(""),
  visualHook: z.string().trim().max(240).default(""),
  illustration: z.enum(["none", "speech-bubble", "cursor", "spark", "diagram-mark"]).default("none"),
  readingOrder: z.string().trim().max(300).default(""),
  preserve: z.array(z.string().trim().min(1).max(140)).max(10).default([]),
  comparisonLabels: z.object({
    left: z.string().trim().min(1).max(40),
    right: z.string().trim().min(1).max(40),
  }).optional(),
  modules: z.array(referenceTemplateModuleSchema).max(12).default([]),
  iconConcepts: z.array(z.string().trim().min(1).max(60)).max(8).default([]),
  connections: z.array(diagramConnectionSchema).max(20).default([]),
  diagramType: z.enum(["architecture", "flow", "layers", "metrics", "comparison", "none"]).default("none"),
  analysisColumns: z.array(analysisColumnSchema).max(4).default([]),
  summary: z.string().trim().max(400).default(""),
});

export const referenceTemplateBlueprintSchema = z.object({
  version: z.literal(1),
  name: z.string().trim().min(1).max(80),
  role: z.enum(["cover", "intro", "step", "comparison", "summary", "cta"]),
  style: z.enum(["editorial", "technical", "notebook", "minimal", "bold", "playful"]),
  backgroundToken: z.enum(["paper", "ink", "accent-warm", "accent-cool"]),
  elements: z.array(referenceTemplateBlueprintElementSchema).min(1).max(40),
  missingAssets: z.array(z.string().trim().min(1).max(160)).max(12),
  rationale: z.string().trim().min(1).max(600),
  slopDecisions: z.array(z.string().trim().min(1).max(180)).max(12),
  fingerprint: z.string().trim().min(1).max(120),
  decision: referenceTemplateDecisionSchema,
});

export const referenceTemplateInputSchema = z.object({
  imageBase64: z.string().min(1).max(12_000_000).optional(),
  channel: z.enum(["instagram_portrait", "instagram_square", "linkedin_portrait", "tiktok_vertical"]),
  sampleHeadline: z.string().trim().min(1).max(200),
  sampleBody: z.string().trim().max(1_000).default(""),
  iteration: z.number().int().min(0).max(5).default(0),
  analysis: referenceTemplateAnalysisSchema.optional(),
  previousBlueprint: referenceTemplateBlueprintSchema.optional()
}).superRefine((input, context) => {
  if (!input.imageBase64 && !input.analysis) {
    context.addIssue({ code: "custom", message: "imageBase64 o analysis es obligatorio." });
  }
  if (input.iteration > 0 && !input.analysis) {
    context.addIssue({ code: "custom", message: "La regeneración necesita el análisis anterior." });
  }
});

export type ReferenceTemplateAnalysis = z.infer<typeof referenceTemplateAnalysisSchema>;
export type ReferenceTemplateBlueprint = z.infer<typeof referenceTemplateBlueprintSchema>;
export type ReferenceTemplateInput = z.infer<typeof referenceTemplateInputSchema>;

export const referenceTemplateAnalyzeInputSchema = z.object({
  imageBase64: z.string().min(1).max(12_000_000),
});

export const referenceTemplateBlueprintInputSchema = z.object({
  iteration: z.number().int().min(0).max(5).default(0),
  analysis: referenceTemplateAnalysisSchema,
  previousBlueprint: referenceTemplateBlueprintSchema.optional(),
});

export type ReferenceTemplateAnalyzeInput = z.infer<typeof referenceTemplateAnalyzeInputSchema>;
export type ReferenceTemplateBlueprintInput = z.infer<typeof referenceTemplateBlueprintInputSchema>;

export * from "./short-video.js";
export * from "./smart-brevity.js";
export * from "./editorial-specificity.js";
export * from "./research.js";

export const assetSpecInputSchema = z.object({
  prompt: z.string().trim().min(1).max(2_000),
  palette: z.array(z.string()).max(4).optional(),
  style: z.string().trim().max(120).optional(),
  context: z.record(z.string(), z.unknown()).optional()
});

export const repositoryInputSchema = z.object({
  url: z.url().max(500)
});

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    requestId: string;
    details?: unknown;
  };
};
export * from "./workspace";
export * from "./modules";
export * from "./social-publishing";
export * from "./series";
