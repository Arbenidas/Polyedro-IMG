import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector:'poly-video-length-picker',standalone:true,
  template:`<fieldset [disabled]="disabled"><legend>¿Qué tipo de video quieres crear?</legend><div class="length-options">
    <button type="button" [class.selected]="depth==='short'" [attr.aria-pressed]="depth==='short'" (click)="depthChange.emit('short')"><span class="length-top"><span class="format-icon" aria-hidden="true">▯</span><span class="duration">60–90 segundos</span><span class="selection" aria-hidden="true">{{depth==='short'?'●':'○'}}</span></span><strong>Video corto</strong><small>Una idea directa, un ejemplo y un cierre. Ideal para Reels, TikTok y Shorts.</small><span class="length-footer">Guion + 2–4 referencias <span>9:16 ↗</span></span></button>
    <button type="button" [class.selected]="depth==='explainer'" [attr.aria-pressed]="depth==='explainer'" (click)="depthChange.emit('explainer')"><span class="length-top"><span class="format-icon" aria-hidden="true">▭</span><span class="duration">8–10 minutos</span><span class="selection" aria-hidden="true">{{depth==='explainer'?'●':'○'}}</span></span><strong>Video largo</strong><small>Desarrolla el tema con contexto, ejemplos y una explicación paso a paso.</small><span class="length-footer">Guion + 5–8 referencias <span>16:9 ↗</span></span></button>
  </div></fieldset>`,
  styles:[`:host{display:block;margin:1.5rem 0}fieldset{border:0;margin:0;padding:0;min-width:0}legend{font-size:.85rem;font-weight:500;margin-bottom:.85rem}.length-options{display:grid;grid-template-columns:1fr 1fr;gap:.8rem}button{font:inherit;text-align:left;background:var(--paper-raised,#fffdf8);border:1px solid var(--line,#d9d5c9);border-radius:7px;padding:1.2rem;color:var(--ink);cursor:pointer;display:flex;flex-direction:column;gap:.65rem;min-width:0}button.selected{border-color:var(--accent-warm,#bc4a2f);box-shadow:inset 0 0 0 1px var(--accent-warm,#bc4a2f)}button:focus-visible{outline:2px solid var(--ink);outline-offset:4px}button:disabled{opacity:.5;cursor:default}.length-top{display:flex;align-items:center;gap:.7rem}.format-icon{font-size:1.5rem;line-height:1}.duration{font:.65rem var(--font-mono,monospace);color:var(--muted)}.selection{margin-left:auto;color:var(--accent-warm,#bc4a2f);font-size:.85rem}strong{font-size:1.15rem;letter-spacing:-.035em;font-weight:550}small{font-size:.78rem;line-height:1.6;color:var(--muted);flex:1}.length-footer{display:flex;justify-content:space-between;gap:.5rem;padding-top:.8rem;margin-top:.35rem;border-top:1px solid var(--line);font:.6rem var(--font-mono,monospace);color:var(--muted)}@media(max-width:550px){.length-options{grid-template-columns:1fr}button{padding:1rem}}`]
})
export class VideoLengthPickerComponent {
  @Input() depth:'short'|'explainer'='short';
  @Input() disabled=false;
  @Output() depthChange=new EventEmitter<'short'|'explainer'>();
}
