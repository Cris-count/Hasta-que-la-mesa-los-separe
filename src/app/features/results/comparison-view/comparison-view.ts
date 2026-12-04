import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CambioDto, TipoCambio } from '../../../core/interfaces/seating-engine.port';
import { SeatingSessionService } from '../../../core/services/seating-session.service';
import { WeddingDataService } from '../../../core/services/wedding-data.service';

export const CAMBIO_LABEL: Record<TipoCambio, string> = {
  PERMANECE: 'Permanece',
  CAMBIA: 'Cambia de mesa',
  NUEVO: 'Nuevo',
  RETIRADO: 'Retirado',
};

/**
 * Comparación entre la distribución anterior y la propuesta por el motor.
 * Usa exclusivamente la lista `cambios` que calcula Java.
 */
@Component({
  selector: 'hq-comparison-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './comparison-view.html',
  styleUrl: './comparison-view.scss',
})
export class ComparisonView {
  protected readonly session = inject(SeatingSessionService);
  private readonly data = inject(WeddingDataService);
  protected readonly label = CAMBIO_LABEL;
  protected readonly filter = signal<TipoCambio | 'TODOS'>('TODOS');
  protected readonly tipos: readonly TipoCambio[] = ['CAMBIA', 'NUEVO', 'RETIRADO', 'PERMANECE'];

  /** Solo hay comparación si la distribución vigente viene de una reorganización. */
  protected readonly cambios = computed<readonly CambioDto[]>(() => {
    const cur = this.session.current();
    return cur?.tipo === 'reorganizacion' ? (cur.respuesta.cambios ?? []) : [];
  });

  protected readonly counts = computed(() => {
    const c: Record<TipoCambio, number> = { PERMANECE: 0, CAMBIA: 0, NUEVO: 0, RETIRADO: 0 };
    for (const x of this.cambios()) c[x.tipo]++;
    return c;
  });

  protected readonly visibles = computed(() => {
    const f = this.filter();
    const order: Record<TipoCambio, number> = { CAMBIA: 0, NUEVO: 1, RETIRADO: 2, PERMANECE: 3 };
    return [...this.cambios()].filter((c) => f === 'TODOS' || c.tipo === f).sort((a, b) => order[a.tipo] - order[b.tipo] || a.nombre.localeCompare(b.nombre, 'es'));
  });

  /** Vista por mesa: quién estaba y quién queda. */
  protected readonly porMesa = computed(() =>
    this.data.tables.map((t) => ({
      numero: t.number,
      antes: this.cambios().filter((c) => c.mesaAnterior === t.index),
      despues: this.cambios().filter((c) => c.mesaNueva === t.index),
    })),
  );

  protected mesa(index: number | null): string {
    if (index === null || index < 0) return '—';
    return `Mesa ${this.data.tableNumber(index)}`;
  }
}
