import { computed, signal } from '@angular/core';

export const SPEEDS = [
  { id: 'lenta', label: '0,5×', ms: 1800 },
  { id: 'normal', label: '1×', ms: 1000 },
  { id: 'rapida', label: '2×', ms: 500 },
  { id: 'muy-rapida', label: '4×', ms: 250 },
] as const;

export type SpeedId = (typeof SPEEDS)[number]['id'];

/**
 * Control de reproducción. Solo maneja un índice sobre una lista de pasos
 * inmutable: «paso anterior» muestra exactamente la fotografía anterior
 * (retroceder en la reproducción), que no es lo mismo que el retroceso
 * del algoritmo (un paso de la traza de tipo «retroceso»).
 *
 * El temporizador vive en el componente; aquí `tick()` avanza un paso.
 */
export class LabPlayer {
  private readonly _length = signal(0);
  private readonly _first = signal(0);
  readonly index = signal(0);
  readonly playing = signal(false);
  readonly speed = signal<SpeedId>('normal');

  /**
   * Guardia del modo predicción: si devuelve false, la reproducción se detiene
   * ANTES de mostrar el paso `to` (para que el estudiante responda primero).
   * Los saltos explícitos (ir a un paso, al final, a la siguiente poda) no la usan.
   */
  guard: ((to: number) => boolean) | null = null;

  readonly first = this._first.asReadonly();
  readonly last = computed(() => Math.max(this._first(), this._length() - 1));
  readonly atStart = computed(() => this.index() <= this._first());
  readonly atEnd = computed(() => this.index() >= this.last());
  readonly interval = computed(() => SPEEDS.find((s) => s.id === this.speed())!.ms);
  /** Progreso dentro del tramo visible del nivel (0–1). */
  readonly progress = computed(() => {
    const span = this.last() - this._first();
    return span <= 0 ? 1 : (this.index() - this._first()) / span;
  });

  /** Carga una nueva secuencia (cambio de nivel) y vuelve al inicio, en pausa. */
  load(length: number, first = 0): void {
    this._length.set(length);
    this._first.set(Math.max(0, Math.min(first, length - 1)));
    this.reset();
  }

  play(): void {
    if (this.atEnd()) this.index.set(this._first());
    this.playing.set(true);
  }

  pause(): void {
    this.playing.set(false);
  }

  toggle(): void {
    if (this.playing()) this.pause();
    else this.play();
  }

  /** Lo llama el temporizador: avanza y se detiene solo al final. */
  tick(): void {
    if (!this.playing()) return;
    if (this.atEnd()) {
      this.playing.set(false);
      return;
    }
    if (this.guard && !this.guard(this.index() + 1)) {
      this.playing.set(false);
      return;
    }
    this.index.update((i) => i + 1);
    if (this.atEnd()) this.playing.set(false);
  }

  next(): void {
    this.pause();
    if (this.atEnd()) return;
    if (this.guard && !this.guard(this.index() + 1)) return;
    this.index.update((i) => i + 1);
  }

  /** Avanza sin consultar la guardia (lo usa el modo predicción tras responder). */
  advance(): void {
    if (!this.atEnd()) this.index.update((i) => i + 1);
  }

  /** Salta al primer paso posterior al actual que cumpla `pred`; devuelve false si no hay. */
  jumpTo(pred: (i: number) => boolean): boolean {
    for (let i = this.index() + 1; i <= this.last(); i++) {
      if (pred(i)) {
        this.goTo(i);
        return true;
      }
    }
    return false;
  }

  prev(): void {
    this.pause();
    if (!this.atStart()) this.index.update((i) => i - 1);
  }

  toStart(): void {
    this.pause();
    this.index.set(this._first());
  }

  toEnd(): void {
    this.pause();
    this.index.set(this.last());
  }

  goTo(i: number): void {
    this.pause();
    this.index.set(Math.max(this._first(), Math.min(this.last(), i)));
  }

  /** Reiniciar: vuelve al primer paso y queda en pausa (conserva la velocidad elegida). */
  reset(): void {
    this.playing.set(false);
    this.index.set(this._first());
  }

  setSpeed(id: SpeedId): void {
    this.speed.set(id);
  }
}
