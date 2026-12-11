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
  | { operation: "edit"; image: string; prompt: string; transparent?: boolean; quality?: ImageQuality };

const TIMEOUT_MS = 180_000;

@Injectable({ providedIn: "root" })
export class OpenAiImagesService {
  constructor(private readonly supabase: SupabaseService) {}

  async generate(request: OpenAiImageRequest, signal?: AbortSignal): Promise<OpenAiImage> {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const { data, error } = await this.supabase.client.functions.invoke<OpenAiImage>("img-openai", { body: request, signal: combined });
    if (error) {
      if (timeout.aborted && !signal?.aborted) throw new Error("La imagen tardó demasiado. Reintenta.");
      const context = (error as { context?: Response }).context;
      const detail = context ? await context.json().catch(() => null) as { error?: { message?: string } } | null : null;
      throw new Error(detail?.error?.message ?? error.message ?? "No se pudo generar la imagen.");
    }
    if (!data || !/^data:image\/(png|jpeg|webp);base64,/.test(data.image)) throw new Error("OpenAI no devolvió una imagen válida.");
    return data;
  }
}
