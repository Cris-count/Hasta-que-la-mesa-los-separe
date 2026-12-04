import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ESTADO_TEXTO, Estrategia, LimitesDto, MetricasDto, UbicacionDirectaDto } from '../../../core/interfaces/seating-engine.port';
import { SYSTEM_STATE_LABEL, SeatingSessionService } from '../../../core/services/seating-session.service';
import { WeddingDataService } from '../../../core/services/wedding-data.service';

/** Panel del motor: pide distribuciones a Java y muestra lo que respondió. */
@Component({
  selector: 'hq-engine-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './engine-panel.html',
  styleUrl: './engine-panel.scss',
})
export class EnginePanel {
  protected readonly session = inject(SeatingSessionService);
  protected readonly data = inject(WeddingDataService);
  protected readonly stateLabel = SYSTEM_STATE_LABEL;
  protected readonly estadoTexto = ESTADO_TEXTO;

  protected readonly estrategia = signal<Estrategia>('OPTIMIZADO');
  protected readonly maxSegundos = signal(10);
  protected readonly maxNodos = signal(20_000_000);
  protected readonly maxEventos = signal(3000);

  protected readonly last = this.session.last;

  protected readonly podas = computed(() => {
    const m = this.last()?.metricas;
    if (!m) return [];
    const rows: [string, number][] = [
      ['Capacidad', m.podasCapacidad],
      ['Incompatibilidad', m.podasIncompatibilidad],
      ['Vecindad (conflicto grave)', m.podasVecindad],
      ['Unión obligatoria', m.podasUnion],
      ['Ubicación', m.podasUbicacion],
      ['Costo (ramificación y poda)', m.podasCosto],
      ['Sin clasificar (versión básica)', m.podasSinClasificar],
    ];
    return rows.filter(([, n]) => n > 0);
  });

  protected readonly totalPodas = computed(() => {
    const m = this.last()?.metricas;
    return m ? podasTotales(m) : 0;
  });

  protected readonly errores = computed(() => (this.last()?.hallazgos ?? []).filter((h) => h.tipo !== 'ADVERTENCIA'));
  protected readonly advertencias = computed(() => (this.last()?.hallazgos ?? []).filter((h) => h.tipo === 'ADVERTENCIA'));
  protected readonly directas = computed(() => this.last()?.ubicacionDirecta ?? []);

  constructor() {
    if (this.session.health() === 'desconocido') void this.session.checkHealth();
  }

  private limites(): LimitesDto {
    return { maxMilisegundos: this.maxSegundos() * 1000, maxNodos: this.maxNodos(), maxEventos: this.maxEventos() };
  }

  protected solve(): void {
    void this.session.solve(this.estrategia(), this.limites());
  }

  protected reorganize(): void {
    void this.session.reorganize(this.limites());
  }

  protected int(e: Event, min: number, max: number): number {
    const v = Math.round(Number((e.target as HTMLInputElement).value));
    return Math.min(max, Math.max(min, Number.isFinite(v) ? v : min));
  }

  protected name(id: number): string {
    return this.data.guest(id)?.name ?? `#${id}`;
  }

  protected primeraDirecta(d: UbicacionDirectaDto): number | null {
    return d.mesas.find((x) => x.valida)?.numero ?? null;
  }

  protected tableNumber(index: number): number {
    return this.data.tableNumber(index);
  }
}

function podasTotales(m: MetricasDto): number {
  return m.podasCapacidad + m.podasIncompatibilidad + m.podasUnion + m.podasUbicacion + m.podasVecindad + m.podasCosto + m.podasSinClasificar;
}
