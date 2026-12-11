import { Component, EventEmitter, Input, Output } from "@angular/core";
import type { CarouselPalette } from "@polyedro/contracts";
import { PALETTE_PRESETS, PALETTE_ROLES, cleanPalette, isHex, type PaletteRole } from "./palette-picker";

/** Elige los colores del carrusel y el papel de cada uno; sin paleta, la IA decide los colores. */
@Component({
  selector: "poly-palette-picker",
  standalone: true,
  template: `
    <fieldset class="palette-picker" [disabled]="disabled">
      <legend>Colores del carrusel</legend>
      <div class="palette-mode" role="group" aria-label="Quién elige los colores">
        <button type="button" [attr.aria-pressed]="!palette" [class.selected]="!palette" (click)="choose(undefined)">Que elija la IA</button>
        <button type="button" [attr.aria-pressed]="!!palette" [class.selected]="!!palette" (click)="choose(palette ?? presets[0]!.palette)">Mi paleta</button>
      </div>
      @if (palette) {
        <div class="palette-presets" role="list" aria-label="Paletas sugeridas">
          @for (preset of presets; track preset.name) {
            <button type="button" role="listitem" class="preset" [attr.aria-label]="'Usar la paleta ' + preset.name" (click)="choose(preset.palette)">
              <span class="chips" aria-hidden="true">@for (role of roles; track role.role) { @if (preset.palette[role.role]) { <i [style.background]="preset.palette[role.role]"></i> } }</span>
              <small>{{ preset.name }}</small>
            </button>
          }
        </div>
        <ul class="palette-roles">
          @for (role of roles; track role.role) {
            <li>
              <input type="color" [id]="'palette-' + role.role" [value]="palette[role.role] ?? '#FFFFFF'" (input)="set(role.role, $any($event.target).value)" [attr.aria-describedby]="'palette-hint-' + role.role">
              <label [for]="'palette-' + role.role"><strong>{{ role.label }}</strong> <span class="hex">{{ palette[role.role] ?? 'Sin color' }}</span></label>
              <small [id]="'palette-hint-' + role.role">{{ role.hint }}</small>
              @if (role.role === 'background' && palette.background) { <button type="button" class="text-link" (click)="set('background', '')">Quitar</button> }
              @if (role.role !== 'background') { <button type="button" class="text-link swap" [attr.aria-label]="'Intercambiar ' + role.label + ' con el siguiente color'" (click)="swap(role.role)">⇅</button> }
            </li>
          }
        </ul>
      }
    </fieldset>`,
  styles: [`
    .palette-picker{border:0;padding:0;margin:18px 0 0;display:grid;gap:10px}
    legend{font-weight:600;margin-bottom:6px}
    .palette-mode{display:flex;gap:6px}
    .palette-mode button{padding:7px 12px;border:1px solid var(--line,#d9d4c7);background:transparent;border-radius:8px;cursor:pointer;font:inherit}
    .palette-mode button.selected{border-color:currentColor;font-weight:600}
    .palette-presets{display:flex;flex-wrap:wrap;gap:8px}
    .preset{display:grid;gap:3px;justify-items:start;padding:6px;border:1px solid var(--line,#d9d4c7);border-radius:8px;background:transparent;cursor:pointer;font:inherit}
    .chips{display:flex}.chips i{width:16px;height:16px;border-radius:50%;margin-right:-4px;border:1px solid rgba(0,0,0,.15)}
    .palette-roles{list-style:none;margin:0;padding:0;display:grid;gap:8px}
    .palette-roles li{display:grid;grid-template-columns:40px 1fr auto auto;align-items:center;column-gap:10px}
    .palette-roles input[type=color]{width:40px;height:40px;border:1px solid var(--line,#d9d4c7);border-radius:8px;padding:2px;background:transparent;grid-row:span 2;cursor:pointer}
    .palette-roles small{grid-column:2;color:var(--muted,#6b6b6b)}
    .hex{font-family:ui-monospace,monospace;font-size:.85em;color:var(--muted,#6b6b6b);margin-left:8px}
    .text-link{background:none;border:0;cursor:pointer;text-decoration:underline;font:inherit;grid-row:span 2}
  `],
})
export class PalettePickerComponent {
  @Input() palette: CarouselPalette | undefined;
  @Input() disabled = false;
  @Output() readonly paletteChange = new EventEmitter<CarouselPalette | undefined>();
  readonly roles = PALETTE_ROLES;
  readonly presets = PALETTE_PRESETS;

  choose(palette: CarouselPalette | undefined) { this.paletteChange.emit(palette ? { ...palette } : undefined); }

  set(role: PaletteRole, value: string) {
    if (!this.palette) return;
    const next = { ...this.palette } as CarouselPalette;
    if (role === "background" && !value) delete next.background;
    else if (isHex(value)) next[role] = value.toUpperCase();
    const clean = cleanPalette(next);
    if (clean) this.paletteChange.emit(clean);
  }

  /** Cambia el papel de dos colores: el elegido pasa a ser el siguiente y viceversa. */
  swap(role: PaletteRole) {
    if (!this.palette) return;
    const order: PaletteRole[] = ["primary", "secondary", "tertiary"];
    const i = order.indexOf(role);
    const other = order[(i + 1) % order.length]!;
    const next = { ...this.palette, [role]: this.palette[other], [other]: this.palette[role] } as CarouselPalette;
    this.paletteChange.emit(cleanPalette(next));
  }
}
