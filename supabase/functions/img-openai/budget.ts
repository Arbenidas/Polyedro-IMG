// Topes de gasto. Cada cuenta tiene su tope diario (tabla img_profiles, reserva atómica
// con la función SQL img_reserve) y además hay un tope global del estudio, que se lleva
// en un JSON de Storage: es aproximado si llegan dos peticiones a la vez, suficiente
// para no vaciar el crédito de OpenAI.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.110.0";

const BUCKET = "polyedro-img-usage";
const DAILY_IMAGES = Number(Deno.env.get("POLYEDRO_IMG_DAILY_IMAGES") ?? "1000");
const DAILY_IDEAS = Number(Deno.env.get("POLYEDRO_IMG_DAILY_IDEAS") ?? "500");

type Usage = { date: string; images: number; ideas: number };
export type Kind = "images" | "ideas";

export class BudgetError extends Error {}
/** Error con estado HTTP propio (cuenta bloqueada o de biblioteca). */
export class AccountError extends Error { constructor(readonly status: number, readonly code: string, message: string) { super(message); } }

/** Lo que ve la persona cuando se agota el tope global: mantenimiento, sin hablar de cuotas. */
const MAINTENANCE = "El servicio de imágenes está en mantenimiento. Vuelve a intentarlo en unas horas.";

async function read(admin: SupabaseClient, path: string, date: string): Promise<Usage> {
  const { data } = await admin.storage.from(BUCKET).download(path);
  if (data) { try { const usage = JSON.parse(await data.text()) as Usage; if (usage.date === date) return { date, images: usage.images ?? 0, ideas: usage.ideas ?? 0 }; } catch { /* nuevo día */ } }
  return { date, images: 0, ideas: 0 };
}

/** Las cuentas de biblioteca (la antigua cuenta compartida) ya no generan: cada uno entra con la suya. */
async function assertPersonal(admin: SupabaseClient, user: string) {
  const { data } = await admin.from("img_library_owners").select("owner_id").eq("owner_id", user).maybeSingle();
  if (data) throw new AccountError(401, "account_required", "Polyedro IMG ahora usa cuentas: entra con la tuya para crear.");
}

/** Comprueba y reserva una unidad para la cuenta; lanza BudgetError si se alcanzó un tope. */
export async function reserve(admin: SupabaseClient, user: string, kind: Kind): Promise<number> {
  if (user === "local") return Infinity; // modo local sin cuentas (POLYEDRO_IMG_ALLOW_ANONYMOUS)
  await assertPersonal(admin, user);
  const date = new Date().toISOString().slice(0, 10);
  const path = `${date}.json`;
  await admin.storage.createBucket(BUCKET, { public: false }).catch(() => undefined);
  const usage = await read(admin, path, date);
  if (usage[kind] >= (kind === "images" ? DAILY_IMAGES : DAILY_IDEAS)) throw new BudgetError(MAINTENANCE);

  const { data, error } = await admin.rpc("img_reserve", { p_user: user, p_kind: kind });
  if (error) {
    if (error.message.includes("img_blocked")) throw new AccountError(403, "blocked", "Esta cuenta está pausada. Escríbenos si crees que es un error.");
    if (error.message.includes("img_daily_limit")) {
      throw new BudgetError(kind === "images"
        ? "Llegaste al tope de imágenes de hoy. Mañana se renueva."
        : "Llegaste al tope de ideas de hoy. Mañana se renueva.");
    }
    throw new Error("No se pudo comprobar el cupo: " + error.message);
  }

  usage[kind] += 1;
  await admin.storage.from(BUCKET).upload(path, new Blob([JSON.stringify(usage)], { type: "application/json" }), { upsert: true, contentType: "application/json" });
  return Number(data);
}

/** Uso de hoy de la cuenta: lo gastado, su tope y lo que le queda (también limitado por el global). */
export async function today(admin: SupabaseClient, user: string) {
  const date = new Date().toISOString().slice(0, 10);
  if (user === "local") return { date, images: 0, ideas: 0, limits: { images: DAILY_IMAGES, ideas: DAILY_IDEAS }, left: { images: DAILY_IMAGES, ideas: DAILY_IDEAS } };
  const [global, profile, mine] = await Promise.all([
    read(admin, `${date}.json`, date),
    admin.from("img_profiles").select("daily_images,daily_ideas,blocked").eq("user_id", user).maybeSingle(),
    admin.from("img_usage").select("images,ideas").eq("user_id", user).eq("day", date).maybeSingle(),
  ]);
  const limits = { images: profile.data?.daily_images ?? 12, ideas: profile.data?.daily_ideas ?? 20 };
  const used = { images: mine.data?.images ?? 0, ideas: mine.data?.ideas ?? 0 };
  const left = (kind: Kind) => profile.data?.blocked ? 0 : Math.max(0, Math.min(limits[kind] - used[kind], (kind === "images" ? DAILY_IMAGES : DAILY_IDEAS) - global[kind]));
  return { date, images: used.images, ideas: used.ideas, limits, left: { images: left("images"), ideas: left("ideas") } };
}
