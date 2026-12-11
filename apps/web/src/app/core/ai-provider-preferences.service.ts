import { Injectable, signal } from "@angular/core";
import type { AiProvider } from "../editorial.models";
import { SupabaseService } from "../supabase.service";

export type AiProviderPreferences = {
  generation: AiProvider;
  radar: AiProvider;
};

export const DEFAULT_AI_PROVIDER_PREFERENCES: AiProviderPreferences = {
  generation: "gemini",
  radar: "gemini",
};

@Injectable({ providedIn: "root" })
export class AiProviderPreferencesService {
  readonly generation = signal<AiProvider>(DEFAULT_AI_PROVIDER_PREFERENCES.generation);
  readonly radar = signal<AiProvider>(DEFAULT_AI_PROVIDER_PREFERENCES.radar);
  readonly loadedBrandId = signal("");
  private requestGeneration = 0;

  constructor(private readonly supabase: SupabaseService) {}

  async load(brandId: string, force = false): Promise<AiProviderPreferences> {
    if (!force && this.loadedBrandId() === brandId) return this.snapshot();
    const requestGeneration = ++this.requestGeneration;
    if (this.loadedBrandId() !== brandId) {
      this.generation.set(DEFAULT_AI_PROVIDER_PREFERENCES.generation);
      this.radar.set(DEFAULT_AI_PROVIDER_PREFERENCES.radar);
      this.loadedBrandId.set("");
    }
    const { data, error } = await this.supabase.client
      .from("editorial_brands")
      .select("generation_provider,radar_provider")
      .eq("id", brandId)
      .single();
    if (error || !data) throw error ?? new Error("No se encontró la marca.");
    this.assertCurrent(requestGeneration);
    const preferences = {
      generation: normalizeAiProvider(data.generation_provider),
      radar: normalizeAiProvider(data.radar_provider),
    };
    this.apply(brandId, preferences);
    return preferences;
  }

  async save(brandId: string, preferences: AiProviderPreferences): Promise<AiProviderPreferences> {
    const requestGeneration = ++this.requestGeneration;
    const next = {
      generation: normalizeAiProvider(preferences.generation),
      radar: normalizeAiProvider(preferences.radar),
    };
    const { data, error } = await this.supabase.client
      .from("editorial_brands")
      .update({
        generation_provider: next.generation,
        radar_provider: next.radar,
      })
      .eq("id", brandId)
      .select("generation_provider,radar_provider")
      .single();
    if (error || !data) throw error ?? new Error("No se pudo guardar la configuración.");
    this.assertCurrent(requestGeneration);
    const saved = {
      generation: normalizeAiProvider(data.generation_provider),
      radar: normalizeAiProvider(data.radar_provider),
    };
    this.apply(brandId, saved);
    return saved;
  }

  snapshot(): AiProviderPreferences {
    return { generation: this.generation(), radar: this.radar() };
  }

  clear() {
    this.requestGeneration++;
    this.generation.set(DEFAULT_AI_PROVIDER_PREFERENCES.generation);
    this.radar.set(DEFAULT_AI_PROVIDER_PREFERENCES.radar);
    this.loadedBrandId.set("");
  }

  private apply(brandId: string, preferences: AiProviderPreferences) {
    this.generation.set(preferences.generation);
    this.radar.set(preferences.radar);
    this.loadedBrandId.set(brandId);
  }

  private assertCurrent(requestGeneration: number) {
    if (requestGeneration !== this.requestGeneration) {
      throw new DOMException("La sesión o el espacio editorial cambió durante la operación.", "AbortError");
    }
  }
}

export function normalizeAiProvider(value: unknown): AiProvider {
  return value === "deepseek" || value === "auto" ? value : "gemini";
}
