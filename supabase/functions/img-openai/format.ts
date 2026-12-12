/**
 * Las imágenes viajan en WebP (5-10x más ligeras que PNG, con transparencia):
 * cada respuesta cuenta como tráfico de salida de Supabase. Si el modelo no acepta
 * WebP, se vuelve a PNG para el resto de la vida de la función.
 */
let webp = true;
export const LIGHT = () => webp ? { output_format: "webp", output_compression: 86 } : { output_format: "png" };
const formatRejected = (status: number, message: string) => status === 400 && /output_format|output_compression/i.test(message);
export function appendFormat(form: FormData) { for (const [k, v] of Object.entries(LIGHT())) form.append(k, String(v)); }
/** Envía, y si el proveedor rechaza WebP lo repite una vez en PNG. */
export async function sendWithFormat(send: () => Promise<Response>): Promise<Response> {
  const response = await send();
  if (!webp || response.ok) return response;
  const message = ((await response.clone().json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? "";
  if (!formatRejected(response.status, message)) return response;
  webp = false;
  return await send();
}

/** El tipo real sale de los bytes (WebP, PNG o JPEG), no de lo que se pidió. */
export function dataUrl(b64: string) {
  const mime = b64.startsWith("UklGR") ? "image/webp" : b64.startsWith("/9j/") ? "image/jpeg" : "image/png";
  return `data:${mime};base64,${b64}`;
}
