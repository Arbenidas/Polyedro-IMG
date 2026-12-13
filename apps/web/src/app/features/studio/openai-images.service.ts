import { isQuotaError, MAINTENANCE_MESSAGE } from "../../core/maintenance";
import { Injectable } from "@angular/core";
import type { LocalVisualPrompt } from "@polyedro/contracts";
import { SupabaseService } from "../../supabase.service";

export type OpenAiImage = { image: string; model: string; provider: "openai"; transparent: boolean };
export type ImageQuality = "low" | "medium" | "high";

/** Petición de la Edge Function `img-openai`. La clave de OpenAI nunca llega al navegador. */
export type OpenAiImageRequest =
  | { operation: "image"; description: string; prompt: LocalVisualPrompt; mode: "object" | "illustration"; aspectRatio?: number; quality?: ImageQuality }
  | { operation: "carousel-art"; role: "plate" | "object" | "slot"; kind: string; prompt: string; treatment?: string; palette?: string; width?: number; height?: number; quality?: ImageQuality }
  | { operation: "creative"; prompt: string; style?: string; palette?: string[]; aspectRatio?: number; transparent?: boolean; quality?: ImageQuality }
  | { operation: "full-slide"; prompt: string; style?: string; palette?: string[]; referenceImage?: string; referenceKind?: "cover" | "style"; contentImages?: string[]; styleLocked?: boolean; slideIndex?: number; slideCount?: number; quality?: ImageQuality }
  | { operation: "edit"; image: string; prompt: string; transparent?: boolean; quality?: ImageQuality };

const TIMEOUT_MS = 180_000;

@Injectable({ providedIn: "root" })
export class OpenAiImagesService {
  constructor(private readonly supabase: SupabaseService) {}

  async generate(request: OpenAiImageRequest, signal?: AbortSignal): Promise<OpenAiImage> {
    const data = await this.invoke<OpenAiImage>(request, signal);
    if (!/^data:image\/(png|jpeg|webp);base64,/.test(data.image ?? "")) throw new Error("OpenAI no devolvió una imagen válida.");
    return data;
  }

  /** Llama a la Edge Function con la sesión compartida y devuelve su JSON o un error legible. */
  async invoke<T>(body: object, signal?: AbortSignal, timeoutMs = TIMEOUT_MS): Promise<T> {
    const timeout = AbortSignal.timeout(timeoutMs);
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const { data, error } = await this.supabase.client.functions.invoke<T>("img-openai", { body, signal: combined });
    if (error) {
      if (timeout.aborted && !signal?.aborted) throw new Error("OpenAI tardó demasiado. Reintenta.");
      if (signal?.aborted) throw new DOMException("Cancelado", "AbortError");
      const context = (error as { context?: Response }).context;
      const detail = context ? await context.json().catch(() => null) as { error?: { message?: string; code?: string } } | null : null;
      const status = context?.status ?? 0;
      if (!detail && (status === 546 || status === 504 || status >= 500)) throw new Error("El servidor tardó demasiado en responder. Reintenta.");
      if (status === 429 && (detail?.error?.code === "daily_limit" || isQuotaError(detail?.error?.message))) throw new Error(MAINTENANCE_MESSAGE);
      throw new Error(detail?.error?.message ?? error.message ?? "No se pudo completar la petición.");
    }
    if (!data) throw new Error("La función no devolvió datos.");
    return data;
  }
}
