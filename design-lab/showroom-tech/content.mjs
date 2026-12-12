// node design-lab/showroom-tech/content.mjs [--only=slug]
// Investiga temas de tecnología con GPT (img-openai · research con búsqueda web) y guarda
// el contenido estructurado de cada pieza (carrusel de 6 o lámina individual) en content/<slug>.json.
import fs from "node:fs";
import path from "node:path";
import { call, sleep } from "./api.mjs";

export const TOPICS = [
  // carruseles
  { slug: "angular-signals", formato: "carrusel", tema: "Angular Signals: cómo cambian la reactividad frente a RxJS y Zone.js (signal, computed, effect, zoneless)" },
  { slug: "flutter-arquitectura", formato: "carrusel", tema: "Flutter: arquitectura por capas (presentation / domain / data) con Riverpod, estructura de carpetas y flujo de datos" },
  { slug: "java-virtual-threads", formato: "carrusel", tema: "Java: virtual threads (Project Loom) — qué son, cómo se usan y cuándo ganan a los hilos de plataforma" },
  { slug: "http-url-viaje", formato: "carrusel", tema: "Qué pasa cuando escribes una URL: DNS, TCP/QUIC, TLS 1.3, HTTP/2 vs HTTP/3, respuesta y render" },
  { slug: "agente-ia-rag", formato: "carrusel", tema: "Cómo funciona un agente de IA con herramientas y RAG: embeddings, base vectorial, bucle de razonamiento y llamadas a herramientas" },
  { slug: "proyectos-nuevos-2026", formato: "carrusel", tema: "Proyectos y lanzamientos de desarrollo de software de 2026 que vale la pena conocer (lenguajes, frameworks, herramientas open source): datos concretos y verificables de cada uno" },
  // individuales
  { slug: "http-status-chuleta", formato: "individual", tema: "Chuleta de códigos de estado HTTP más usados (2xx, 3xx, 4xx, 5xx) con significado en 3-5 palabras" },
  { slug: "rest-graphql-grpc", formato: "individual", tema: "REST vs GraphQL vs gRPC: cuándo usar cada uno (formato, transporte, puntos fuertes)" },
  { slug: "git-flujo-ramas", formato: "individual", tema: "Flujo de ramas en Git para un equipo pequeño: main, feature, pull request, review, merge y tag de release" },
  { slug: "docker-capas", formato: "individual", tema: "Cómo se construye una imagen Docker por capas: un Dockerfile multi-stage sencillo y qué capa sale de cada instrucción" },
  { slug: "event-loop-js", formato: "individual", tema: "El event loop de JavaScript: call stack, Web APIs, microtask queue y macrotask queue, con un ejemplo de orden de ejecución" },
  { slug: "dato-primer-bug", formato: "individual", tema: "Dato curioso de la historia de la computación: el 'primer bug' (la polilla del Harvard Mark II, 1947) y el origen del término debugging" },
];

const SCHEMA = `{
"tema":"", "kicker":"2-4 palabras en mayúsculas",
"paleta":{"background":"#hex","ink":"#hex","muted":"#hex","accent":"#hex","accent2":"#hex","panel":"#hex","codeBg":"#hex","porque":"1 frase"},
"laminas":[
 {"tipo":"portada|codigo|arquitectura|flujo|estructura|comparativa|dato|chuleta|cierre",
  "titulo":"máx 9 palabras","palabra_clave":"palabra exacta del título a resaltar","subtitulo":"máx 16 palabras (opcional)",
  "codigo":{"lenguaje":"","archivo":"nombre de archivo realista","lineas":["máx 11 líneas, máx 46 caracteres cada una, código REAL que compila"],"resalta":[números de línea 1-based clave],"nota":"máx 12 palabras explicando la línea resaltada"},
  "nodos":[{"id":"a","label":"máx 3 palabras","detalle":"máx 5 palabras"}],
  "flechas":[{"de":"a","a":"b","label":"máx 3 palabras"}],
  "arbol":["lib/","  features/","    ... máx 12 líneas de árbol de carpetas/archivos con sangría de 2 espacios"],
  "items":[{"t":"máx 5 palabras","d":"máx 10 palabras"}],
  "a":"","b":"","a_items":["máx 5 palabras"],"b_items":[""],
  "valor":"cifra REAL","etiqueta":"máx 8 palabras","fuente":"fuente corta",
  "boton":"máx 3 palabras"}
]}`;

