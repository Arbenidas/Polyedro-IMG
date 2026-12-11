// Renderiza una pieza por capas (JSON) a PNG con Chrome headless.
// Cada capa es posicionada en píxeles sobre el lienzo 1080×1350; las recetas
// (recipes.mjs) calculan esas posiciones desde la retícula de 12 columnas.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Manrope:wght@400;600;800&family=Space+Mono:wght@400;700&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,700;0,9..144,900;1,9..144,400;1,9..144,700&family=Instrument+Serif:ital@0;1&family=Archivo+Black&display=block";

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Marca palabras: *así* = acento de color, _así_ = subrayado de acento, ==así== = resaltado. */
function rich(text, l) {
  return esc(text)
    .replace(/(\d) (€|%|h\b|min\b|s\b|m\b|días|páginas)/g, "$1\u00A0$2")
    .replace(/~~(.+?)~~/g, `<span style="text-decoration:line-through;text-decoration-color:${l.accent ?? "#E85527"};text-decoration-thickness:.11em">$1</span>`)
    .replace(/==(.+?)==/g, `<mark style="background:${l.mark ?? "#F7DF64"};color:inherit;padding:0 .12em;box-decoration-break:clone;-webkit-box-decoration-break:clone">$1</mark>`)
    .replace(/\*(.+?)\*/g, `<span style="color:${l.accent ?? "#E85527"}">$1</span>`)
    .replace(/_(.+?)_/g, `<span style="text-decoration:underline;text-decoration-color:${l.accent ?? "#E85527"};text-decoration-thickness:.09em;text-underline-offset:.12em">$1</span>`)
    .replace(/\n/g, "<br>");
}

const box = l => `left:${l.x}px;top:${l.y}px;width:${l.w}px;${l.h != null ? `height:${l.h}px;` : ""}z-index:${l.z ?? 1};${l.rotate ? `transform:rotate(${l.rotate}deg);` : ""}${l.opacity != null ? `opacity:${l.opacity};` : ""}`;

