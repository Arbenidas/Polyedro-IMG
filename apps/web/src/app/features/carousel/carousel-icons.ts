/*
 * Vocabulario cerrado de íconos del carrusel.
 *
 * La IA elige por id y por significado: la lista va en el prompt con su
 * descripción. Cerrarla es lo que evita íconos al azar; los dibujos salen de
 * Lucide para que todos compartan trazo y caja.
 */
import * as lucide from "lucide";

type IconNode = Array<[string, Record<string, string | number>]>;

const ICONS = {
  phone: ["Smartphone", "app móvil, cliente"],
  laptop: ["Laptop", "computadora, app de escritorio"],
  browser: ["AppWindow", "navegador, sitio web, interfaz"],
  server: ["Server", "servidor, backend"],
  database: ["Database", "base de datos, almacenamiento"],
  cloud: ["Cloud", "nube, servicio externo"],
  api: ["Plug", "API, conexión, integración"],
  route: ["Route", "ruta, endpoint fijo"],
  code: ["Code", "código, programación"],
  terminal: ["SquareTerminal", "terminal, comandos"],
  ai: ["Sparkles", "IA, modelo de lenguaje"],
  agent: ["Bot", "agente de IA, asistente"],
  brain: ["BrainCircuit", "razonamiento, decisión de la IA"],
  tool: ["Wrench", "herramienta, acción ejecutable"],
  file: ["FileText", "archivo, documento"],
  folder: ["FolderOpen", "carpeta, repositorio de archivos"],
  search: ["Search", "búsqueda, consulta"],
  calendar: ["CalendarDays", "calendario, agenda"],
  mail: ["Mail", "correo, mensaje"],
  chat: ["MessageSquare", "chat, petición del usuario"],
  user: ["User", "persona, usuario"],
  users: ["Users", "equipo, comunidad"],
  key: ["KeyRound", "credencial, permiso"],
  lock: ["Lock", "seguridad, acceso restringido"],
  shield: ["ShieldCheck", "protección, validación"],
  settings: ["Settings", "configuración"],
  workflow: ["Workflow", "flujo, automatización"],
  network: ["Network", "red, servicios conectados"],
  layers: ["Layers", "capas, abstracción"],
  package: ["Package", "paquete, librería"],
  puzzle: ["Puzzle", "pieza, extensión, plugin"],
  rocket: ["Rocket", "lanzamiento, despliegue"],
  zap: ["Zap", "rapidez, evento"],
  clock: ["Clock", "tiempo, latencia"],
  chart: ["ChartColumn", "métrica, datos"],
  trend: ["TrendingUp", "crecimiento, mejora"],
  target: ["Target", "objetivo"],
  idea: ["Lightbulb", "idea, aprendizaje"],
  alert: ["TriangleAlert", "riesgo, error"],
  check: ["Check", "correcto, hecho"],
  cross: ["X", "incorrecto, descartado"],
  bookmark: ["Bookmark", "guardar"],
  globe: ["Globe", "internet, global"],
  cursor: ["MousePointer2", "clic, interacción"],
  send: ["Send", "enviar, petición"],
  repeat: ["Repeat", "ciclo, repetir"],
  branch: ["GitBranch", "rama, versión"],
  book: ["BookOpen", "documentación, guía"],
} as const satisfies Record<string, readonly [string, string]>;

export type CarouselIconId = keyof typeof ICONS;

export const CAROUSEL_ICON_IDS = Object.keys(ICONS) as CarouselIconId[];

/** Para el prompt: «id: significado». */
export const CAROUSEL_ICON_GLOSSARY = CAROUSEL_ICON_IDS.map(id => `${id}: ${ICONS[id][1]}`).join("\n");

export function iconNode(id: CarouselIconId | string): IconNode {
  const name = (ICONS as Record<string, readonly [string, string]>)[id]?.[0] ?? "Circle";
  return ((lucide as unknown as Record<string, IconNode>)[name] ?? (lucide as unknown as Record<string, IconNode>)["Circle"]) as IconNode;
}

export type IconPaint = {
  stroke: string;
  strokeWidth: number;
  /** Relleno de las formas cerradas (duotono del neo-brutal). */
  fill?: string;
  /** Color del resplandor (bento oscuro). */
  glow?: string;
};

const attr = (attrs: Record<string, string | number>) =>
  Object.entries(attrs).filter(([key]) => key !== "key").map(([key, value]) => `${key}="${String(value)}"`).join(" ");

/** El ícono como SVG autónomo, con ancho y alto para que Fabric lo cargue a escala. */
export function iconSvg(id: CarouselIconId | string, paint: IconPaint, size: number): string {
  const pad = paint.glow ? 4 : 1;
  const box = 24 + pad * 2;
  const children = iconNode(id).map(([tag, attrs]) => `<${tag} ${attr(attrs)}/>`).join("");
  const filter = paint.glow
    ? `<defs><filter id="g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1" result="b"/><feFlood flood-color="${paint.glow}" flood-opacity="0.9"/><feComposite in2="b" operator="in" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${-pad} ${-pad} ${box} ${box}">${filter}`
    + `<g fill="${paint.fill ?? "none"}" stroke="${paint.stroke}" stroke-width="${paint.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${paint.glow ? ' filter="url(#g)"' : ""}>${children}</g></svg>`;
}
