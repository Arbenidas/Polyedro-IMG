import { Injectable } from "@angular/core";
import { SupabaseService } from "../../supabase.service";

/** Una cuenta vista desde el panel (función SQL img_admin_users, solo admin). */
export interface AdminUser {
  user_id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  provider: string;
  role: "member" | "admin";
  daily_images: number;
  daily_ideas: number;
  blocked: boolean;
  is_library: boolean;
  created_at: string;
  last_seen_at: string | null;
  images_today: number;
  ideas_today: number;
  images_30d: number;
  ideas_30d: number;
  pieces: number;
}

export interface UsageDay { day: string; images: number; ideas: number; people: number }

/** Un prompt del taller: el original vive en la función img-openai; `override` es el cambio del admin. */
export interface AdminPrompt {
  key: string;
  group: string;
  label: string;
  detail: string;
  original: string;
  override: string | null;
  testMode?: "slide" | "plan" | "image";
  previewImage?: string;
}

export interface PromptVersion { id: number; key: string; body: string | null; created_at: string }

/** Estilo propio creado desde el panel de admin (borrador → probar → producción). */
export interface CustomStyle {
  id: string;
  label: string;
  detail: string;
  prompt: string;
  rules: string;
  swatch: string;
  preview_url: string | null;
  profiles: string[];
  published: boolean;
  updated_at?: string;
}

export type TestQuality = "low" | "medium" | "high";

export interface AdminTestRequest {
  mode: "preview-prompt" | "plan" | "slide" | "image";
  idea?: string;
  styleId?: string;
  customStylePrompt?: string;
  slidePrompt?: string;
  imageKind?: string;
  technique?: string;
  format?: "single" | "carousel";
  approach?: "full-ai" | "editorial";
  quality?: TestQuality;
  styleLocked?: boolean;
  referenceImage?: string;
  draftOverrides?: Record<string, string>;
}

export interface AdminImageTestResult {
  mode: "slide" | "image";
  image: string;
  assembledPrompt: string;
  transparent?: boolean;
  model: string;
  quality: TestQuality;
  ms: number;
}

export interface AdminPlanTestResult {
  mode: "plan";
  systemPrompt: string;
  model: string;
  ms: number;
  piece: {
    title: string;
    hook: string;
    concept: string;
    imageStyle: string;
    colors?: Record<string, string>;
    slides: Array<{ heading?: string; intent?: string; background?: { type: string; prompt?: string }; layers?: unknown[] }>;
  };
}

export interface AdminPreviewPromptResult {
  mode: "preview-prompt";
  assembledPrompt: string;
  systemPrompt: string;
}

type QueryChain = {
  eq(k: string, v: unknown): QueryChain;
  order(c: string, o: { ascending: boolean }): QueryChain;
  limit(n: number): QueryChain;
} & PromiseLike<{ data: unknown; error: { message: string } | null }>;

type Rpc = { rpc(fn: string, args?: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }> };
type Table = {
  from(t: string): {
    select(c: string): QueryChain;
    upsert(row: Record<string, unknown>): PromiseLike<{ error: { message: string } | null }>;
    insert(row: Record<string, unknown>): PromiseLike<{ error: { message: string } | null }>;
    delete(): { eq(k: string, v: string): PromiseLike<{ error: { message: string } | null }> };
  };
};

/** Modo admin: usuarios y topes, uso, taller de prompts con laboratorio en vivo, estilos propios y biblioteca. */
@Injectable({ providedIn: "root" })
export class AdminService {
  constructor(private readonly supabase: SupabaseService) {}

  private get rpc() { return this.supabase.client as unknown as Rpc; }
  private get db() { return this.supabase.client as unknown as Table; }

  async users(): Promise<AdminUser[]> {
    const { data, error } = await this.rpc.rpc("img_admin_users");
    if (error) throw new Error(explain(error.message));
    return (data ?? []) as AdminUser[];
  }

  async setUser(user: Pick<AdminUser, "user_id" | "role" | "daily_images" | "daily_ideas" | "blocked">) {
    const { error } = await this.rpc.rpc("img_admin_set_user", {
      p_user: user.user_id, p_role: user.role, p_daily_images: user.daily_images, p_daily_ideas: user.daily_ideas, p_blocked: user.blocked,
    });
    if (error) throw new Error(explain(error.message));
  }

  async usage(days = 30): Promise<UsageDay[]> {
    const { data, error } = await this.rpc.rpc("img_admin_usage", { p_days: days });
    if (error) throw new Error(explain(error.message));
    return (data ?? []) as UsageDay[];
  }

  async prompts(): Promise<AdminPrompt[]> {
    const { data, error } = await this.supabase.client.functions.invoke<{ prompts: AdminPrompt[] }>("img-openai", { body: { operation: "prompts" } });
    if (error || !data) throw new Error("No se pudieron cargar los prompts. ¿Está desplegada la función img-openai?");
    return data.prompts;
  }

  async savePrompt(key: string, body: string) {
    const { error } = await this.db.from("img_prompts").upsert({ key, body });
    if (error) throw new Error(explain(error.message));
  }

  async resetPrompt(key: string) {
    const { error } = await this.db.from("img_prompts").delete().eq("key", key);
    if (error) throw new Error(explain(error.message));
  }

  async versions(key: string): Promise<PromptVersion[]> {
    const { data, error } = await this.db.from("img_prompt_versions").select("id,key,body,created_at").eq("key", key).order("created_at", { ascending: false }).limit(20);
    if (error) throw new Error("No se pudo leer el historial.");
    return (data ?? []) as PromptVersion[];
  }

