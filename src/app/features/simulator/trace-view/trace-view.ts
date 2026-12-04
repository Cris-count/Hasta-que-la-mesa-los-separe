import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { TipoEvento } from '../../../core/interfaces/seating-engine.port';
import { SeatingSessionService } from '../../../core/services/seating-session.service';
import { WeddingDataService } from '../../../core/services/wedding-data.service';

export const EVENTO_LABEL: Record<TipoEvento, string> = {
  SEARCH_STARTED: 'Inicio de la búsqueda',
  INVITADO_SELECCIONADO: 'Invitado seleccionado',
  MESA_EVALUADA: 'Mesa evaluada',
  ASIGNACION_VALIDA: 'Asignación válida',
  PODA: 'Poda',
  LLAMADA_RECURSIVA: 'Llamada recursiva',
  RETORNO: 'Retorno',
  RETROCESO: 'Retroceso',
  DESHACER_ASIGNACION: 'Se deshace la asignación',
  SOLUCION_ENCONTRADA: 'Solución encontrada',
  MEJOR_SOLUCION_ENCONTRADA: 'Mejor solución hasta ahora',
  SEARCH_FINISHED: 'Fin de la búsqueda',
  SEARCH_CANCELLED: 'Búsqueda cancelada',
  LIMIT_REACHED: 'Límite alcanzado',
};

/**
 * Modo educativo: recorre, paso a paso, los eventos REALES que emitió el
 * motor Java en la última búsqueda. No genera eventos propios.
 */
@Component({
  selector: 'hq-trace-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trace-view.html',
  styleUrl: './trace-view.scss',
})
export class TraceView {
  private readonly session = inject(SeatingSessionService);
  private readonly data = inject(WeddingDataService);
  protected readonly label = EVENTO_LABEL;
  protected readonly index = signal(0);
  protected readonly playing = signal(false);
  private timer: ReturnType<typeof setInterval> | null = null;

  protected readonly respuesta = this.session.last;
  protected readonly eventos = computed(() => this.respuesta()?.eventos ?? []);
  protected readonly evento = computed(() => this.eventos()[Math.min(this.index(), this.eventos().length - 1)] ?? null);
  protected readonly orden = computed(() => this.respuesta()?.ordenBusqueda ?? []);

  /** sol[pos] del evento actual: la última copia de sol[] emitida hasta este paso. */
  protected readonly sol = computed(() => {
    const ev = this.eventos();
    for (let i = Math.min(this.index(), ev.length - 1); i >= 0; i--) if (ev[i].sol) return ev[i].sol!;
    return null;
  });

  protected readonly cercanos = computed(() => {
    const i = this.index();
    return this.eventos().slice(Math.max(0, i - 6), i + 1).map((e, k, arr) => ({ e, actual: k === arr.length - 1 }));
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected go(i: number): void {
    const n = this.eventos().length;
    this.index.set(Math.max(0, Math.min(n - 1, i)));
  }

  protected toggle(): void {
    if (this.playing()) return this.stop();
    if (matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.go(this.index() + 1);
      return;
    }
    this.playing.set(true);
    this.timer = setInterval(() => {
      if (this.index() >= this.eventos().length - 1) return this.stop();
      this.index.update((i) => i + 1);
    }, 450);
  }

  protected stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.playing.set(false);
  }

  protected name(id: number): string {
    return id < 0 ? '—' : (this.data.guest(id)?.name ?? `#${id}`);
  }

  protected mesa(id: number): string {
    return id < 0 ? '—' : `Mesa ${this.data.tableNumber(id)}`;
  }
}
