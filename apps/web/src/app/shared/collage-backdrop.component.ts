import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, Input, NgZone, OnDestroy, inject } from "@angular/core";
import { gsap } from "gsap";

/**
 * Mesa de collage detrás (y un poco encima) de la hoja de trabajo de cada pantalla:
 * papeles rasgados de colores, recortes, letras sueltas, tramas, notas a máquina y
 * garabatos. Todo es decorativo: no recibe el ratón ni lo lee el lector de pantalla.
 *
 * Regla de composición: la capa de atrás llena los márgenes; la de delante solo
 * pisa el borde de la hoja (como mucho ~24px hacia dentro), nunca su contenido.
 * Al entrar, las piezas vuelan y se pegan (GSAP); luego siguen al ratón según su
 * profundidad, como si estuvieran a distintas alturas sobre la mesa.
 */
type Piece = {
  kind: "img" | "letter" | "dots" | "zebra" | "note" | "burst" | "doodle" | "grid" | "swatch";
  src?: string;
  text?: string;
  doodle?: keyof typeof DOODLES;
  /** Posición: cualquier combinación de top/right/bottom/left (CSS). */
  at: Partial<Record<"top" | "right" | "bottom" | "left", string>>;
  w: string;
  r: number;
  front?: boolean;
  depth?: number;
  /** Se oculta en pantallas estrechas. */
  wide?: boolean;
  tone?: string;
};

const DOODLES = {
  sparkle: `<svg viewBox="0 0 40 40"><path d="M20 2 C21 15 25 19 38 20 C25 21 21 25 20 38 C19 25 15 21 2 20 C15 19 19 15 20 2Z" fill="currentColor"/></svg>`,
  plus: `<svg viewBox="0 0 40 40"><path d="M20 4v32M4 20h32" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  squiggle: `<svg viewBox="0 0 160 30"><path d="M3 18 C 18 3, 30 30, 46 14 S 74 4, 88 18 S 118 30, 132 12 S 152 8, 157 14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`,
  arrow: `<svg viewBox="0 0 120 70"><path d="M6 60 C 30 10, 70 70, 108 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M92 16 L109 16 L104 33" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  crown: `<svg viewBox="0 0 60 40"><path d="M5 34 L10 8 L22 24 L30 5 L38 24 L50 8 L55 34" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
  loop: `<svg viewBox="0 0 140 60"><path d="M4 40 C 20 40, 30 10, 44 16 C 58 22, 40 48, 30 40 C 20 32, 50 6, 70 18 C 90 30, 76 52, 66 44 C 56 36, 92 8, 112 22 C 124 30, 130 34, 136 30" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  scratch: `<svg viewBox="0 0 80 40"><path d="M4 30 L30 8 M14 34 L44 6 M26 36 L58 8 M40 36 L72 10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
} as const;

const C = "/ui/collage/";

