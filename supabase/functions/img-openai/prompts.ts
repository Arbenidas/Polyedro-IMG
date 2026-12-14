// Taller de prompts: un admin puede cambiar los textos que guían a la IA sin tocar
// el código, y crear estilos propios que pasan a producción al publicarlos.
// Aquí solo se leen los cambios guardados (img_prompts) y estilos publicados
// (img_custom_styles); en pruebas del admin (`draft`), los borradores viven solo en
// esa petición y nunca afectan a otros usuarios. Un minuto de caché por instancia.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.110.0";

export type PromptOverrides = Record<string, string>;

export type CustomStyleDef = {
  id: string;
  label: string;
  detail: string;
  prompt: string;
  rules: string;
  published: boolean;
};

let overrides: PromptOverrides = {};
let customStyles: Record<string, CustomStyleDef> = {};
let loadedAt = 0;

export async function loadPrompts(admin: SupabaseClient | null, force = false) {
  if (!admin || (!force && Date.now() - loadedAt < 60_000)) return;
  const [pr, st] = await Promise.all([
    admin.from("img_prompts").select("key, body"),
    admin.from("img_custom_styles").select("id, label, detail, prompt, rules, published").eq("published", true),
  ]);
  if (!pr.error) overrides = Object.fromEntries((pr.data ?? []).map(row => [String(row.key), String(row.body)]));
  if (!st.error) {
    customStyles = Object.fromEntries((st.data ?? []).map(row => [String(row.id), {
      id: String(row.id),
      label: String(row.label ?? row.id),
      detail: String(row.detail ?? ""),
      prompt: String(row.prompt ?? ""),
      rules: String(row.rules ?? ""),
      published: Boolean(row.published),
    }]));
  }
  loadedAt = Date.now();
}

/** El texto vigente de un prompt: borrador de prueba > cambio de admin > original. */
export const p = (key: string, original: string, draft?: PromptOverrides) =>
  draft?.[key]?.trim() ? draft[key]! : overrides[key]?.trim() ? overrides[key]! : original;

/** Texto de un estilo propio publicado (si existe). */
export function publishedCustomStyle(id: string): string | null {
  const st = customStyles[id];
  if (!st || !st.prompt.trim()) return null;
  const rules = st.rules.trim() ? `\nREGLAS ESPECÍFICAS DEL ESTILO: ${st.rules.trim()}` : "";
  return `${st.label}: ${st.prompt.trim()}${rules}`;
}

export const promptOverrides = () => ({ ...overrides });

export type PromptDef = {
  key: string;
  group: string;
  label: string;
  detail: string;
  original: string;
  /** Tipo de prueba sugerida en el laboratorio del admin. */
  testMode?: "slide" | "plan" | "image";
  /** Imagen de referencia si corresponde a un estilo. */
  previewImage?: string;
};
