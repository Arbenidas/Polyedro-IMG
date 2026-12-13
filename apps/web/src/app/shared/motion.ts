import { AfterViewInit, Directive, ElementRef, Input, NgZone, OnDestroy, inject } from "@angular/core";
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

/**
 * Movimiento de la app con GSAP. Tres gestos, todos con la metáfora del collage:
 *  - pegar (`polyPaste`): las piezas caen sobre la mesa con un giro leve y se asientan.
 *  - flotar (`polyFloat`): los recortes decorativos respiran y siguen al ratón un poco.
 *  - imán (`polyMagnet`): el botón principal se acerca al cursor y se aplasta al pulsar.
 * Con "reducir movimiento" activado no se anima nada: todo aparece en su sitio.
 */
const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Giro pequeño y distinto para cada pieza, estable entre renders. */
const tilt = (i: number) => [-5, 4, -3, 6, -4, 3, -6, 5][i % 8];

/** Las piezas (hijos, o el propio elemento con `self`) caen y se pegan, escalonadas. */
@Directive({ selector: "[polyPaste]", standalone: true })
export class PasteDirective implements AfterViewInit, OnDestroy {
  /** "children" anima cada hijo; "self" anima el elemento entero. */
  @Input("polyPaste") mode: "children" | "self" | "" = "";
  @Input() pasteDelay = 0;
  @Input() pasteStagger = 0.06;
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private tween?: gsap.core.Tween;

  ngAfterViewInit() {
    if (reduced()) return;
    const host = this.el.nativeElement as HTMLElement;
    const targets = this.mode === "self" ? [host] : Array.from(host.children) as HTMLElement[];
    if (!targets.length) return;
    this.zone.runOutsideAngular(() => {
      this.tween = gsap.from(targets, {
        opacity: 0,
        y: 26,
        scale: 0.94,
        rotation: (i: number) => tilt(i),
        duration: 0.7,
        ease: "back.out(1.5)",
        delay: this.pasteDelay,
        stagger: this.pasteStagger,
        clearProps: "all",
      });
    });
  }

  ngOnDestroy() { this.tween?.kill(); }
}

/** Recorte decorativo: entra girando, respira y se desplaza un poco con el ratón. */
@Directive({ selector: "img[polyFloat]", standalone: true })
export class FloatDirective implements AfterViewInit, OnDestroy {
  /** Cuánto sigue al ratón, en px. 0 = nada. */
  @Input("polyFloat") depth: number | string = 14;
  @Input() floatRotate = 0;
  @Input() floatDelay = 0.25;
  private readonly el = inject(ElementRef<HTMLImageElement>);
  private readonly zone = inject(NgZone);
  private ctx?: gsap.Context;
  private onMove?: (e: PointerEvent) => void;

