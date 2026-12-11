import { z } from "zod";

/** De dónde salió la fuente: búsqueda automática, link pegado por la autora o
 *  texto escrito a mano cuando el link no se pudo leer. */
export const topicSourceOriginSchema = z.enum(["search", "link", "manual"]);

export const topicSourceSchema = z.object({
  title: z.string().trim().min(1).max(300),
  url: z.string().trim().max(500),
  snippet: z.string().trim().max(4_000),
  origin: topicSourceOriginSchema.default("search"),
  siteName: z.string().trim().max(120).default(""),
  score: z.number().min(0).max(1).optional(),
  sourceType: z.enum(["primary", "secondary"]).optional(),
  extractionStatus: z.enum(["ok", "thin", "failed"]).optional(),
  extractionNote: z.string().trim().max(240).optional(),
  publishedAt: z.string().trim().max(80).optional(),
  queryMatches: z.number().int().min(1).max(12).optional(),
});

export const linkIngestInputSchema = z.object({
  urls: z.array(z.string().trim().min(8).max(500)).min(1).max(6)
});

/** ok: se leyó contenido usable. thin: respondió pero sin texto suficiente
 *  (típico en x.com, que sirve un shell de JavaScript). failed: no se pudo leer. */
export const linkIngestStatusSchema = z.enum(["ok", "thin", "failed"]);

export const ingestedLinkSchema = topicSourceSchema.extend({
  status: linkIngestStatusSchema,
  note: z.string().trim().max(240).default("")
});

export type TopicSourceOrigin = z.infer<typeof topicSourceOriginSchema>;
export type TopicSource = z.infer<typeof topicSourceSchema>;
export type LinkIngestInput = z.infer<typeof linkIngestInputSchema>;
export type LinkIngestStatus = z.infer<typeof linkIngestStatusSchema>;
export type IngestedLink = z.infer<typeof ingestedLinkSchema>;
