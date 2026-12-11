import { z } from "zod";

export const seriesLessonSchema = z.object({
  position: z.number().int().min(1).max(40), title: z.string().trim().min(1).max(300),
  objective: z.string().max(400), covers: z.array(z.string().max(300)).max(6), prerequisite: z.string().max(200),
});
export const seriesCreateInputSchema = z.object({
  brandId: z.uuid(),
  series: z.object({
    title: z.string().trim().min(1).max(200), technology: z.string().trim().max(300),
    readingLevel: z.enum(["beginner", "general", "technical", "expert"]),
  }),
  lessons: z.array(seriesLessonSchema).min(1).max(40)
    .refine(lessons => lessons.every((lesson, index) => lesson.position === index + 1), "Las posiciones deben ser consecutivas, sin repeticiones."),
});
