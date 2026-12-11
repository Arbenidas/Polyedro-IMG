import { z } from "zod";

/** Pasos que el composer pinta mientras corre el research. El progress es
 *  fracción de etapas (1/5, 2/5…), no un ETA inventado. */
export const researchStepSchema = z.enum([
  "searching", "found", "reading", "brief", "draft", "done", "error",
]);

export const researchSourceRefSchema = z.object({
  title: z.string().trim().min(1).max(300),
  url: z.string().trim().max(500),
});

export const researchEventSchema = z.object({
  step: researchStepSchema,
  label: z.string().trim().min(1).max(240),
  progress: z.number().min(0).max(1),
  sources: z.array(researchSourceRefSchema).max(12).optional(),
  message: z.string().trim().max(400).optional(),
  /** Solo en `done`: el TopicDraft completo. Lo tipamos unknown para no circular. */
  draft: z.unknown().optional(),
});

export type ResearchStep = z.infer<typeof researchStepSchema>;
export type ResearchSourceRef = z.infer<typeof researchSourceRefSchema>;
export type ResearchEvent = z.infer<typeof researchEventSchema>;
