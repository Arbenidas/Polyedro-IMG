import { Component, OnDestroy, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild, computed, signal } from '@angular/core';

/** Una opción del menú: nombre corto, qué hace en palabras simples y una muestra visual. */
export type ChoiceOption = { value: string; label: string; hint: string; sample?: string };

/** Filtros de imagen explicados para alguien que no sabe de edición. */
export const IMAGE_FILTER_CHOICES: ChoiceOption[] = [
  { value: 'none', label: 'Color', hint: 'La imagen tal cual, sin filtro.', sample: 'f-none' },
  { value: 'bw-contrast', label: 'Blanco y negro', hint: 'Sin color y con más contraste. Da un aire clásico.', sample: 'f-bw' },
  { value: 'halftone-bw', label: 'Trama de puntos', hint: 'Puntos de imprenta, como una foto de periódico.', sample: 'f-halftone' },
  { value: 'duotone', label: 'Duotono', hint: 'Solo dos colores de tu marca: oscuro y claro.', sample: 'f-duotone' },
  { value: 'risograph', label: 'Risografía', hint: 'Dos tintas que se pisan, un poco desplazadas, con grano. Muy de cartel.', sample: 'f-riso' },
  { value: 'lino', label: 'Grabado de linóleo', hint: 'Una sola tinta con vetas de gubia. Lo claro se vuelve papel.', sample: 'f-lino' },
  { value: 'bitmap', label: 'Bitmap', hint: 'Puntitos sueltos de una tinta, como una fotocopia antigua de Photoshop.', sample: 'f-bitmap' },
  { value: 'halftone-ink', label: 'Trama de color', hint: 'Puntos grandes de una tinta, como un cómic o un cartel serigrafiado.', sample: 'f-hink' },
  { value: 'photocopy', label: 'Fotocopia', hint: 'Blanco y negro quemado, con rayas y grano de fanzine.', sample: 'f-copy' },
  { value: 'posterize', label: 'Serigrafía', hint: 'Tres planos de color: tinta oscura, un color y papel.', sample: 'f-poster' },
];

/** Modos de fusión: cómo se mezcla la capa con lo que tiene debajo. */
export const BLEND_CHOICES: ChoiceOption[] = [
  { value: 'normal', label: 'Normal', hint: 'Se ve tal cual, tapando lo de abajo.', sample: 'b-normal' },
  { value: 'multiply', label: 'Multiplicar', hint: 'Oscurece y lo blanco desaparece. Ideal para recortes sobre papel.', sample: 'b-multiply' },
  { value: 'overlay', label: 'Superponer', hint: 'Mezcla luces y sombras con el fondo. Más contraste.', sample: 'b-overlay' },
  { value: 'screen', label: 'Aclarar', hint: 'Aclara y lo negro desaparece. Para brillos y texturas.', sample: 'b-screen' },
];

