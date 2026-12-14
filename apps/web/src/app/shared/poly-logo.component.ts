import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnDestroy,
  inject,
} from "@angular/core";
import { gsap } from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";

gsap.registerPlugin(DrawSVGPlugin);

let uid = 0;

/**
 * Logo de Polyedro: tres tarjetas casi cuadradas del mismo tamaño en abanico;
 * la de delante es una «p» con la esquina doblada (una idea que se vuelve publicación).
 * Usa currentColor, así que sirve sobre fondo claro y oscuro.
 *
 * animate="draw": se dibuja el contorno (DrawSVG), se rellena, se abre el abanico y se dobla la esquina.
 * Al pasar el ratón, las tarjetas se abren un poco más.
 */
@Component({
  selector: "poly-logo",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "poly-logo", "(pointerenter)": "fan()" },
  template: `
    <svg viewBox="1 3 43 43" aria-hidden="true">
      <defs>
        <mask [attr.id]="id + '-a'" maskUnits="userSpaceOnUse" x="-20" y="-20" width="90" height="90">
          <rect x="-20" y="-20" width="90" height="90" fill="#fff" />
          <rect x="20" y="11" width="22" height="26" rx="3.5" fill="#000" stroke="#000" stroke-width="2.6" />
        </mask>
        <mask [attr.id]="id + '-b'" maskUnits="userSpaceOnUse" x="-20" y="-20" width="90" height="90">
          <rect x="-20" y="-20" width="90" height="90" fill="#fff" />
          <rect class="pl-mid-mask" x="20" y="11" width="22" height="26" rx="3.5" fill="#000" stroke="#000" stroke-width="2.6" transform="rotate(-12 20 37)" />
        </mask>
      </defs>

      <g [attr.mask]="'url(#' + id + '-a)'">
        <g [attr.mask]="'url(#' + id + '-b)'">
          <rect class="pl-back" x="20" y="11" width="22" height="26" rx="3.5" transform="rotate(-24 20 37)" />
        </g>
        <rect class="pl-mid" x="20" y="11" width="22" height="26" rx="3.5" transform="rotate(-12 20 37)" />
      </g>
      <path class="pl-p" fill-rule="evenodd" [attr.d]="pPath" />
      <path class="pl-fold" d="M36 11l6 6h-6Z" />

      <!-- Contornos para el dibujo inicial -->
      <g class="pl-lines">
        <rect class="pl-line pl-line-back" x="20" y="11" width="22" height="26" rx="3.5" transform="rotate(-24 20 37)" />
        <rect class="pl-line pl-line-mid" x="20" y="11" width="22" height="26" rx="3.5" transform="rotate(-12 20 37)" />
        <path class="pl-line" [attr.d]="pPath" />
      </g>
    </svg>
  `,
  styles: [`
    :host { display: inline-block; width: 32px; height: 32px; line-height: 0; color: inherit; }
    svg { display: block; width: 100%; height: 100%; overflow: visible; }
    .pl-back { fill: currentColor; opacity: .3; }
    .pl-mid { fill: currentColor; opacity: .58; }
    .pl-p { fill: currentColor; }
    .pl-fold { fill: #e3392a; }
    .pl-lines { opacity: 0; }
    .pl-line { fill: none; stroke: currentColor; stroke-width: .9; stroke-linejoin: round; }
  `],
})
export class PolyLogoComponent implements AfterViewInit, OnDestroy {
  @Input() animate: "none" | "draw" = "none";
  @Input() delay = 0;

  readonly id = `poly-logo-${++uid}`;
  readonly pPath =
    "M23.5 11H36l6 6v4.5a6.5 6.5 0 0 1-6.5 6.5H29.5V37h-6a3.5 3.5 0 0 1-3.5-3.5v-19a3.5 3.5 0 0 1 3.5-3.5Zm9 4.6a4.2 4.2 0 1 0 0 8.4a4.2 4.2 0 0 0 0-8.4Z";

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private tl?: gsap.core.Timeline;
  private fanTl?: gsap.core.Timeline;

  ngAfterViewInit() {
    if (this.animate === "draw" && !this.reducedMotion()) this.zone.runOutsideAngular(() => this.draw());
  }

  ngOnDestroy() {
    this.tl?.kill();
    this.fanTl?.kill();
  }

  /** Dibujo completo del logo. Se puede volver a lanzar. */
  draw() {
    const q = gsap.utils.selector(this.host.nativeElement);
    const origin = { svgOrigin: "20 37" };
    this.tl?.kill();
    this.tl = gsap.timeline({ delay: this.delay })
      .set(q(".pl-lines"), { opacity: 1 })
      .set(q(".pl-p"), { opacity: 0 })
      .set(q(".pl-back, .pl-mid"), { opacity: 0 })
      .set([...q(".pl-back"), ...q(".pl-line-back")], { rotation: 0, ...origin })
      .set([...q(".pl-mid"), ...q(".pl-mid-mask"), ...q(".pl-line-mid")], { rotation: 0, ...origin })
      .set(q(".pl-fold"), { scale: 0, transformOrigin: "100% 0%" })
      .fromTo(q(".pl-line"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.9, stagger: 0.1, ease: "power2.inOut" })
      .to(q(".pl-p"), { opacity: 1, duration: 0.35 }, "-=0.25")
      .to(q(".pl-lines"), { opacity: 0, duration: 0.3 }, "<")
      .to(q(".pl-mid"), { opacity: 0.58, duration: 0.2 }, "<")
      .to(q(".pl-back"), { opacity: 0.3, duration: 0.2 }, "<")
      .to([...q(".pl-mid"), ...q(".pl-mid-mask"), ...q(".pl-line-mid")], { rotation: -12, duration: 0.7, ease: "back.out(2.2)", ...origin }, "<")
      .to([...q(".pl-back"), ...q(".pl-line-back")], { rotation: -24, duration: 0.8, ease: "back.out(2.2)", ...origin }, "<0.06")
      .to(q(".pl-fold"), { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.45)" }, "<0.15");
  }

  /** Las tarjetas se abren un poco más y vuelven, como un mazo que se barre con el pulgar. */
  fan() {
    if (this.reducedMotion() || this.tl?.isActive()) return;
    this.zone.runOutsideAngular(() => {
      const q = gsap.utils.selector(this.host.nativeElement);
      const origin = { svgOrigin: "20 37" };
      this.fanTl?.kill();
      this.fanTl = gsap.timeline()
        .to([...q(".pl-mid"), ...q(".pl-mid-mask")], { rotation: -17, duration: 0.25, ease: "power2.out", ...origin })
        .to(q(".pl-back"), { rotation: -34, duration: 0.25, ease: "power2.out", ...origin }, "<")
        .to(q(".pl-fold"), { scaleY: 0.2, transformOrigin: "100% 0%", duration: 0.16, ease: "power2.in" }, "<")
        .to([...q(".pl-mid"), ...q(".pl-mid-mask")], { rotation: -12, duration: 0.6, ease: "elastic.out(1, 0.5)", ...origin })
        .to(q(".pl-back"), { rotation: -24, duration: 0.7, ease: "elastic.out(1, 0.5)", ...origin }, "<")
        .to(q(".pl-fold"), { scaleY: 1, duration: 0.5, ease: "elastic.out(1, 0.45)" }, "<");
    });
  }

  private reducedMotion(): boolean {
    return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
}
