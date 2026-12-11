// Tope diario de gasto (sin login, el sitio es público). Lleva la cuenta del
// día en un JSON de Storage: es aproximado si llegan dos peticiones a la vez,
// suficiente para no vaciar el crédito de OpenAI.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.110.0";

const BUCKET = "polyedro-img-usage";
const DAILY_IMAGES = Number(Deno.env.get("POLYEDRO_IMG_DAILY_IMAGES") ?? "1000");
const VISITOR_IMAGES = Number(Deno.env.get("POLYEDRO_IMG_VISITOR_IMAGES") ?? "500");
const DAILY_IDEAS = Number(Deno.env.get("POLYEDRO_IMG_DAILY_IDEAS") ?? "500");
const VISITOR_IDEAS = Number(Deno.env.get("POLYEDRO_IMG_VISITOR_IDEAS") ?? "250");

type Usage = { date: string; images: number; ideas: number; visitors: Record<string, { images: number; ideas: number }> };
export type Kind = "images" | "ideas";

export class BudgetError extends Error {}

async function visitorId(request: Request): Promise<string> {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("polyedro-img:" + ip));
  return [...new Uint8Array(digest)].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function read(admin: SupabaseClient, path: string, date: string): Promise<Usage> {
  const { data } = await admin.storage.from(BUCKET).download(path);
  if (data) { try { const usage = JSON.parse(await data.text()) as Usage; if (usage.date === date) return usage; } catch { /* nuevo día */ } }
  return { date, images: 0, ideas: 0, visitors: {} };
}

/** Comprueba y reserva una unidad; lanza BudgetError si se alcanzó el tope. */
export async function reserve(admin: SupabaseClient, request: Request, kind: Kind): Promise<Usage> {
  const date = new Date().toISOString().slice(0, 10);
  const path = `${date}.json`;
  await admin.storage.createBucket(BUCKET, { public: false }).catch(() => undefined);
  const usage = await read(admin, path, date);
  const visitor = await visitorId(request);
  const mine = usage.visitors[visitor] ?? { images: 0, ideas: 0 };
  const [total, personal] = kind === "images" ? [DAILY_IMAGES, VISITOR_IMAGES] : [DAILY_IDEAS, VISITOR_IDEAS];
  if (usage[kind] >= total) throw new BudgetError(`Se alcanzó el tope diario del estudio (${total} ${kind === "images" ? "imágenes" : "ideas"}). Vuelve mañana.`);
  if (mine[kind] >= personal) throw new BudgetError(`Llegaste a tu tope de hoy (${personal} ${kind === "images" ? "imágenes" : "ideas"}). Vuelve mañana.`);
  usage[kind] += 1;
  mine[kind] += 1;
  usage.visitors[visitor] = mine;
  await admin.storage.from(BUCKET).upload(path, new Blob([JSON.stringify(usage)], { type: "application/json" }), { upsert: true, contentType: "application/json" });
  return usage;
}

export async function today(admin: SupabaseClient) {
  const date = new Date().toISOString().slice(0, 10);
  const usage = await read(admin, `${date}.json`, date);
  return { date, images: usage.images, ideas: usage.ideas, limits: { images: DAILY_IMAGES, ideas: DAILY_IDEAS } };
}