function layer(l, dir) {
  const src = f => (f.startsWith("data:") || f.startsWith("http") ? f : "file://" + path.resolve(dir, f));
  switch (l.type) {
    case "fill":
      return `<div class="L" style="${box({ x: 0, y: 0, w: 1080, h: 1350, ...l })};background:${l.color}"></div>`;
    case "gradient":
      return `<div class="L" style="${box({ x: 0, y: 0, w: 1080, h: 1350, ...l })};background:${l.css}"></div>`;
    case "grain":
      return `<div class="L grain" style="${box({ x: 0, y: 0, w: 1080, h: 1350, z: 50, ...l })};opacity:${l.amount ?? 0.18}"></div>`;
    case "grid":
      return `<div class="L" style="${box({ x: 0, y: 0, w: 1080, h: 1350, ...l })};background-image:linear-gradient(${l.color} 1px,transparent 1px),linear-gradient(90deg,${l.color} 1px,transparent 1px);background-size:${l.step ?? 40}px ${l.step ?? 40}px"></div>`;
    case "image": {
      const shadow = l.shadow ? `filter:drop-shadow(${l.shadow});` : "";
      const fit = l.fit ?? "contain";
      return `<div class="L" style="${box(l)};${l.radius ? `border-radius:${l.radius}px;overflow:hidden;` : ""}${l.border ? `border:${l.border};` : ""}"><img src="${src(l.src)}" style="width:100%;height:100%;object-fit:${fit};object-position:${l.pos ?? "center"};${shadow}${l.flip ? "transform:scaleX(-1);" : ""}"></div>`;
    }
    case "scrim":
      return `<div class="L" style="${box({ x: 0, w: 1080, ...l })};background:linear-gradient(${l.dir ?? "to bottom"},${l.from},${l.to})"></div>`;
    case "rect":
      return `<div class="L" style="${box(l)};background:${l.color ?? "transparent"};${l.border ? `border:${l.border};` : ""}border-radius:${l.radius ?? 0}px;${l.shadow ? `box-shadow:${l.shadow};` : ""}"></div>`;
    case "circle":
      return `<div class="L" style="${box(l)};height:${l.w}px;background:${l.color ?? "transparent"};${l.border ? `border:${l.border};` : ""}border-radius:50%"></div>`;
    case "line":
      return `<div class="L" style="${box({ ...l, h: l.weight ?? 2 })};background:${l.color}"></div>`;
    case "path":
      return `<svg class="L" style="${box({ x: 0, y: 0, w: 1080, h: 1350, ...l })}" viewBox="0 0 1080 1350"><path d="${l.d}" fill="${l.fill ?? "none"}" stroke="${l.color}" stroke-width="${l.weight ?? 2}" ${l.dash ? `stroke-dasharray="${l.dash}"` : ""} stroke-linecap="round"/>${(l.dots ?? []).map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="${l.dot ?? 7}" fill="${l.color}"/>`).join("")}</svg>`;
    case "pill":
      return `<div class="L pill" style="${box({ ...l, w: undefined })};width:auto;background:${l.bg};color:${l.color};font:${l.weight ?? 700} ${l.size ?? 26}px/${1} ${l.font ?? "'Manrope'"};padding:${l.pad ?? "14px 22px"};border-radius:${l.radius ?? 999}px;letter-spacing:${l.tracking ?? 0}em;${l.upper ? "text-transform:uppercase;" : ""}${l.border ? `border:${l.border};` : ""}white-space:nowrap">${rich(l.text, l)}</div>`;
    case "text": {
      const fit = l.h != null ? ` data-fit="1"` : "";
      return `<div class="L T"${fit} style="${box(l)};font-family:${l.font};font-weight:${l.weight ?? 700};font-size:${l.size}px;line-height:${l.lh ?? 1};letter-spacing:${l.tracking ?? 0}em;color:${l.color};text-align:${l.align ?? "left"};${l.upper ? "text-transform:uppercase;" : ""}${l.italic ? "font-style:italic;" : ""}${l.valign === "bottom" ? "display:flex;flex-direction:column;justify-content:flex-end;" : l.valign === "center" ? "display:flex;flex-direction:column;justify-content:center;" : ""}${l.shadowText ? `text-shadow:${l.shadowText};` : ""}${l.wrap === false ? "white-space:nowrap;" : "text-wrap:balance;"}"><span>${rich(l.text, l)}</span></div>`;
    }
    default:
      throw new Error("capa desconocida: " + l.type);
  }
}

function html(spec, dir, guides) {
  const g = guides ? `<div class="L" style="left:0;top:0;width:1080px;height:1350px;z-index:99;background:
    repeating-linear-gradient(90deg, rgba(255,0,80,.10) 0 53.33px, transparent 53.33px 77.33px) 88px 0/904px 100% no-repeat,
    repeating-linear-gradient(rgba(0,120,255,.08) 0 1px, transparent 1px 8px);outline:2px dashed rgba(255,0,80,.5);outline-offset:-88px"></div>
    <div class="L" style="left:34px;top:0;width:1012px;height:1350px;z-index:99;box-shadow:inset 0 0 0 2px rgba(0,180,90,.6)"></div>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${FONTS}">
<style>html,body{margin:0;width:1080px;height:1350px;overflow:hidden;background:#fff}
.L{position:absolute;box-sizing:border-box}.T>span{display:block}
.grain{background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");mix-blend-mode:multiply;pointer-events:none}
</style></head><body>${spec.layers.map(l => layer(l, dir)).join("\n")}${g}
<script>
document.fonts.ready.then(()=>{for(const el of document.querySelectorAll('[data-fit]')){let s=parseFloat(el.style.fontSize);const max=el.clientHeight;const span=el.firstElementChild;while(span.scrollHeight>max+1&&s>18){s-=1;el.style.fontSize=s+'px';}}document.title='ready';});
</script></body></html>`;
}

/** Renderiza spec → png. Devuelve la ruta. */
export function render(spec, outPng, { guides = false, dir = path.dirname(outPng) } = {}) {
  const htmlPath = outPng.replace(/\.png$/, guides ? ".guides.html" : ".html");
  fs.writeFileSync(htmlPath, html(spec, dir, guides));
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=1", "--virtual-time-budget=9000", "--window-size=1080,1350", `--screenshot=${guides ? outPng.replace(/\.png$/, ".guides.png") : outPng}`, "file://" + htmlPath], { stdio: "ignore" });
  return outPng;
}