@Component({
  selector: 'poly-choice-menu',
  standalone: true,
  template: `
    <button #trigger type="button" class="cm-trigger" [attr.aria-label]="label + ': ' + current().label" [title]="label"
      aria-haspopup="listbox" [attr.aria-expanded]="open()"
      (pointerdown)="$event.preventDefault()" (click)="toggle()" (keydown.arrowDown)="$event.preventDefault(); show()">
      @if(current().sample){<span class="cm-sample" [class]="'cm-sample ' + current().sample" aria-hidden="true"></span>}
      <span class="cm-current">{{current().label}}</span>
      <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2 4.5 6 8l4-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
    </button>
    @if(open()){
      <div #pop class="cm-pop" role="listbox" [attr.aria-label]="label" [style.top.px]="pos().top" [style.left.px]="pos().left" (keydown)="onKey($event)">
        <p class="cm-title">{{label}}</p>
        @for(o of options; track o.value; let i = $index){
          <button type="button" role="option" class="cm-option" [attr.aria-selected]="o.value === value" [class.on]="o.value === value"
            [attr.tabindex]="i === focus() ? 0 : -1" (pointerdown)="$event.preventDefault()" (click)="pick(o)" (mouseenter)="focus.set(i)">
            @if(o.sample){<span [class]="'cm-sample big ' + o.sample" aria-hidden="true"></span>}
            <span class="cm-text"><strong>{{o.label}}</strong><small>{{o.hint}}</small></span>
            @if(o.value === value){<span class="cm-check" aria-hidden="true">✓</span>}
          </button>
        }
      </div>
    }
  `,
  styles: [`
    :host { position: relative; display: inline-flex; }
    .cm-trigger { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 8px 0 5px; border: 1.5px solid var(--studio-border-strong, #15130f); border-radius: 4px; background: var(--studio-surface, #fffdf7); color: var(--ink, #15130f); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap; }
    .cm-trigger[aria-expanded="true"] { box-shadow: 2px 2px 0 var(--studio-border-strong, #15130f); }
    .cm-pop { position: fixed; z-index: 400; width: 290px; padding: 6px; border: 1.5px solid var(--studio-border-strong, #15130f); border-radius: 6px; background: var(--studio-panel, #fbf7ee); color: var(--ink, #15130f); box-shadow: 4px 4px 0 var(--studio-border-strong, #15130f); animation: cm-in .18s cubic-bezier(.34, 1.56, .64, 1) both; transform-origin: top left; }
    @keyframes cm-in { from { opacity: 0; transform: translateY(-6px) scale(.96) rotate(-1deg); } }
    .cm-title { margin: 2px 6px 6px; font: 400 12px/1 var(--font-type, monospace); letter-spacing: .04em; text-transform: uppercase; color: var(--muted, #6f6656); }
    .cm-option { display: flex; align-items: center; gap: 10px; width: 100%; padding: 7px 8px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
    .cm-option:hover, .cm-option:focus-visible { background: var(--hover-wash, rgb(21 19 15 / 7%)); outline: none; }
    .cm-option.on { background: var(--c-yellow, #f6c21c); color: #15130f; }
    .cm-option.on small { color: #3b362d; }
    .cm-text { display: grid; gap: 1px; flex: 1; min-width: 0; }
    .cm-text strong { font-size: 13px; }
    .cm-text small { font-size: 11.5px; line-height: 1.3; color: var(--muted, #6f6656); }
    .cm-check { font-weight: 700; }

    /* Muestras: la misma foto con cada filtro, o dos formas mezcladas. */
    .cm-sample { position: relative; flex: none; width: 18px; height: 18px; border: 1px solid var(--studio-border-strong, #15130f); border-radius: 3px; overflow: hidden; background: url("/ui/collage/clouds.webp") center / cover, #8fb6e0; }
    .cm-sample.big { width: 40px; height: 40px; }
    .f-bw { filter: grayscale(1) contrast(1.7); }
    .f-halftone { filter: grayscale(1) contrast(1.4); }
    .f-halftone::after { position: absolute; inset: 0; background: radial-gradient(circle, #15130f 32%, transparent 36%) 0 0 / 4px 4px; mix-blend-mode: screen; opacity: .9; content: ""; }
    .f-duotone { filter: grayscale(1) sepia(1) hue-rotate(185deg) saturate(4) contrast(1.15); }
    .f-riso { filter: grayscale(1) contrast(1.3) sepia(1) hue-rotate(190deg) saturate(3.5); }
    .f-riso::after { position: absolute; inset: 0; background: radial-gradient(circle, #ff48b0 34%, transparent 38%) 2px 1px / 5px 5px; mix-blend-mode: multiply; opacity: .75; content: ""; }
    .f-lino { filter: grayscale(1) contrast(3.2) brightness(1.15) sepia(1) hue-rotate(190deg) saturate(6); }
    .f-bitmap { filter: grayscale(1) contrast(2.2) sepia(1) hue-rotate(190deg) saturate(5); }
    .f-bitmap::after { position: absolute; inset: 0; background: radial-gradient(circle, #fff 30%, transparent 34%) 0 0 / 3px 3px; mix-blend-mode: screen; opacity: .8; content: ""; }
    .f-hink { filter: grayscale(1) contrast(2) sepia(1) hue-rotate(-35deg) saturate(6); }
    .f-hink::after { position: absolute; inset: 0; background: radial-gradient(circle, transparent 40%, #fff 44%) 0 0 / 6px 6px; mix-blend-mode: screen; content: ""; }
    .f-copy { filter: grayscale(1) contrast(2.8) brightness(1.1); }
    .f-poster { filter: contrast(3) saturate(2.2) sepia(.35); }
    .cm-sample.b-normal, .cm-sample.b-multiply, .cm-sample.b-overlay, .cm-sample.b-screen { background: linear-gradient(135deg, #f6c21c 0 50%, #2257d4 50%); }
    .b-normal::after, .b-multiply::after, .b-overlay::after, .b-screen::after { position: absolute; inset: 18%; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #fff 0 18%, #e3392a 45%, #15130f 100%); content: ""; }
    .b-multiply::after { mix-blend-mode: multiply; }
    .b-overlay::after { mix-blend-mode: overlay; }
    .b-screen::after { mix-blend-mode: screen; }
  `],
})
export class ChoiceMenuComponent implements OnDestroy {
  @Input({ required: true }) label = '';
  @Input({ required: true }) options: ChoiceOption[] = [];
  @Input() value = '';
  @Output() valueChange = new EventEmitter<string>();
  @ViewChild('trigger') trigger!: ElementRef<HTMLButtonElement>;
  /* El menú se lleva al <body>: la barra de herramientas usa desenfoque, y eso
     encierra a los elementos «fixed» dentro de ella y los recorta. */
  private popEl?: HTMLElement;
  @ViewChild('pop') set popRef(ref: ElementRef<HTMLElement> | undefined) {
    this.popEl = ref?.nativeElement;
    if (this.popEl && this.popEl.parentElement !== document.body) document.body.appendChild(this.popEl);
  }

