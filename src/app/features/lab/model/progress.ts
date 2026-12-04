import { Injectable, computed, signal } from '@angular/core';

/**
 * Progreso de aprendizaje del laboratorio, separado de la boda.
 *  - Nivel VISTO: el estudiante avanzó al menos un paso en su reproducción.
 *  - Nivel COMPLETADO: llegó al último paso de la traza del nivel.
 * Abrir la página no marca nada.
 */
export const PROGRESS_KEY = 'hqlms.laboratorio.progreso.v1';

interface Stored {
  readonly seen: readonly number[];
  readonly done: readonly number[];
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class LabProgress {
  private readonly state = signal<Stored>(this.load());

  readonly seen = computed(() => new Set(this.state().seen));
  readonly done = computed(() => new Set(this.state().done));
  /** Progreso general sobre los cinco niveles (0–1): completado vale 1, visto 0,5. */
  readonly overall = computed(() => {
    let p = 0;
    for (let n = 1; n <= 5; n++) p += this.done().has(n) ? 1 : this.seen().has(n) ? 0.5 : 0;
    return p / 5;
  });

  markSeen(n: number): void {
    if (this.seen().has(n)) return;
    this.save({ ...this.state(), seen: [...this.state().seen, n].sort() });
  }

  markDone(n: number): void {
    if (this.done().has(n)) return;
    const s = this.state();
    this.save({ seen: s.seen.includes(n) ? s.seen : [...s.seen, n].sort(), done: [...s.done, n].sort() });
  }

  reset(): void {
    this.save({ seen: [], done: [] });
  }

  private save(s: Stored): void {
    this.state.set(s);
    try {
      storage()?.setItem(PROGRESS_KEY, JSON.stringify(s));
    } catch {
      /* sin almacenamiento: el progreso vive solo en memoria */
    }
  }

  private load(): Stored {
    try {
      const raw = storage()?.getItem(PROGRESS_KEY);
      const s = raw ? (JSON.parse(raw) as Stored) : null;
      if (s && Array.isArray(s.seen) && Array.isArray(s.done)) return s;
    } catch {
      /* dato corrupto: se empieza de cero */
    }
    return { seen: [], done: [] };
  }
}
