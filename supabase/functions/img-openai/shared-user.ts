// Un solo usuario para todo Polyedro IMG: quien abre el estudio recibe una
// sesión de esta cuenta de la base de Polyedro, sin pantalla de login, y ve
// todo lo que los demás generaron. La cuenta no tiene contraseña: la sesión
// se emite aquí con la clave de servicio, que nunca sale de la función.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.110.0";

const EMAIL = Deno.env.get("POLYEDRO_IMG_SHARED_EMAIL") ?? "estudio@polyedro-img.invalid";

export async function sharedSession(admin: SupabaseClient) {
  const url = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const created = await admin.auth.admin.createUser({ email: EMAIL, email_confirm: true, user_metadata: { name: "Polyedro IMG", shared: true } });
  if (created.error && !/already|registered|exists/i.test(created.error.message)) throw new Error("No se pudo preparar el usuario del estudio: " + created.error.message);
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email: EMAIL });
  const hashed = link.data?.properties?.hashed_token;
  if (link.error || !hashed) throw new Error("No se pudo abrir la sesión del estudio.");
  const client = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.verifyOtp({ type: "email", token_hash: hashed });
  if (error || !data.session) throw new Error("No se pudo abrir la sesión del estudio.");
  return { access_token: data.session.access_token, refresh_token: data.session.refresh_token, expires_at: data.session.expires_at, user_id: data.session.user.id };
}