/** Composiciones por pantalla. Coordenadas relativas a la zona de contenido. */
const SETS: Record<string, Piece[]> = {
  // Landing · hero en papel: piezas en los márgenes y en los huecos que deja el titular desplazado.
  "landing-hero": [
    { kind: "img", src: C + "torn-yellow.webp", at: { top: "-150px", left: "-110px" }, w: "380px", r: -10, depth: 6 },
    { kind: "img", src: C + "torn-pink.webp", at: { top: "-170px", right: "24%" }, w: "340px", r: 5, depth: 5, wide: true },
    { kind: "img", src: C + "torn-blue.webp", at: { top: "22%", right: "-200px" }, w: "420px", r: 84, depth: 8 },
    { kind: "img", src: C + "torn-green.webp", at: { bottom: "-40px", left: "-150px" }, w: "340px", r: -16, depth: 6 },
    { kind: "img", src: C + "torn-red.webp", at: { bottom: "-90px", right: "-120px" }, w: "360px", r: 14, depth: 7 },
    { kind: "img", src: C + "statue.webp", at: { top: "13%", left: "2%" }, w: "min(11vw, 165px)", r: -6, depth: 12, wide: true },
    { kind: "img", src: C + "spring.webp", at: { top: "6%", right: "20%" }, w: "min(8vw, 116px)", r: 18, depth: 16, wide: true },
    { kind: "img", src: C + "eye.webp", at: { top: "-4%", right: "-50px" }, w: "210px", r: 9, depth: 10, wide: true },
    { kind: "dots", at: { top: "3%", left: "47%" }, w: "110px", r: 6, depth: 7, wide: true },
    { kind: "note", text: "IDEA → IMÁGENES → POST", at: { top: "20%", left: "47%" }, w: "auto", r: -4, depth: 9, wide: true },
    { kind: "doodle", doodle: "squiggle", at: { top: "22%", left: "10%" }, w: "150px", r: -4, depth: 8, tone: "var(--c-red)", wide: true },
    { kind: "doodle", doodle: "sparkle", at: { top: "2%", left: "36%" }, w: "34px", r: 0, depth: 16, tone: "var(--ink)" },
    { kind: "burst", text: "Sin registro", at: { top: "47%", right: "1%" }, w: "90px", r: 10, depth: 14, wide: true },
  ],
  // Landing · Colecciones: el collage enmarca la cabecera y los bordes; el carril va encima
  "landing-cats": [
    { kind: "img", src: C + "torn-blue.webp", at: { top: "-130px", right: "-90px" }, w: "380px", r: 12, depth: 6 },
    { kind: "img", src: C + "torn-red.webp", at: { bottom: "-150px", left: "-120px" }, w: "380px", r: -10, depth: 5 },
    { kind: "img", src: C + "torn-green.webp", at: { bottom: "-180px", right: "18%" }, w: "300px", r: 8, depth: 4, wide: true },
    { kind: "img", src: C + "hand.webp", at: { top: "8%", right: "30%" }, w: "min(9vw, 130px)", r: -14, depth: 14, wide: true },
    { kind: "img", src: C + "star.webp", at: { top: "6%", left: "44%" }, w: "54px", r: 10, depth: 18, wide: true },
    { kind: "dots", at: { bottom: "6%", right: "4%" }, w: "100px", r: -6, depth: 8, wide: true },
    { kind: "doodle", doodle: "arrow", at: { top: "12%", left: "36%" }, w: "92px", r: 8, depth: 10, tone: "var(--c-red)", wide: true },
  ],
  // Landing · Imprenta
  "landing-print": [
    { kind: "img", src: C + "torn-yellow.webp", at: { top: "-120px", left: "-140px" }, w: "400px", r: -14, depth: 6 },
    { kind: "img", src: C + "torn-pink.webp", at: { top: "10%", right: "-170px" }, w: "360px", r: 76, depth: 7, wide: true },
    { kind: "img", src: C + "torn-blue.webp", at: { bottom: "-150px", left: "30%" }, w: "380px", r: 6, depth: 5, wide: true },
    { kind: "img", src: C + "opart.webp", at: { top: "6%", left: "8%" }, w: "110px", r: -8, depth: 12, wide: true },
    { kind: "zebra", at: { bottom: "12%", left: "-30px" }, w: "110px", r: -6, depth: 9, wide: true },
    { kind: "note", text: "PRUEBA DE COLOR · TALLER", at: { top: "9%", right: "10%" }, w: "auto", r: 4, depth: 10, wide: true },
  ],
  // Landing · Lo nuevo (sección alta: piezas repartidas por los márgenes)
  "landing-deck": [
    { kind: "img", src: C + "torn-pink.webp", at: { top: "-90px", right: "-120px" }, w: "360px", r: 10, depth: 6 },
    { kind: "img", src: C + "torn-green.webp", at: { top: "28%", left: "-230px" }, w: "340px", r: 84, depth: 6, wide: true },
    { kind: "img", src: C + "torn-yellow.webp", at: { top: "55%", right: "-240px" }, w: "360px", r: -80, depth: 6, wide: true },
    { kind: "img", src: C + "torn-blue.webp", at: { bottom: "-60px", left: "-120px" }, w: "380px", r: -8, depth: 6 },
    { kind: "img", src: C + "eye.webp", at: { top: "2%", left: "4%" }, w: "160px", r: -8, depth: 12, wide: true },
    { kind: "img", src: C + "spring.webp", at: { top: "40%", right: "1%" }, w: "70px", r: 14, depth: 14, wide: true },
    { kind: "dots", at: { top: "72%", left: "1%" }, w: "90px", r: 6, depth: 8, wide: true },
  ],
  // Landing · Rueda de estilos
  "landing-arc": [
    { kind: "img", src: C + "torn-red.webp", at: { top: "-120px", left: "-110px" }, w: "360px", r: -12, depth: 6 },
    { kind: "img", src: C + "torn-blue.webp", at: { top: "-140px", right: "-100px" }, w: "380px", r: 10, depth: 6 },
    { kind: "img", src: C + "statue.webp", at: { top: "12%", left: "5%" }, w: "min(9vw, 130px)", r: -6, depth: 12, wide: true },
    { kind: "img", src: C + "palette.webp", at: { top: "14%", right: "6%" }, w: "min(8vw, 120px)", r: 12, depth: 14, wide: true },
    { kind: "burst", text: "66+ estilos", at: { top: "30%", right: "14%" }, w: "86px", r: 8, depth: 16, wide: true },
  ],
  // Landing · Cierre
  "landing-outro": [
    { kind: "img", src: C + "torn-pink.webp", at: { top: "-110px", left: "-140px" }, w: "360px", r: -10, depth: 6 },
    { kind: "img", src: C + "torn-blue.webp", at: { top: "18%", right: "-200px" }, w: "360px", r: 80, depth: 6, wide: true },
    { kind: "img", src: C + "star.webp", at: { top: "3%", left: "52%" }, w: "48px", r: -8, depth: 16, wide: true },
    { kind: "doodle", doodle: "squiggle", at: { top: "4%", right: "18%" }, w: "120px", r: 6, depth: 10, tone: "var(--c-red)", wide: true },
  ],
  // Landing · «Cómo funciona» sobre mesa oscura: papeles de color asomando detrás del vidrio.
  "landing-how": [
    { kind: "img", src: C + "torn-red.webp", at: { bottom: "-120px", left: "-100px" }, w: "400px", r: -12, depth: 5 },
    { kind: "img", src: C + "torn-yellow.webp", at: { bottom: "-250px", left: "24%" }, w: "340px", r: 6, depth: 4, wide: true },
    { kind: "img", src: C + "torn-blue.webp", at: { bottom: "-140px", right: "-60px" }, w: "440px", r: -6, depth: 6 },
    { kind: "img", src: C + "torn-pink.webp", at: { top: "26%", right: "-230px" }, w: "360px", r: 80, depth: 7, wide: true },
    { kind: "img", src: C + "torn-green.webp", at: { top: "34%", left: "-210px" }, w: "320px", r: 96, depth: 6, wide: true },
    { kind: "zebra", at: { top: "30%", right: "-34px" }, w: "110px", r: 7, depth: 9, wide: true },
    { kind: "dots", at: { bottom: "9%", left: "22%" }, w: "110px", r: -5, depth: 8, wide: true },
  ],
  studio: [
    // ── Atrás: bloques de color que llenan los márgenes ──
    { kind: "img", src: C + "torn-yellow.webp", at: { top: "-70px", left: "-60px" }, w: "300px", r: -10, depth: 6 },
    { kind: "img", src: C + "torn-pink.webp", at: { top: "-60px", right: "16%" }, w: "330px", r: 4, depth: 5, wide: true },
    { kind: "img", src: C + "torn-blue.webp", at: { top: "30%", right: "-150px" }, w: "380px", r: 84, depth: 8 },
    { kind: "img", src: C + "torn-red.webp", at: { bottom: "-90px", right: "-70px" }, w: "330px", r: 14, depth: 7 },
    { kind: "img", src: C + "torn-green.webp", at: { bottom: "-80px", left: "-80px" }, w: "290px", r: -16, depth: 6 },
    { kind: "dots", at: { top: "36%", left: "-30px" }, w: "120px", r: -6, depth: 4, wide: true },
    { kind: "img", src: C + "opart.webp", at: { bottom: "18%", right: "-36px" }, w: "150px", r: 9, depth: 10, wide: true },
    { kind: "letter", text: "A", at: { top: "56%", left: "-26px" }, w: "92px", r: -7, depth: 9, wide: true },
    { kind: "img", src: C + "eye.webp", at: { top: "-34px", right: "-30px" }, w: "190px", r: 9, depth: 12, wide: true },
    { kind: "img", src: C + "megaphone.webp", at: { bottom: "-40px", left: "34%" }, w: "120px", r: -12, depth: 11, wide: true },
    // ── Delante: tocan el borde de la hoja ──
    { kind: "burst", text: "¡Hazlo tuyo!", at: { top: "58%", left: "-8px" }, w: "80px", r: -12, front: true, depth: 14, wide: true },
    { kind: "img", src: C + "clip.webp", at: { top: "4px", right: "31%" }, w: "34px", r: 8, front: true, depth: 3, wide: true },
    { kind: "img", src: C + "ball.webp", at: { bottom: "4px", right: "22%" }, w: "54px", r: 0, front: true, depth: 18, wide: true },
    { kind: "doodle", doodle: "sparkle", at: { top: "12px", right: "6px" }, w: "30px", r: 0, front: true, depth: 16, tone: "var(--ink)" },
    { kind: "doodle", doodle: "plus", at: { bottom: "10px", left: "8px" }, w: "26px", r: 0, front: true, depth: 14, tone: "var(--ink)" },
    { kind: "note", text: "IDEA → TEXTO → ESTILO", at: { bottom: "2px", left: "40%" }, w: "auto", r: -3, front: true, depth: 9, wide: true },
  ],
  gallery: [
    { kind: "img", src: C + "torn-red.webp", at: { top: "-80px", right: "-80px" }, w: "340px", r: 10, depth: 6 },
    { kind: "img", src: C + "torn-blue.webp", at: { top: "-50px", left: "20%" }, w: "360px", r: -4, depth: 5, wide: true },
    { kind: "img", src: C + "torn-yellow.webp", at: { bottom: "-90px", left: "-70px" }, w: "300px", r: -12, depth: 7 },
    { kind: "img", src: C + "torn-green.webp", at: { bottom: "-70px", right: "-60px" }, w: "260px", r: 16, depth: 6, wide: true },
    { kind: "img", src: C + "torn-pink.webp", at: { top: "38%", left: "-130px" }, w: "300px", r: 80, depth: 8, wide: true },
    { kind: "zebra", at: { top: "48%", right: "-40px" }, w: "120px", r: 6, depth: 9, wide: true },
    { kind: "letter", text: "2", at: { top: "20%", right: "-30px" }, w: "96px", r: 8, depth: 10, wide: true },
    { kind: "img", src: C + "swiss.webp", at: { bottom: "10%", left: "-40px" }, w: "150px", r: -8, depth: 11, wide: true },
    { kind: "burst", text: "Hecho por ti", at: { top: "6px", right: "34%" }, w: "88px", r: 10, front: true, depth: 14, wide: true },
    { kind: "doodle", doodle: "sparkle", at: { top: "10px", left: "8px" }, w: "28px", r: 0, front: true, depth: 16, tone: "var(--ink)" },
    { kind: "doodle", doodle: "plus", at: { bottom: "12px", right: "10px" }, w: "24px", r: 0, front: true, depth: 14, tone: "var(--ink)" },
  ],
  brand: [
    { kind: "img", src: C + "torn-green.webp", at: { top: "-80px", left: "-70px" }, w: "300px", r: -12, depth: 6 },
    { kind: "img", src: C + "torn-yellow.webp", at: { top: "-70px", right: "-60px" }, w: "300px", r: 10, depth: 6 },
    { kind: "img", src: C + "torn-blue.webp", at: { bottom: "-60px", left: "10%" }, w: "380px", r: 3, depth: 5, wide: true },
    { kind: "img", src: C + "torn-red.webp", at: { bottom: "-90px", right: "-80px" }, w: "320px", r: -14, depth: 7 },
    { kind: "img", src: C + "torn-pink.webp", at: { top: "40%", right: "-150px" }, w: "320px", r: -84, depth: 8, wide: true },
    { kind: "grid", at: { top: "26%", left: "-40px" }, w: "130px", r: -6, depth: 9, wide: true },
    { kind: "swatch", at: { top: "58%", left: "-30px" }, w: "110px", r: 7, depth: 11, wide: true },
    { kind: "img", src: C + "sketch.webp", at: { bottom: "16%", right: "-34px" }, w: "150px", r: 6, depth: 10, wide: true },
    { kind: "letter", text: "M", at: { top: "14%", right: "-20px" }, w: "88px", r: 6, depth: 10, wide: true },
    { kind: "burst", text: "Tu sello", at: { top: "6px", left: "48%" }, w: "86px", r: -10, front: true, depth: 14, wide: true },
    { kind: "doodle", doodle: "sparkle", at: { bottom: "12px", left: "10px" }, w: "28px", r: 0, front: true, depth: 16, tone: "var(--ink)" },
  ],
};

