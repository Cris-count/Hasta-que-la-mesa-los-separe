import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { haySolucion } from '../../core/interfaces/seating-engine.port';
import { SYSTEM_STATE_LABEL, SeatingSessionService } from '../../core/services/seating-session.service';
import { WeddingDataService } from '../../core/services/wedding-data.service';
import { fromEngineEvent } from './model/engine-events';
import { SceneEvent } from './model/scene-state';
import { SalonStore } from './salon-store';
import { HallScene } from './scene/hall-scene/hall-scene';

/**
 * El salón: escena isométrica + distribución confirmada por el motor Java.
 * Las demostraciones (Cristina, movimiento, secuencia de estados, distribución
 * ilustrativa) siguen disponibles y rotuladas como tales.
 */
@Component({
  selector: 'hq-salon-page',
  imports: [HallScene, RouterLink],
  providers: [SalonStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './salon-page.html',
  styleUrl: './salon-page.scss',
})
export class SalonPage {
  protected readonly store = inject(SalonStore);
  protected readonly session = inject(SeatingSessionService);
  protected readonly data = inject(WeddingDataService);
  protected readonly stateLabel = SYSTEM_STATE_LABEL;

  protected readonly fromEngine = computed(() => this.store.base().provenance === 'motor-java' && this.store.hasDistribution());
  protected readonly hasTrace = computed(() => (this.session.last()?.eventos?.length ?? 0) > 0);

  protected readonly caption = computed(() => {
    const p = this.store.playback();
    return p && p.index > 0 ? p.captions[p.index - 1] : null;
  });

  protected readonly tables = computed(() => {
    const byTable = this.store.guestsByTable();
    return this.store.layout().tables.map((t) => ({ t, guests: byTable.get(t.index) ?? [] }));
  });

  protected readonly selected = computed(() => {
    const sel = this.store.selection();
    if (!sel) return null;
    if (sel.kind === 'mesa') {
      const t = this.store.layout().tables.find((x) => x.index === sel.index);
      return t ? { kind: 'mesa' as const, title: `Mesa ${t.number}`, guests: this.store.guestsByTable().get(t.index) ?? [], capacity: t.capacity } : null;
    }
    const p = this.store.personById().get(sel.id);
    if (!p) return null;
    const t = this.store.base().confirmed.get(sel.id);
    return {
      kind: 'invitado' as const,
      title: p.name,
      relation: p.relation,
      table: t === undefined ? null : (this.store.layout().tables.find((x) => x.index === t)?.number ?? null),
      conflicts: this.data.conflictsOf(sel.id).map((c) => this.data.other(c, sel.id)?.name ?? '').filter(Boolean),
    };
  });

  constructor() {
    this.store.syncWedding();
    // Si ya hay una distribución vigente del motor, el salón la muestra sin animación.
    const cur = this.session.vigente();
    if (cur) void this.store.applyEngineDistribution(this.session.assignment(), 'inicial', []);
  }

  protected applyEngine(): void {
    const cur = this.session.vigente();
    if (!cur) return;
    const moving =
      cur.tipo === 'reorganizacion'
        ? (cur.respuesta.cambios ?? []).filter((c) => c.tipo === 'CAMBIA' || c.tipo === 'NUEVO').map((c) => c.invitadoId)
        : [...this.session.assignment().keys()];
    if (cur.tipo === 'reorganizacion') {
      void this.store.applyEngineDistribution(this.session.previousAssignment(), 'inicial', []);
    } else {
      this.store.resetScene();
    }
    void this.store.applyEngineDistribution(this.session.assignment(), cur.tipo, moving);
  }

  /** Reproduce en el salón la traza REAL de la última búsqueda. */
  protected playTrace(): void {
    const r = this.session.last();
    if (!r?.eventos?.length) return;
    this.store.syncWedding();
    const events: SceneEvent[] = [];
    const captions: string[] = [];
    for (const e of r.eventos) {
      const s = fromEngineEvent(e);
      if (!s) continue;
      events.push(s);
      captions.push(`Paso ${e.paso}: ${e.motivo}`);
    }
    if (haySolucion(r) && r.validacion?.valida) {
      events.push({ type: 'restaurar' });
      captions.push('Fin de la traza. La distribución confirmada se aplica con «Sentar según el motor».');
    }
    this.store.startEngineTrace(events, captions);
  }
}
