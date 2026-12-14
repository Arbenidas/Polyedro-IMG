import { Injectable, computed, signal } from "@angular/core";
import type { Session } from "@supabase/supabase-js";
import { SupabaseService } from "../supabase.service";
import { runtimeConfig } from "./runtime-config";

/** Perfil de Polyedro IMG (tabla img_profiles): rol y tope diario de la cuenta. */
export interface AccountProfile {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  role: "member" | "admin";
  daily_images: number;
  daily_ideas: number;
  blocked: boolean;
}

/** La antigua cuenta compartida: hoy es la biblioteca pública y nadie entra con ella. */
const LIBRARY_EMAIL = "estudio@polyedro-img.invalid";

/**
 * Cuentas de Polyedro IMG: cada persona entra con Google o con correo y contraseña,
 * tiene su galería y su tope diario. Lo creado con la cuenta compartida de antes es
 * la biblioteca pública (solo lectura).
 */
@Injectable({ providedIn: "root" })
export class AccountService {
  readonly profile = signal<AccountProfile | null>(null);
  readonly email = signal<string | null>(null);
  readonly isAdmin = computed(() => this.profile()?.role === "admin");
  private pending?: Promise<boolean>;

  constructor(private readonly supabase: SupabaseService) {}

  /** ¿Hay una sesión personal válida? Carga el perfil la primera vez. */
  ensure(): Promise<boolean> {
    if (runtimeConfig.devNoAuth) return Promise.resolve(true);
    this.pending ??= this.check().finally(() => { this.pending = undefined; });
    return this.pending;
  }

  private async check(): Promise<boolean> {
    const auth = this.supabase.client.auth;
    const { data } = await auth.getSession();
    const session = data.session;
    if (!session?.user || session.user.is_anonymous) return this.clear();
    // Una sesión de la antigua cuenta compartida no vale: se cierra y se pide entrar.
    if (session.user.email === LIBRARY_EMAIL) {
      await auth.signOut({ scope: "local" }).catch(() => undefined);
      return this.clear();
    }
    this.email.set(session.user.email ?? null);
    if (!this.profile() || this.profile()!.user_id !== session.user.id) await this.loadProfile(session);
    return true;
  }

  private async loadProfile(session: Session) {
    const { data, error } = await (this.supabase.client as unknown as RpcClient).rpc("img_profile_ensure");
    if (error || !data) {
      // Sin perfil la cuenta funciona igual (el tope lo aplica la función); solo se pierde el rol.
      this.profile.set({ user_id: session.user.id, display_name: null, avatar_url: null, role: "member", daily_images: 0, daily_ideas: 0, blocked: false });
      return;
    }
    this.profile.set(data as AccountProfile);
  }

  private clear() {
    this.profile.set(null);
    this.email.set(null);
    return false;
  }

  /** Los enlaces del correo (confirmar cuenta, nueva contraseña) vuelven a /entrar. */
  private returnUrl(params: Record<string, string> = {}) {
    const url = new URL("/entrar", window.location.origin);
    for (const [key, value] of Object.entries(params)) if (value) url.searchParams.set(key, value);
    return url.toString();
  }

  /** ¿Está activado Google en Supabase? (Auth → Providers). Sin él, el botón avisa en vez de llevar a un error. */
  async googleEnabled(): Promise<boolean> {
    try {
      const res = await fetch(`${runtimeConfig.supabaseUrl}/auth/v1/settings`, { headers: { apikey: runtimeConfig.supabasePublishableKey } });
      const settings = await res.json() as { external?: { google?: boolean } };
      return settings.external?.google === true;
    } catch {
      return true; // si no se puede comprobar, se intenta igualmente
    }
  }

  async signInWithGoogle(next = "") {
    if (!(await this.googleEnabled())) throw new Error("provider is not enabled");
    const { error } = await this.supabase.client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: this.returnUrl({ next }), queryParams: { prompt: "select_account" } },
    });
    if (error) throw error;
  }

  async signIn(email: string, password: string) {
    const { error } = await this.supabase.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    this.pending = undefined;
  }

  /** Crea la cuenta. Devuelve true si ya hay sesión; false si Supabase pide confirmar el correo antes. */
  async signUp(email: string, password: string, next = ""): Promise<boolean> {
    const { data, error } = await this.supabase.client.auth.signUp({
      email, password, options: { emailRedirectTo: this.returnUrl({ next }) },
    });
    if (error) throw error;
    // Si el correo ya existía, Supabase no lo dice (para no revelar cuentas): no hay identidades.
    if (data.user && !data.user.identities?.length) throw new Error("already registered");
    return Boolean(data.session);
  }

  async sendPasswordReset(email: string) {
    const { error } = await this.supabase.client.auth.resetPasswordForEmail(email, { redirectTo: this.returnUrl({ modo: "nueva" }) });
    if (error) throw error;
  }

  async updatePassword(password: string) {
    const { error } = await this.supabase.client.auth.updateUser({ password });
    if (error) throw error;
  }

  async signOut() {
    await this.supabase.client.auth.signOut();
    this.clear();
  }
}

type RpcClient = { rpc(name: string, args?: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }> };
