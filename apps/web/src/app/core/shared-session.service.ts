import { Injectable } from "@angular/core";
import { SupabaseService } from "../supabase.service";
import { runtimeConfig } from "./runtime-config";

/**
 * Polyedro IMG no tiene login: todo el que entra usa la misma cuenta de la
 * base de Polyedro y ve lo que generan los demás. La Edge Function emite la
 * sesión de esa cuenta; aquí solo se pide una vez y se guarda en el navegador.
 */
@Injectable({ providedIn: "root" })
export class SharedSessionService {
  private pending?: Promise<void>;

  constructor(private readonly supabase: SupabaseService) {}

  ensure(): Promise<void> {
    if (runtimeConfig.devNoAuth) return Promise.resolve();
    this.pending ??= this.open().finally(() => { this.pending = undefined; });
    return this.pending;
  }

  private async open() {
    const auth = this.supabase.client.auth;
    const { data } = await auth.getSession();
    if (data.session) {
      const { data: user, error } = await auth.getUser();
      if (!error && user.user) return;
      await auth.signOut({ scope: "local" }).catch(() => undefined);
    }
    const response = await fetch(`${runtimeConfig.supabaseUrl}/functions/v1/img-openai`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: runtimeConfig.supabasePublishableKey },
      body: JSON.stringify({ operation: "session" }),
    });
    const body = await response.json().catch(() => null) as { access_token?: string; refresh_token?: string; error?: { message?: string } } | null;
    if (!response.ok || !body?.access_token || !body.refresh_token) throw new Error(body?.error?.message ?? "No se pudo abrir el estudio.");
    const { error } = await auth.setSession({ access_token: body.access_token, refresh_token: body.refresh_token });
    if (error) throw error;
  }
}
