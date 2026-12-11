export type RuntimeConfig = {
  supabaseUrl: string;
  supabasePublishableKey: string;
  apiBaseUrl: string;
  coordinatedBackend?: boolean;
  backendRevision?: string;
  backend?: "primary";
  /** Salta el login. SOLO desarrollo local: lo escribe el generador de config
   *  cuando `POLYEDRO_LOCAL_NO_AUTH` está puesto y la compilación NO es de
   *  Netlify, y aquí se exige además que el navegador esté en localhost. Con
   *  las dos condiciones, un build publicado no puede quedarse sin puerta ni
   *  por accidente ni por un `.env` mal copiado. */
  devNoAuth: boolean;
  /** Composición con el motor de póster (experimental). Apagado por defecto:
   *  el resultado no superaba la plantilla base en legibilidad. Se enciende con
   *  `POLYEDRO_POSTER_LAYOUTS=true` para seguir probándolo. */
  posterLayouts: boolean;
  /** Camino "HTML primero": la IA maqueta cada lámina como HTML+CSS. En local se
   *  activa solo; en producción exige `POLYEDRO_HTML_SLIDES=true`. */
  htmlSlides: boolean;
  /** Requires a provisioned IAM-protected Cloud Tasks worker; off by default. */
  outputJobsEnabled: boolean;
  /** Quién dibuja las imágenes: «openai» (Edge Function img-openai en la misma Supabase) o «polyedro» (Gemini vía el API). */
  imageProvider: "openai" | "polyedro";
};

declare global {
  interface Window {
    __POLYEDRO_CONFIG__?: RuntimeConfig;
  }
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const onLocalhost = typeof location !== "undefined" && LOCAL_HOSTS.has(location.hostname);

// `ng serve` should work from a clean checkout without first generating an
// ignored runtime-config.js. Local defaults are deliberately limited to loopback;
// deployed builds still require explicit runtime configuration.
const config = window.__POLYEDRO_CONFIG__ ?? (onLocalhost ? {
  supabaseUrl: "http://127.0.0.1:54321",
  supabasePublishableKey: "sb_publishable_local_development_only",
  apiBaseUrl: "/api",
  devNoAuth: true,
  posterLayouts: false,
  htmlSlides: true,
  outputJobsEnabled: false,
  imageProvider: "openai"
} : undefined);
if (!config?.supabaseUrl || !config.supabasePublishableKey) {
  throw new Error("Polyedro runtime configuration is missing.");
}

export const runtimeConfig: RuntimeConfig = {
  supabaseUrl: config.supabaseUrl.replace(/\/+$/, ""),
  supabasePublishableKey: config.supabasePublishableKey,
  apiBaseUrl: (config.apiBaseUrl || "/api").replace(/\/+$/, ""),
  coordinatedBackend: config.coordinatedBackend === true,
  devNoAuth: config.devNoAuth === true && onLocalhost,
  posterLayouts: config.posterLayouts === true,
  htmlSlides: config.htmlSlides === true || (config.devNoAuth === true && onLocalhost),
  outputJobsEnabled: config.outputJobsEnabled === true,
  imageProvider: config.imageProvider === "polyedro" ? "polyedro" : "openai"
};
