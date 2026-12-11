import { Injectable } from "@angular/core";
import type { Database } from "@polyedro/contracts/database";
import type { User } from "@supabase/supabase-js";
import { LOCAL_BRAND } from "./editorial-presets";
import type { EditorialBrand } from "./editorial.models";
import { SupabaseService } from "./supabase.service";

@Injectable({ providedIn: "root" })
export class EditorialService {
  constructor(private readonly supabase: SupabaseService) {}

  async currentUser(): Promise<User | null> {
    const { data, error } = await this.supabase.client.auth.getUser();
    if (error) return null;
    return data.user;
  }

  signIn(email: string, password: string) {
    return this.supabase.client.auth.signInWithPassword({ email, password });
  }

  signUp(email: string, password: string) {
    // Public signup never supplies roles or administrative metadata.
    return this.supabase.client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: new URL("/", window.location.origin).href }
    });
  }

  async signOut() {
    await this.supabase.client.auth.signOut();
  }

  async ownedBrands(): Promise<EditorialBrand[]> {
    const user = await this.currentUser();
    if (!user || user.is_anonymous) return [];
    const { data, error } = await this.supabase.client.from("editorial_brands").select("*")
      .eq("owner_id", user.id).order("created_at", { ascending: true });
    if (error) throw error;
    const current = await this.currentUser();
    if (current?.id !== user.id) throw new DOMException("La sesión cambió mientras cargaba los espacios.", "AbortError");
    return (data ?? []).map(row => this.toBrand(row));
  }

  async ownsBrand(id: string): Promise<boolean> {
    const user = await this.currentUser();
    if (!user || user.is_anonymous) return false;
    const { data, error } = await this.supabase.client.from("editorial_brands").select("id,owner_id")
      .eq("id", id).maybeSingle();
    if (error) throw error;
    return data?.owner_id === user.id;
  }

  async preferredBrand(): Promise<EditorialBrand> {
    const user = await this.currentUser();
    if (!user || user.is_anonymous) throw new Error("Inicia sesión para abrir el espacio editorial.");
    const brands = await this.ownedBrands();
    let lastId = "";
    try { lastId = localStorage.getItem("polyedro-last-brand:" + user.id) ?? ""; } catch {}
    return brands.find(brand => brand.id === lastId)
      ?? brands.find(brand => brand.name === LOCAL_BRAND.name)
      ?? brands[0]
      ?? this.ensureDefaultBrand();
  }

  rememberBrand(id: string) {
    void this.currentUser().then(user => {
      if (!user || user.is_anonymous) return;
      try { localStorage.setItem("polyedro-last-brand:" + user.id, id); } catch {}
    });
  }

  async ensureDefaultBrand(): Promise<EditorialBrand> {
    const user = await this.currentUser();
    if (!user) throw new Error("Inicia sesión para abrir el espacio editorial.");

    const { data, error } = await this.supabase.client
      .from("editorial_brands")
      .upsert({
        owner_id: user.id,
        slug: "arbe-blog",
        name: LOCAL_BRAND.name,
        description: LOCAL_BRAND.description,
        voice: LOCAL_BRAND.voice ?? {},
        palette: LOCAL_BRAND.palette,
        pillars: LOCAL_BRAND.pillars ?? [],
        anti_patterns: LOCAL_BRAND.antiPatterns ?? [],
        reference_sources: LOCAL_BRAND.references ?? [],
        status: "approved"
      }, { onConflict: "owner_id,slug", ignoreDuplicates: true })
      .select()
      .single();

    if (error) {
      const existing = await this.supabase.client
        .from("editorial_brands")
        .select("*")
        .eq("owner_id", user.id)
        .eq("slug", "arbe-blog")
        .single();
      if (existing.error || !existing.data) throw error;
      return this.toBrand(existing.data);
    }
    return this.toBrand(data);
  }

  private toBrand(row: Database["public"]["Tables"]["editorial_brands"]["Row"]): EditorialBrand {
    return {
      id: row.id,
      user_id: row.owner_id,
      name: row.name,
      description: row.description,
      palette: row.palette,
      status: row.status as EditorialBrand["status"],
      created_at: row.created_at,
      generationProvider: row.generation_provider as EditorialBrand["generationProvider"],
      radarProvider: row.radar_provider as EditorialBrand["radarProvider"],
      voice: row.voice as EditorialBrand["voice"],
      pillars: row.pillars as EditorialBrand["pillars"],
      antiPatterns: row.anti_patterns,
      references: row.reference_sources
    };
  }
}