@Component({
  selector: "poly-collage-backdrop",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class.is-contained]": "contained" },
  template: `
    @for(layer of layers; track layer.name){
      <div class="layer" [class.front]="layer.name==='front'" aria-hidden="true">
        @for(p of layer.pieces; track $index){
          <div class="piece" [attr.data-kind]="p.kind" [class.wide]="p.wide" [attr.data-depth]="p.depth ?? 6"
            [style.top]="p.at.top" [style.right]="p.at.right" [style.bottom]="p.at.bottom" [style.left]="p.at.left"
            [style.width]="p.w" [style.--r]="p.r + 'deg'" [style.color]="p.tone ?? null">
            @switch(p.kind){
              @case('img'){<img [src]="p.src" alt="" draggable="false" decoding="async" [attr.loading]="variant.startsWith('landing-') && variant !== 'landing-hero' ? 'lazy' : null">}
              @case('letter'){<span>{{p.text}}</span>}
              @case('note'){<span>{{p.text}}</span>}
              @case('burst'){<span>{{p.text}}</span>}
              @case('doodle'){<span class="doodle" [innerHTML]="doodle(p.doodle)"></span>}
              @case('swatch'){<i></i><i></i><i></i><i></i>}
              @default {}
            }
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: contents; }
    .layer { position: fixed; z-index: 0; inset: 0 0 0 236px; overflow: hidden; pointer-events: none; transition: left var(--dur-slow) var(--ease-out); }
    .layer.front { z-index: 30; }
    :host-context(body.sidebar-collapsed) .layer { left: 72px; }
    :host(.is-contained) .layer { position: absolute; inset: 0; }
    :host(.is-contained) .layer.front { z-index: 2; }
    @media (max-width: 900px) { .layer { left: 0; top: 60px; } .layer .piece.wide { display: none; } :host(.is-contained) .layer { top: 0; } }

    .piece { position: absolute; rotate: var(--r); will-change: transform; }
    .piece img { display: block; width: 100%; height: auto; user-select: none; filter: drop-shadow(0 5px 7px rgba(40, 25, 5, .28)); }
    :host-context([data-theme="dark"]) .piece img { filter: drop-shadow(0 6px 10px rgba(0, 0, 0, .6)) brightness(.92); }

    /* Letra suelta recortada de revista: serif negra sobre kraft. */
    .piece[data-kind="letter"] { display: grid; place-items: center; aspect-ratio: 4 / 5; background: #e2c99d; box-shadow: 0 6px 10px -4px rgba(40, 25, 5, .35); clip-path: var(--torn); }
    .piece[data-kind="letter"] span { color: #15130f; font: 400 clamp(3.4rem, 5vw, 4.6rem)/1 var(--font-serif); translate: 0 4%; }

    /* Tira de lunares. */
    .piece[data-kind="dots"] { aspect-ratio: 2.2; background: #fbf7ee radial-gradient(#15130f 34%, transparent 36%) 0 0 / 16px 16px; box-shadow: 0 6px 10px -4px rgba(40, 25, 5, .3); clip-path: var(--torn); }
    /* Cebra de rayas negras. */
    .piece[data-kind="zebra"] { aspect-ratio: 1.6; background: repeating-linear-gradient(-30deg, #15130f 0 7px, #fbf7ee 7px 14px); box-shadow: 0 6px 10px -4px rgba(40, 25, 5, .3); clip-path: var(--torn); }
    /* Papel milimetrado. */
    .piece[data-kind="grid"] { aspect-ratio: .82; background: #fbf7ee; background-image: linear-gradient(rgba(34, 87, 212, .25) 1px, transparent 1px), linear-gradient(90deg, rgba(34, 87, 212, .25) 1px, transparent 1px); background-size: 12px 12px; box-shadow: 0 6px 10px -4px rgba(40, 25, 5, .3); clip-path: var(--torn); }
    /* Muestras de color de imprenta. */
    .piece[data-kind="swatch"] { display: flex; gap: 0; padding: 7px; background: #fbf7ee; box-shadow: 0 6px 10px -4px rgba(40, 25, 5, .3); }
    .piece[data-kind="swatch"] i { flex: 1; aspect-ratio: 1; border-radius: 50%; margin-left: -6px; }
    .piece[data-kind="swatch"] i:nth-child(1) { background: var(--c-pink); margin-left: 0; } .piece[data-kind="swatch"] i:nth-child(2) { background: var(--c-yellow); } .piece[data-kind="swatch"] i:nth-child(3) { background: var(--c-green); } .piece[data-kind="swatch"] i:nth-child(4) { background: var(--c-blue); }

    /* Nota a máquina en una etiqueta de papel. */
    .piece[data-kind="note"] { padding: 6px 12px 7px; background: #fbf7ee; border: 1px solid #15130f; color: #15130f; font: 400 .72rem/1 var(--font-type); letter-spacing: .06em; white-space: nowrap; box-shadow: 2px 2px 0 #15130f; }
    /* Pegatina de estrella. */
    .piece[data-kind="burst"] { display: grid; place-items: center; aspect-ratio: 1; padding: 16px; box-sizing: border-box; background: var(--c-yellow); color: #15130f; clip-path: var(--burst); font: 400 .7rem/1.05 var(--font-poster); text-align: center; text-transform: uppercase; letter-spacing: .03em; }
    .doodle { display: block; color: inherit; }
    .doodle ::ng-deep svg { display: block; width: 100%; height: auto; overflow: visible; }
  `],
})
export class CollageBackdropComponent implements AfterViewInit, OnDestroy {
  @Input() variant: keyof typeof SETS = "studio";
  /** Dentro de una sección (absoluto, recortado a ella) en vez de fijo a la ventana junto al sidebar. */
  @Input() contained = false;
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private ctx?: gsap.Context;
  private onMove?: (e: PointerEvent) => void;

