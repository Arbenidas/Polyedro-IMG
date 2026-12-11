import { signal } from "@angular/core";

/**
 * Línea de tiempo de deshacer/rehacer para el contenido de una pieza.
 *
 * Guarda instantáneas completas en orden. Es agnóstico al contenido: sirve
 * para cualquier `T` clonable. El componente confirma (`commit`) tras una
 * ráfaga de cambios; así una sesión de escritura es un solo paso de deshacer.
 */
export class OutputHistory<T> {
  private states: T[] = [];
  private index = -1;
  private readonly revision = signal(0);
  private readonly limit: number;

  constructor(limit = 40) {
    this.limit = limit;
  }

  /** Reinicia la línea de tiempo con el estado inicial. */
  reset(initial: T): void {
    this.states = [initial];
    this.index = 0;
    this.revision.update((value) => value + 1);
  }

  /** Añade el estado actual como nuevo paso (descarta lo que había delante). */
  commit(state: T): void {
    if (this.index < 0) return this.reset(state);
    if(JSON.stringify(this.states[this.index])===JSON.stringify(state))return;
    this.states = this.states.slice(0, this.index + 1);
    this.states.push(state);
    if (this.states.length > this.limit + 1) this.states.shift();
    this.index = this.states.length - 1;
    this.revision.update((value) => value + 1);
  }

  undo(): T | null {
    if (this.index <= 0) return null;
    this.index -= 1;
    this.revision.update((value) => value + 1);
    return this.states[this.index]!;
  }

  redo(): T | null {
    if (this.index >= this.states.length - 1) return null;
    this.index += 1;
    this.revision.update((value) => value + 1);
    return this.states[this.index]!;
  }

  canUndo(): boolean {
    this.revision();
    return this.index > 0;
  }

  canRedo(): boolean {
    this.revision();
    return this.index >= 0 && this.index < this.states.length - 1;
  }

  clear(): void {
    this.states = [];
    this.index = -1;
    this.revision.update((value) => value + 1);
  }
}