  readonly open = signal(false);
  readonly focus = signal(0);
  readonly pos = signal({ top: 0, left: 0 });
  private readonly valueSig = signal('');
  readonly current = computed(() => { this.valueSig(); return this.options.find(o => o.value === this.value) ?? this.options[0]!; });

  constructor(private host: ElementRef<HTMLElement>) {}

  ngOnChanges() { this.valueSig.set(this.value); }

  toggle() { this.open() ? this.close() : this.show(); }

  show() {
    // El menú es fijo en pantalla: la barra de herramientas recorta lo que se sale.
    const r = this.trigger.nativeElement.getBoundingClientRect();
    const width = 290, height = 56 * this.options.length + 40;
    const left = Math.max(8, Math.min(r.left, innerWidth - width - 8));
    const top = r.bottom + 6 + height > innerHeight ? Math.max(8, r.top - height - 6) : r.bottom + 6;
    this.pos.set({ top, left });
    this.focus.set(Math.max(0, this.options.findIndex(o => o.value === this.value)));
    this.open.set(true);
    requestAnimationFrame(() => this.focusOption());
  }

  close(refocus = false) {
    this.open.set(false);
    if (refocus) this.trigger?.nativeElement.focus();
  }

  pick(o: ChoiceOption) {
    if (o.value !== this.value) this.valueChange.emit(o.value);
    this.close(true);
  }

  onKey(e: KeyboardEvent) {
    const n = this.options.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.focus.set((this.focus() + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
      this.focusOption();
    } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(true); }
    else if (e.key === 'Tab') this.close();
  }

  private focusOption() {
    this.popEl?.querySelectorAll<HTMLButtonElement>('.cm-option')[this.focus()]?.focus();
  }

  @HostListener('document:pointerdown', ['$event'])
  outside(e: PointerEvent) {
    const t = e.target as Node;
    if (this.open() && !this.host.nativeElement.contains(t) && !this.popEl?.contains(t)) this.close();
  }

  ngOnDestroy() { this.popEl?.remove(); }

  @HostListener('window:resize') @HostListener('window:scroll') reflow() { if (this.open()) this.close(); }
}