const IDEA = t => `OBLIGATORIO: termina tu respuesta con la línea ===JSON=== y el objeto JSON.\nTEMA: ${t.tema}
Necesito el contenido final en ESPAÑOL para ${t.formato === "carrusel"
  ? "un CARRUSEL de exactamente 6 láminas (Instagram/LinkedIn 4:5) para desarrolladores. Orden sugerido: 1 portada, luego 4 láminas que mezclen tipos visuales distintos (al menos UNA de código, UNA de arquitectura o flujo, y una de estructura, comparativa o dato), y 6 cierre con una conclusión práctica y botón."
  : "UNA SOLA lámina individual (Instagram/LinkedIn 4:5) que funcione sola como infografía técnica: titular + UN visual técnico protagonista (código, diagrama de flujo, arquitectura, árbol o chuleta). Devuelve 'laminas' con exactamente 1 elemento."}
Reglas:
- Rellena SOLO los campos que use cada tipo (portada: titulo/palabra_clave/subtitulo; codigo: codigo; arquitectura y flujo: nodos 3-6 + flechas; estructura: arbol; comparativa: a/b/a_items/b_items (3 cada uno); dato: valor/etiqueta/fuente; chuleta: items 4-8; cierre: titulo/subtitulo/boton).
- El código debe ser REAL, idiomático, actual y correcto para la versión estable vigente; corto y legible al 33% de tamaño. Nada de pseudocódigo.
- Cifras, versiones y fechas SOLO si las verificaste en la búsqueda (pon la fuente). Si no hay dato fiable, no inventes.
- Tono directo de desarrollador senior; nada de clickbait ni "en el mundo actual".
- Paleta propia del tema (no el cliché neón de IA); contraste WCAG ≥ 4.5:1 de ink sobre background.
Termina con una línea "===JSON===" y debajo SOLO el objeto JSON (sin markdown):
${SCHEMA}`;

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")));
const OUT = path.join(import.meta.dirname, "content");
if (import.meta.url === `file://${process.argv[1]}`) {
  const list = TOPICS.filter(t => args.only ? args.only.split(",").includes(t.slug) : !fs.existsSync(path.join(OUT, `${t.slug}.json`)));
  await Promise.all(list.map(async (t, i) => {
    await sleep(i * 1500);
    const t0 = Date.now();
    for (let attempt = 1; attempt <= 3; attempt++) try {
      const { job, model } = await call({ operation: "research", idea: IDEA(t), instruction: "FORMATO OBLIGATORIO: 1) brief de máx 100 palabras; 2) una línea exacta ===JSON=== ; 3) el objeto JSON completo y válido del esquema pedido. Una respuesta sin ===JSON=== y sin el objeto es inválida." });
      for (;;) {
        await sleep(5000);
        const r = await call({ operation: "job", job, step: "research" });
        if (r.status === "failed") throw new Error(r.error?.message ?? "job failed");
        if (r.status !== "done") continue;
        const text = r.result.brief;
        fs.writeFileSync(path.join(OUT, `_raw-${t.slug}.txt`), text);
        const raw = text.includes("===JSON===") ? text.split("===JSON===").pop() : text;
        const json = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
        Object.assign(json, { _slug: t.slug, _formato: t.formato, _topic: t.tema, _model: model, _sources: r.result.sources ?? [] });
        fs.writeFileSync(path.join(OUT, `${t.slug}.json`), JSON.stringify(json, null, 2));
        console.log(`✓ ${t.slug} · ${json.laminas?.length} láminas · ${Math.round((Date.now() - t0) / 1000)}s`);
        break;
      }
      break;
    } catch (e) { console.log(`✗ ${t.slug} (intento ${attempt}): ${e.message}`); }
  }));
}
