import { CommonModule } from "@angular/common";
import { Component, Input } from "@angular/core";
import { elapsedClock } from "./wait-copy";
import type { WorkProgress } from "./work-progress";

/** La espera larga, dicha en voz alta: qué paso va, cuánto lleva, qué fuentes
 *  ya aparecieron. Dos formas — bloque dentro de un panel, o lámina encima de
 *  la pantalla cuando la operación bloquea todo lo demás.
 *
 *  Sin spinner: el sistema raya la espera con tinta (design.md · Microinteractions). */
@Component({
  selector: "poly-work-progress",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="work-scrim" *ngIf="overlay" aria-hidden="true"></div>
    <section class="work" [class.is-overlay]="overlay" role="status" aria-live="polite">
      <header class="work-head">
        <span class="work-title">{{ progress.title() }}</span>
        <span class="work-clock" [class.overdue]="progress.overdue()">{{ clock(progress.elapsed()) }}</span>
      </header>

      <p class="work-label">{{ progress.label() }}</p>

      <div class="work-bar" [class.is-indeterminate]="indeterminate"
        role="progressbar"
        [attr.aria-valuenow]="indeterminate ? null : progress.percent()"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-label]="progress.label()">
        <i [style.width.%]="indeterminate ? 34 : progress.percent()"></i>
      </div>

      <ol class="work-steps">
        <li *ngFor="let step of progress.steps(); let i = index" [attr.data-state]="progress.stateOf(i)">
          <b>{{ pad(i + 1) }}</b>
          <span>
            {{ step.label }}
            <small *ngIf="step.hint && progress.stateOf(i) === 'current'">{{ step.hint }}</small>
          </span>
        </li>
      </ol>

      <ul class="work-sources" *ngIf="progress.sources().length">
        <li *ngFor="let source of progress.sources()">
          <a [href]="source.url" target="_blank" rel="noopener noreferrer">{{ source.title }}</a>
        </li>
      </ul>

      <p class="work-note" [class.overdue]="progress.overdue()">{{ progress.notice() }}</p>
    </section>
  `,
  styles: [`
    :host { display: contents; }

    /* La lámina no oculta la página: la apaga lo justo para que el bloque de
       trabajo sea lo único con contraste. Sin blur (design.md lo prohíbe). */
    .work-scrim {
      position: fixed;
      z-index: 80;
      inset: 0;
      background: var(--paper);
      opacity: .82;
      animation: poly-rise var(--dur-fast) var(--ease-out) both;
    }

    .work {
      display: grid;
      gap: var(--space-sm);
      padding: var(--space-md);
      border: var(--rule-w) solid var(--line);
      background: var(--paper-raised);
      box-shadow: var(--shadow-hard);
      animation: poly-rise var(--dur-slow) var(--ease-out) both;
    }
    .work.is-overlay {
      position: fixed;
      z-index: 81;
      top: 50%;
      left: 50%;
      width: min(100% - 32px, 520px);
      max-height: min(88dvh, 680px);
      overflow: auto;
      transform: translate(-50%, -50%);
      animation: work-land var(--dur) var(--ease-snap) both;
    }

    .work-head {
      display: flex;
      justify-content: space-between;
      gap: var(--space-sm);
      align-items: center;
      padding-bottom: var(--space-xs);
      border-bottom: var(--rule-w) solid var(--line);
    }
    .work-title {
      color: var(--accent-cool);
      font: var(--text-2xs) var(--font-mono);
      letter-spacing: .15em;
      text-transform: uppercase;
    }
    .work-clock {
      font: var(--text-xs) var(--font-mono);
      color: var(--muted);
      font-variant-numeric: tabular-nums;
    }
    .work-clock.overdue { color: var(--accent-warm); }

    .work-label {
      margin: 0;
      font: 650 var(--text-lg)/1.2 var(--font-display);
      letter-spacing: -.03em;
      text-wrap: balance;
    }

    /* La barra es un bloque de tinta que se llena; el relleno se raya en
       diagonal mientras corre, para que se note vivo aun sin avanzar. */
    .work-bar {
      height: 10px;
      border: var(--rule-w) solid var(--line);
      background: var(--surface-muted);
    }
    .work-bar i {
      display: block;
      height: 100%;
      background-color: var(--accent-warm);
      background-image: repeating-linear-gradient(
        -45deg,
        transparent 0 6px,
        oklch(0% 0 0 / 22%) 6px 12px);
      background-size: 17px 100%;
      transition: width var(--dur-slow) var(--ease-out);
      animation: work-hatch 700ms linear infinite;
    }
    .work-bar.is-indeterminate i { animation: work-indeterminate 1.15s ease-in-out infinite alternate; }

    .work-steps {
      display: grid;
      gap: var(--space-3xs);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .work-steps li {
      display: grid;
      gap: var(--space-xs);
      align-items: baseline;
      grid-template-columns: 22px minmax(0, 1fr);
      padding: var(--space-2xs) var(--space-2xs) var(--space-2xs) 0;
      color: var(--muted);
      font-size: var(--text-sm);
      line-height: 1.35;
    }
    .work-steps li b { font: var(--text-2xs) var(--font-mono); }
    .work-steps li small {
      display: block;
      color: var(--muted);
      font: var(--text-2xs) var(--font-mono);
      letter-spacing: .06em;
    }
    .work-steps li[data-state="done"] { color: var(--ink-soft); }
    .work-steps li[data-state="done"] b { color: var(--accent-cool); }
    /* El peldaño en curso es el único con fondo: no hace falta más señal. */
    .work-steps li[data-state="current"] {
      padding-left: var(--space-2xs);
      background: var(--surface-muted);
      box-shadow: inset 3px 0 0 var(--accent-warm);
      color: var(--ink);
      font-weight: 600;
    }
    .work-steps li[data-state="current"] b { color: var(--accent-warm); }
    .work-steps li[data-state="pending"] { opacity: .5; }

    .work-sources {
      display: grid;
      gap: var(--space-3xs);
      max-height: 108px;
      margin: 0;
      padding: var(--space-xs);
      overflow: auto;
      border: var(--rule-w) solid var(--line);
      background: var(--surface-muted);
      list-style: none;
    }
    .work-sources li {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      animation: poly-slide-right var(--dur) var(--ease-out) both;
    }
    .work-sources a {
      color: var(--ink-soft);
      font-size: var(--text-xs);
      text-decoration: none;
    }
    .work-sources a:hover { color: var(--accent-cool); }

    .work-note {
      margin: 0;
      color: var(--muted);
      font: var(--text-2xs) var(--font-mono);
      letter-spacing: .06em;
    }
    .work-note.overdue { color: var(--accent-warm); }

    @keyframes work-hatch { to { background-position: 17px 0; } }
    @keyframes work-indeterminate { from { transform: translateX(0); } to { transform: translateX(195%); } }
    @keyframes work-land {
      from { opacity: 0; transform: translate(-50%, calc(-50% + 12px)); }
      to   { opacity: 1; transform: translate(-50%, -50%); }
    }

    @media (prefers-reduced-motion: reduce) {
      .work-bar i { animation: none; background-image: none; }
      .work-bar.is-indeterminate i { transform: translateX(0); }
      .work-sources li { animation: none; }
    }
  `],
})
export class WorkProgressComponent {
  @Input({ required: true }) progress!: WorkProgress;
  /** Lámina centrada sobre la pantalla. Para operaciones que bloquean todo. */
  @Input() overlay = false;
  @Input() indeterminate = false;

  clock(seconds: number) {
    return elapsedClock(seconds);
  }

  pad(value: number) {
    return String(value).padStart(2, "0");
  }
}