  /** Todos los estilos propios (borradores y publicados), solo para el panel de admin. */
  async customStyles(): Promise<CustomStyle[]> {
    const { data, error } = await this.db.from("img_custom_styles").select("id,label,detail,prompt,rules,swatch,preview_url,profiles,published,updated_at").order("updated_at", { ascending: false });
    if (error) return [];
    return (data ?? []) as CustomStyle[];
  }

  /** Estilos propios publicados (visibles en Crear para todas las cuentas). */
  async publishedCustomStyles(): Promise<CustomStyle[]> {
    const { data, error } = await this.db.from("img_custom_styles").select("id,label,detail,prompt,rules,swatch,preview_url,profiles,published,updated_at").eq("published", true).order("updated_at", { ascending: false });
    if (error) return [];
    return (data ?? []) as CustomStyle[];
  }

  async saveCustomStyle(style: Omit<CustomStyle, "updated_at">) {
    const { error } = await this.db.from("img_custom_styles").upsert({
      id: style.id,
      label: style.label,
      detail: style.detail,
      prompt: style.prompt,
      rules: style.rules,
      swatch: style.swatch,
      preview_url: style.preview_url,
      profiles: style.profiles,
      published: style.published,
    });
    if (error) throw new Error(explain(error.message));
  }

  async deleteCustomStyle(id: string) {
    const { error } = await this.db.from("img_custom_styles").delete().eq("id", id);
    if (error) throw new Error(explain(error.message));
  }

  /** Laboratorio: inspecciona el prompt exacto ensamblado (gratis, sin llamar a OpenAI). */
  async previewPrompt(req: Omit<AdminTestRequest, "mode">): Promise<AdminPreviewPromptResult> {
    const { data, error } = await this.supabase.client.functions.invoke<AdminPreviewPromptResult>("img-openai", {
      body: { operation: "admin-test", mode: "preview-prompt", ...req },
    });
    if (error || !data) throw new Error(await functionError(error, "No se pudo armar la vista previa del prompt."));
    return data;
  }

  /** Laboratorio: genera una imagen real de prueba (lámina o recorte) usando borradores sin tocar producción. */
  async testImageOrSlide(req: AdminTestRequest & { mode: "slide" | "image" }): Promise<AdminImageTestResult> {
    const { data, error } = await this.supabase.client.functions.invoke<AdminImageTestResult>("img-openai", {
      body: { operation: "admin-test", ...req },
    });
    if (error || !data) throw new Error(await functionError(error, "No se pudo generar la prueba."));
    return data;
  }

  /** Laboratorio: prueba la dirección de arte (solo texto/JSON, sin gastar imagen) y hace polling hasta terminar. */
  async testPlan(req: Omit<AdminTestRequest, "mode">): Promise<AdminPlanTestResult> {
    const startedAt = Date.now();
    const { data: start, error } = await this.supabase.client.functions.invoke<{ job: string; model: string; systemPrompt: string; approach: string; format: string }>("img-openai", {
      body: { operation: "admin-test", mode: "plan", ...req },
    });
    if (error || !start?.job) throw new Error(await functionError(error, "No se pudo lanzar la prueba del plan."));
    for (let i = 0; i < 60; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const { data: poll, error: pollErr } = await this.supabase.client.functions.invoke<{ status: "running" | "done"; result?: AdminPlanTestResult["piece"] }>("img-openai", {
        body: { operation: "job", job: start.job, step: "direct", approach: start.approach, format: start.format },
      });
      if (pollErr) throw new Error(await functionError(pollErr, "Error consultando la prueba del plan."));
      if (poll?.status === "done" && poll.result) {
        return { mode: "plan", systemPrompt: start.systemPrompt, model: start.model, ms: Date.now() - startedAt, piece: poll.result };
      }
    }
    throw new Error("La prueba tardó demasiado. Inténtalo de nuevo.");
  }

  /** Piezas de la biblioteca que un admin ocultó (las demás cuentas no las ven). */
  async hiddenLibrary(): Promise<Set<string>> {
    const { data } = await this.db.from("img_library_hidden").select("output_id");
    return new Set(((data ?? []) as Array<{ output_id: string }>).map(row => row.output_id));
  }

  async setHidden(outputId: string, hidden: boolean) {
    const { error } = hidden
      ? await this.db.from("img_library_hidden").insert({ output_id: outputId })
      : await this.db.from("img_library_hidden").delete().eq("output_id", outputId);
    if (error) throw new Error(explain(error.message));
  }

  /** Copia una pieza propia (y sus imágenes) a la biblioteca pública. */
  async publish(outputId: string): Promise<{ id: string; images: number }> {
    const { data, error } = await this.supabase.client.functions.invoke<{ id: string; images: number }>("img-r2", { body: { action: "publish", outputId } });
    if (error || !data) throw new Error("No se pudo publicar en la biblioteca.");
    return data;
  }
}

async function functionError(error: unknown, fallback: string): Promise<string> {
  const ctx = (error as { context?: Response } | null)?.context;
  if (ctx && typeof ctx.json === "function") {
    const body = await ctx.clone().json().catch(() => null) as { error?: { message?: string } } | null;
    if (body?.error?.message) return body.error.message;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}

function explain(message: string) {
  if (/img_forbidden|permission|row-level/i.test(message)) return "Solo un admin puede hacer esto.";
  if (/img_self_lockout/.test(message)) return "No puedes quitarte el rol de admin ni bloquearte a ti.";
  if (/img_invalid_limit/.test(message)) return "Los topes van de 0 a 1000.";
  if (/img_custom_styles_id_check/i.test(message)) return "El identificador debe usar solo minúsculas, números y guiones (2–49 caracteres).";
  return "No se pudo guardar. Inténtalo de nuevo.";
}
