// Cliente de la función img-openai desplegada (usuario compartido del estudio).
import fs from "node:fs";
const env = Object.fromEntries(fs.readFileSync(new URL("../../.env", import.meta.url), "utf8").split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const FN = `${env.SUPABASE_URL}/functions/v1/img-openai`;
const base = { "Content-Type": "application/json", apikey: env.SUPABASE_PUBLISHABLE_KEY, Origin: "http://localhost:3002" };
let tokenP = null;
async function call(body, auth = true) {
  const token = auth ? await (tokenP ??= call({ operation: "session" }, false).then(j => j.access_token)) : null;
  const r = await fetch(FN, { method: "POST", headers: { ...base, Authorization: `Bearer ${auth ? token : env.SUPABASE_PUBLISHABLE_KEY}` }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(`${r.status} ${j.error?.code}: ${j.error?.message}`);
  return j;
}
export const usage = () => call({ operation: "usage" });
/** Genera y guarda un PNG. opts: { prompt, style, transparent, aspectRatio } */
export async function creative(out, opts) {
  const j = await call({ operation: "creative", aspectRatio: 0.8, ...opts });
  fs.writeFileSync(out, Buffer.from(j.image.split(",")[1], "base64"));
  return { out, model: j.model };
}
if (process.argv[2] === "usage") console.log(await usage());
/** Cualquier operación de la función; guarda el PNG. */
export async function gen(out, body) {
  const j = await call(body);
  fs.writeFileSync(out, Buffer.from(j.image.split(",")[1], "base64"));
  return { out, model: j.model, transparent: j.transparent };
}
