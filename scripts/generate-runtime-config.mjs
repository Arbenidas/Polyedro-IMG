// Escribe apps/web/public/runtime-config.js desde el .env (misma Supabase que polyedro-editorial).
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

if (existsSync(".env")) process.loadEnvFile(".env");
const env = process.env;
// Un build publicado (Netlify o GitHub Actions) nunca cae a valores locales ni salta el login.
const local = !env.NETLIFY && !env.CONTEXT && !env.CI && env.POLYEDRO_PUBLIC_BUILD !== "true";
const config = {
  supabaseUrl: env.SUPABASE_URL || (local ? "http://127.0.0.1:54321" : ""),
  supabasePublishableKey: env.SUPABASE_PUBLISHABLE_KEY || (local ? "sb_publishable_local_development_only" : ""),
  apiBaseUrl: env.POLYEDRO_API_URL || "/api",
  devNoAuth: local && env.POLYEDRO_LOCAL_NO_AUTH === "true",
  posterLayouts: false,
  htmlSlides: false,
  outputJobsEnabled: env.POLYEDRO_OUTPUT_JOBS === "true",
  imageProvider: env.POLYEDRO_IMG_PROVIDER === "polyedro" ? "polyedro" : "openai",
};
if (!config.supabaseUrl || !config.supabasePublishableKey) throw new Error("Faltan SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY.");
if (!local && (!config.supabaseUrl.startsWith("https://") || config.supabasePublishableKey.startsWith("sb_secret_"))) throw new Error("Un build publicado necesita la URL HTTPS de Supabase y su clave publicable (nunca la secreta).");
const target = resolve("apps/web/public/runtime-config.js");
await mkdir(dirname(target), { recursive: true });
await writeFile(target, `window.__POLYEDRO_CONFIG__ = Object.freeze(${JSON.stringify(config, null, 2)});\n`, "utf8");
console.log(`Generated ${target} (imágenes: ${config.imageProvider}${config.devNoAuth ? ", sin login local" : ""})`);
