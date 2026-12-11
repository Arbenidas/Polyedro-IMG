import { z } from "zod";
import catalog from "./module-catalog.json";

export const moduleStateSchema = z.enum(["ACTIVE", "MAINTENANCE", "DISABLED"]);
export type ModuleState = z.infer<typeof moduleStateSchema>;
const definitionSchema = z.object({
  code: z.string().regex(/^[a-z_]+$/), section: z.string(), name: z.string(),
  description: z.string(), stage: z.enum(["planned", "preview", "connected"]), next: z.string(), impact: z.string(),
});
export const MODULE_CATALOG = z.object({
  sections: z.array(z.object({ code: z.string(), name: z.string(), description: z.string() })),
  modules: z.array(definitionSchema),
}).parse(catalog);
export type ModuleDefinition = z.infer<typeof definitionSchema>;
export const moduleSnapshotSchema = z.object({
  mode: z.enum(["local", "global", "unconfigured"]), canManage: z.boolean(),
  modules: z.array(z.object({
    code: z.string(), state: moduleStateSchema, version: z.number().int().positive(),
    updated_at: z.string(),
  })),
});
export type ModuleSnapshot = z.infer<typeof moduleSnapshotSchema>;
export const moduleChangeSchema = z.object({
  state: moduleStateSchema, version: z.number().int().positive(), reason: z.string().trim().min(5).max(500),
});
