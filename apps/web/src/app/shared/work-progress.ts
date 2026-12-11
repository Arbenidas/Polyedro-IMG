import { signal } from "@angular/core";
import { waitNotice, waitPercent } from "./wait-copy";

/** Un peldaño de la escalera: lo que la app está haciendo ahora mismo, dicho
 *  en el idioma del trabajo y no en el de la implementación. */
export type WorkStep = { id: string; label: string; hint?: string };
export type WorkSource = { title: string; url: string };

export type WorkStart = {
  /** Qué se está construyendo. Va arriba, en mono, como etiqueta de panel. */
  title: string;
  steps: WorkStep[];
  expectedSeconds: number;
  /** Sin eventos del servidor la escalera avanza con el reloj. Con eventos
   *  (research en stream) el servidor manda y el reloj deja de adivinar. */
  autoAdvance?: boolean;
};

/** El estado compartido de una espera larga: qué paso va, cuánto lleva, qué
 *  fuentes aparecieron y si ya se pasó del tiempo normal.
 *
 *  Existe porque tres pantallas —radar, estudio de guiones y composer— hacen
 *  esperar entre uno y cinco minutos, y cada una lo contaba distinto (o no lo
 *  contaba: el radar solo bajaba la opacidad y no se sabía si seguía viva).
 *
 *  No es un servicio inyectable: cada pantalla tiene su propia espera y dos
 *  instancias no deben pisarse. Se crea como campo del componente. */
export class WorkProgress {
  readonly active = signal(false);
  readonly title = signal("");
  readonly label = signal("");
  readonly steps = signal<WorkStep[]>([]);
  readonly current = signal(0);
  readonly elapsed = signal(0);
  readonly sources = signal<WorkSource[]>([]);
  /** Progreso 0..1 cuando lo manda el servidor; null mientras lo estima el reloj. */
  private readonly reported = signal<number | null>(null);
  private ticker?: ReturnType<typeof setInterval>;
  private expected = 60;
  private autoAdvance = true;

  start(options: WorkStart) {
    this.stopClock();
    this.title.set(options.title);
    this.steps.set(options.steps);
    this.sources.set([]);
    this.reported.set(null);
    this.current.set(0);
    this.elapsed.set(0);
    this.expected = Math.max(1, options.expectedSeconds);
    this.autoAdvance = options.autoAdvance !== false;
    this.label.set(options.steps[0]?.label ?? options.title);
    this.active.set(true);
    this.ticker = setInterval(() => this.tick(), 1_000);
  }

  /** El servidor tomó el mando: a partir de acá el reloj no inventa peldaños. */
  report(progress: number, label?: string) {
    if (!this.active()) return;
    this.autoAdvance = false;
    this.reported.set(Math.min(1, Math.max(0, progress)));
    if (label) this.label.set(label);
    const steps = this.steps();
    if (steps.length > 1) {
      const index = Math.min(steps.length - 1, Math.floor(progress * steps.length));
      this.current.set(Math.max(this.current(), index));
    }
  }

  /** Salta a un peldaño por id. Para las etapas que la propia pantalla conoce
   *  (guardar en la biblioteca, abrir la revisión) y el servidor no reporta. */
  step(id: string, label?: string) {
    if (!this.active()) return;
    const index = this.steps().findIndex((item) => item.id === id);
    if (index < 0) return;
    this.autoAdvance = false;
    this.current.set(index);
    this.label.set(label ?? this.steps()[index]!.label);
  }

  addSources(sources: WorkSource[] | undefined) {
    if (!sources?.length) return;
    const seen = new Set(this.sources().map((item) => item.url));
    const fresh = sources.filter((item) => item.url && !seen.has(item.url));
    if (fresh.length) this.sources.update((list) => [...list, ...fresh].slice(0, 8));
  }

  /** Cierra la barra con la respuesta en la mano: el único momento en que se
   *  permite llegar al 100%. */
  finish(label?: string) {
    if (!this.active()) return;
    this.reported.set(1);
    this.current.set(Math.max(0, this.steps().length - 1));
    if (label) this.label.set(label);
    this.stopClock();
  }

  stop() {
    this.stopClock();
    this.active.set(false);
    this.reported.set(null);
  }

  percent() {
    const reported = this.reported();
    if (reported !== null) return Math.round(reported * 100);
    return waitPercent(this.elapsed(), this.expected, 3, 97);
  }

  /** El reloj y el aviso de "esto va largo pero sigue vivo". */
  notice() {
    return waitNotice(this.elapsed(), this.expected);
  }

  /** Se pasó del presupuesto: la copia cambia de tono, no la barra. */
  overdue() {
    return this.elapsed() > this.expected;
  }

  stateOf(index: number): "done" | "current" | "pending" {
    if (index < this.current()) return "done";
    return index === this.current() ? "current" : "pending";
  }

  private tick() {
    this.elapsed.update((value) => value + 1);
    if (!this.autoAdvance) return;
    const steps = this.steps();
    if (steps.length < 2) return;
    // El reloj reparte los peldaños por igual y se planta antes del último:
    // ese lo enciende la respuesta (finish/step), no la estimación. Por eso el
    // último peldaño de cada pantalla es siempre el cierre ("Abriendo…").
    const ratio = this.elapsed() / this.expected;
    const index = Math.floor(ratio * steps.length);
    this.current.set(Math.min(steps.length - 2, Math.max(this.current(), index)));
    this.label.set(steps[this.current()]!.label);
  }

  private stopClock() {
    if (this.ticker !== undefined) clearInterval(this.ticker);
    this.ticker = undefined;
  }
}
