// node design-lab/showroom-v2/gen-content.mjs [n=6]
// Elige temas al azar y pide a GPT (función img-openai, operación research con
// búsqueda web) el copy de las 20 recetas en JSON. Guarda content/<slug>.json.
import fs from "node:fs";
import path from "node:path";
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

const POOL = [
  "Café de especialidad en casa: cómo preparar un buen filtrado",
  "Dormir mejor: la ciencia de los ritmos circadianos",
  "Fotografía con el móvil: luz, encuadre y edición",
  "Huerto urbano en un balcón pequeño",
  "Correr tus primeros 5 km sin lesionarte",
  "Fondo de emergencia: cuánto ahorrar y dónde guardarlo",
  "Astronomía desde la ciudad: qué se puede ver a simple vista",
  "Moda circular: alargar la vida de tu ropa",
  "Historia y uso de la tipografía suiza",
  "Fermentación casera: kombucha, kimchi y masa madre",
  "Contraseñas y gestores de contraseñas para todos",
  "Plantas de interior que sobreviven con poca luz",
  "El método Pomodoro y la gestión de la atención",
  "Vinilos: por qué el formato ha vuelto",
  "Aprender un idioma con 20 minutos al día",
  "Abejas y polinizadores: por qué importan en la ciudad",
];

const SCHEMA = `{
"tema":"", "kicker":"2-4 palabras en mayúsculas",
"paleta":{"background":"#hex","ink":"#hex","muted":"#hex","accent":"#hex","accent2":"#hex","panel":"#hex","porque":"1 frase: por qué esta paleta nace del tema"},
"fuentes":"una de: editorial (serif display) | grotesk (suiza) | rounded (amable) | condensed (póster)",
"portada":{"titulo":"6-9 palabras, gancho concreto","palabra_clave":"palabra exacta del título a resaltar","subtitulo":"máx 16 palabras"},
"poster":{"lineas":["1-2 palabras","1-2 palabras","1-2 palabras"],"tira":"máx 5 palabras"},
"pasos":{"titulo":"","items":[{"t":"máx 6 palabras","d":"máx 14 palabras"},{"t":"","d":""},{"t":"","d":""}]},
"comparativa":{"titulo":"","a":"etiqueta corta","b":"etiqueta corta","a_items":["","",""],"b_items":["","",""]},
"checklist":{"titulo":"","items":[{"t":"","d":""},{"t":"","d":""},{"t":"","d":""},{"t":"","d":""}]},
"timeline":{"titulo":"","items":[{"tag":"","t":"","d":""},{"tag":"","t":"","d":""},{"tag":"","t":"","d":""}]},
"bento":{"titulo":"","items":[{"t":"","d":""},{"t":"","d":""},{"t":"","d":""},{"t":"","d":""}]},
"mito":{"mito":"máx 14 palabras","realidad":"máx 22 palabras"},
"dato":{"valor":"cifra REAL verificada, ej 7–9 h o 64 %","etiqueta":"máx 8 palabras","titulo":"máx 9 palabras","cuerpo":"máx 24 palabras","fuente":"nombre corto de la fuente"},
"kpis":{"titulo":"","items":[{"v":"","l":"máx 4 palabras"},{"v":"","l":""},{"v":"","l":""}],"lectura":"máx 22 palabras","fuente":""},
"barras":{"titulo":"","items":[{"l":"","v":0},{"l":"","v":0},{"l":"","v":0}],"unidad":"% u otra","fuente":""},
"formula":{"titulo":"","a":"máx 4 palabras","b":"máx 4 palabras","resultado":"máx 5 palabras"},
"notas":{"titulo":"","items":["máx 10 palabras","",""]},
"foto":{"titulo":"máx 8 palabras","cuerpo":"máx 18 palabras"},
"cita":{"texto":"cita REAL y verificable de una persona relevante, máx 22 palabras","autor":"Nombre · rol"},
"collage":{"tira":"máx 4 palabras","nota":"máx 9 palabras","pie":"máx 14 palabras"},
"cierre":{"titulo":"máx 8 palabras","cuerpo":"máx 18 palabras","boton":"máx 3 palabras"},
"resumen":{"titulo":"","items":["máx 14 palabras","",""],"pregunta":"máx 12 palabras"},
"imagen":{"estilo":"en inglés: técnica, luz, textura, gradación con la paleta (máx 40 palabras)","hero":"en inglés: escena concreta y no cliché para una foto/ilustración protagonista vertical","objeto":"en inglés: UN objeto icónico y específico del tema para recortar sobre fondo transparente"}
}`;

const IDEA = topic => `TEMA: ${topic}

Además del brief, necesito el COPY final en español para 20 láminas de un carrusel educativo (Instagram 1080×1350). Reglas:
- Tono concreto y útil; nada de clickbait ni frases genéricas ("en el mundo actual", "descubre", "clave del éxito").
- Cifras y citas SOLO si son reales y las encontraste (indica la fuente). Si no hay dato fiable, usa una regla práctica sin inventar números.
- Respeta los máximos de palabras: los textos deben caber en la lámina.
- La paleta debe nacer del tema (materiales, luz, objetos), con contraste WCAG ≥ 4.5:1 entre ink y background y entre muted y background; accent ≥ 3:1 sobre background.

Termina tu respuesta con una línea "===JSON===" y, debajo, SOLO este objeto JSON relleno (sin comentarios ni markdown):
${SCHEMA}`;

const slug = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const n = Number(process.argv[2] ?? 6);
const topics = process.argv.slice(3).length ? process.argv.slice(3) : [...POOL].sort(() => Math.random() - 0.5).slice(0, n);
const OUT = path.join(import.meta.dirname, "content");
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function one(topic) {
  const t0 = Date.now();
  const { job, model } = await call({ operation: "research", idea: IDEA(topic), instruction: "Brief breve (máx 300 palabras). Lo importante es el JSON final con el copy completo." });
  for (;;) {
    await sleep(5000);
    const r = await call({ operation: "job", job, step: "research" });
    if (r.status !== "done") continue;
    const text = r.result.brief;
    const raw = text.includes("===JSON===") ? text.split("===JSON===").pop() : text;
    const clean = raw.replace(/```(?:json)?/g, "");
    const data = JSON.parse(clean.slice(clean.indexOf("{"), clean.lastIndexOf("}") + 1));
    data._topic = topic; data._model = model; data._sources = r.result.sources;
    const file = path.join(OUT, slug(topic) + ".json");
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
    console.log(`✓ ${topic} (${model}, ${Math.round((Date.now() - t0) / 1000)}s) → ${path.basename(file)}`);
    return;
  }
}
await Promise.all(topics.map(t => one(t).catch(e => console.log(`✗ ${topic(t)}: ${e.message}`))));
function topic(t) { return t; }