  get layers() {
    const set = SETS[this.variant] ?? [];
    return [
      { name: "back", pieces: set.filter(p => !p.front) },
      { name: "front", pieces: set.filter(p => p.front) },
    ];
  }

  doodle(name?: keyof typeof DOODLES) { return name ? DOODLES[name] : ""; }

  ngAfterViewInit() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const host = this.el.nativeElement as HTMLElement;
    const pieces = Array.from(host.querySelectorAll<HTMLElement>(".piece"));
    this.zone.runOutsideAngular(() => {
      this.ctx = gsap.context(() => {
        // Entrada: cada pieza llega volando desde fuera, girando, y se pega con un rebote.
        gsap.from(pieces, {
          opacity: 0,
          scale: 1.6,
          x: (i: number) => (i % 2 ? 1 : -1) * gsap.utils.random(60, 160),
          y: () => gsap.utils.random(-120, -40),
          rotation: () => gsap.utils.random(-50, 50),
          duration: 0.8,
          ease: "back.out(1.4)",
          stagger: { each: 0.045, from: "random" },
          delay: 0.05,
        });
        // Respiración lenta de los recortes de delante.
        host.querySelectorAll<HTMLElement>(".front .piece").forEach((p, i) =>
          gsap.to(p, { y: "+=5", rotation: i % 2 ? 3 : -3, duration: 2.4 + i * 0.3, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 1.2 }));
      }, host);

      // Paralaje: cada pieza sigue al ratón según su profundidad.
      if (matchMedia("(pointer: fine)").matches) {
        const movers = pieces.map(p => {
          const d = Number(p.dataset["depth"] ?? 6);
          return { d, x: gsap.quickTo(p, "xPercent", { duration: 1.1, ease: "power3.out" }), y: gsap.quickTo(p, "yPercent", { duration: 1.1, ease: "power3.out" }) };
        });
        this.onMove = (e: PointerEvent) => {
          const nx = e.clientX / innerWidth - 0.5;
          const ny = e.clientY / innerHeight - 0.5;
          for (const m of movers) { m.x(nx * m.d * 0.9); m.y(ny * m.d * 0.9); }
        };
        addEventListener("pointermove", this.onMove, { passive: true });
      }
    });
  }

  ngOnDestroy() {
    this.ctx?.revert();
    if (this.onMove) removeEventListener("pointermove", this.onMove);
  }
}