  ngAfterViewInit() {
    const img = this.el.nativeElement as HTMLImageElement;
    img.setAttribute("alt", "");
    img.setAttribute("aria-hidden", "true");
    gsap.set(img, { rotation: this.floatRotate });
    if (reduced()) return;
    const depth = this.depth === "" ? 14 : Number(this.depth);
    this.zone.runOutsideAngular(() => {
      this.ctx = gsap.context(() => {
        gsap.from(img, { opacity: 0, scale: 0.6, rotation: this.floatRotate - 18, y: 30, duration: 0.9, delay: this.floatDelay, ease: "back.out(1.8)" });
        gsap.to(img, { y: "+=7", rotation: `+=${this.floatRotate >= 0 ? 2 : -2}`, duration: 2.6 + Math.random(), ease: "sine.inOut", repeat: -1, yoyo: true, delay: this.floatDelay + 0.9 });
      });
      if (depth > 0 && matchMedia("(pointer: fine)").matches) {
        const toX = gsap.quickTo(img, "x", { duration: 0.9, ease: "power3.out" });
        const toYp = gsap.quickTo(img, "yPercent", { duration: 0.9, ease: "power3.out" });
        this.onMove = (e: PointerEvent) => {
          const nx = e.clientX / innerWidth - 0.5;
          const ny = e.clientY / innerHeight - 0.5;
          toX(nx * depth);
          toYp(ny * depth * 0.4);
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

/** Botón principal: se acerca al cursor, se aplasta al pulsar y rebota al soltar. */
@Directive({ selector: "[polyMagnet]", standalone: true })
export class MagnetDirective implements AfterViewInit, OnDestroy {
  @Input("polyMagnet") strength: number | string = 0.25;
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private off: Array<() => void> = [];

  ngAfterViewInit() {
    if (reduced() || !matchMedia("(pointer: fine)").matches) return;
    const node = this.el.nativeElement as HTMLElement;
    const k = this.strength === "" ? 0.25 : Number(this.strength);
    this.zone.runOutsideAngular(() => {
      const toX = gsap.quickTo(node, "x", { duration: 0.5, ease: "power3.out" });
      const toY = gsap.quickTo(node, "y", { duration: 0.5, ease: "power3.out" });
      const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
        node.addEventListener(type, fn as EventListener);
        this.off.push(() => node.removeEventListener(type, fn as EventListener));
      };
      on("pointermove", e => {
        if ((node as HTMLButtonElement).disabled) return;
        const r = node.getBoundingClientRect();
        toX((e.clientX - (r.left + r.width / 2)) * k);
        toY((e.clientY - (r.top + r.height / 2)) * k);
      });
      on("pointerleave", () => { toX(0); toY(0); gsap.to(node, { rotation: 0, duration: 0.4, ease: "power2.out" }); });
      on("pointerenter", () => { if (!(node as HTMLButtonElement).disabled) gsap.to(node, { rotation: -1.5, duration: 0.35, ease: "back.out(3)" }); });
      on("pointerdown", () => { if (!(node as HTMLButtonElement).disabled) gsap.to(node, { scaleX: 1.04, scaleY: 0.92, duration: 0.12, ease: "power2.out" }); });
      on("pointerup", () => gsap.to(node, { scaleX: 1, scaleY: 1, duration: 0.6, ease: "elastic.out(1.1, 0.35)" }));
    });
  }

  ngOnDestroy() { this.off.forEach(fn => fn()); gsap.killTweensOf(this.el.nativeElement); }
}

/** Sacudida corta: para avisar de un error o un campo que falta. */
export function shake(target: Element | null) {
  if (!target || reduced()) return;
  gsap.fromTo(target, { x: 0 }, { x: 0, duration: 0.5, ease: "none", keyframes: { x: [0, -8, 7, -5, 3, 0] } });
}

/** Una pieza que cambia (p. ej. la carta de estilo) se vuelve a pegar. */
export function repaste(target: Element | null, direction = 1) {
  if (!target || reduced()) return;
  gsap.fromTo(target,
    { opacity: 0, x: 40 * direction, rotation: 5 * direction, scale: 0.95 },
    { opacity: 1, x: 0, rotation: 0, scale: 1, duration: 0.55, ease: "back.out(1.4)", clearProps: "all" });
}

/**
 * Titular de cartel: cada letra cae desde arriba girando y se asienta, como letras
 * recortadas que se pegan una a una. Al terminar se deshace la división, así el
 * DOM vuelve a ser texto normal (lectores de pantalla, selección, Angular).
 */
@Directive({ selector: "[polyHeadline]", standalone: true })
export class HeadlineDirective implements AfterViewInit, OnDestroy {
  @Input() headlineDelay = 0.15;
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private split?: SplitText;
  private tween?: gsap.core.Tween;

  ngAfterViewInit() {
    if (reduced()) return;
    this.zone.runOutsideAngular(() => {
      this.split = SplitText.create(this.el.nativeElement as HTMLElement, { type: "chars", charsClass: "split-char" });
      this.tween = gsap.from(this.split.chars, {
        opacity: 0,
        yPercent: -120,
        rotation: () => gsap.utils.random(-35, 35),
        scale: 1.4,
        duration: 0.6,
        ease: "back.out(2.2)",
        stagger: 0.028,
        delay: this.headlineDelay,
        onComplete: () => this.split?.revert(),
      });
    });
  }

  ngOnDestroy() { this.tween?.kill(); this.split?.revert(); }
}

export const MOTION = [PasteDirective, FloatDirective, MagnetDirective, HeadlineDirective] as const;
