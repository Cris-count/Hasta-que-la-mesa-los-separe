import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ConflictSeverity, UnionKind, ZoneId } from '../../../core/models';
import { EditResult, MAX_WEDDING_TABLES, WeddingDataService } from '../../../core/services/wedding-data.service';
import { ringOrder } from '../../salon/model/hall-layout';

type Tab = 'conflictos' | 'uniones' | 'ubicacion' | 'mesas';

const ZONE_SHORT: Record<ZoneId, string> = { 'cerca-novios': 'Cerca de los novios', centro: 'Centro', fondo: 'Fondo' };
const KIND_LABEL: Record<UnionKind, string> = { pareja: 'Pareja', familia: 'Familia', menor: 'Menor con responsable' };

/** CRUD de restricciones: conflictos, uniones, ubicación, capacidad y vecindad. */
@Component({
  selector: 'hq-restrictions-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './restrictions-panel.html',
  styleUrl: './restrictions-panel.scss',
})
export class RestrictionsPanel {
  protected readonly data = inject(WeddingDataService);
  protected readonly tab = signal<Tab>('conflictos');
  protected readonly tabs: readonly [Tab, string][] = [['conflictos', 'Conflictos'], ['uniones', 'Uniones'], ['ubicacion', 'Ubicación'], ['mesas', 'Mesas']];
  protected readonly zoneShort = ZONE_SHORT;
  protected readonly kindLabel = KIND_LABEL;
  protected readonly feedback = signal<EditResult | null>(null);
  protected readonly filter = signal('');

  protected readonly sortedGuests = computed(() => [...this.data.guests()].sort((a, b) => a.name.localeCompare(b.name, 'es')));
  protected readonly warnings = computed(() => {
    this.data.revision();
    return this.data.contradictionWarnings();
  });

  private matches(ids: number[]): boolean {
    const f = this.filter().trim().toLowerCase();
    if (!f) return true;
    return ids.some((id) => this.data.guest(id)?.name.toLowerCase().includes(f));
  }
  protected readonly conflicts = computed(() => this.data.conflicts().filter((c) => this.matches([c.a, c.b])));
  protected readonly unions = computed(() => this.data.unions().filter((u) => this.matches([u.a, u.b])));
  protected readonly rules = computed(() => this.data.rules().filter((r) => this.matches([r.guestId])));

  // Formularios de alta
  protected readonly a = signal<number | null>(null);
  protected readonly b = signal<number | null>(null);
  protected readonly severity = signal<ConflictSeverity>('normal');
  protected readonly kind = signal<UnionKind>('familia');
  protected readonly mode = signal<'evitar' | 'preferir'>('evitar');
  protected readonly zone = signal<ZoneId>('cerca-novios');
  protected readonly reason = signal('');

  protected name(id: number): string {
    return this.data.guest(id)?.name ?? `#${id}`;
  }
  protected value(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }
  protected num(e: Event): number | null {
    const v = this.value(e);
    return v === '' ? null : Number(v);
  }

  protected setTab(t: Tab): void {
    this.tab.set(t);
    this.feedback.set(null);
  }

  protected add(e: Event): void {
    e.preventDefault();
    const a = this.a();
    let r: EditResult;
    if (a === null) r = { ok: false, errors: ['Elige a la primera persona.'], warnings: [] };
    else if (this.tab() === 'ubicacion') r = this.data.addRule(a, this.mode(), this.zone(), this.reason());
    else if (this.b() === null) r = { ok: false, errors: ['Elige a la segunda persona.'], warnings: [] };
    else if (this.tab() === 'conflictos') r = this.data.addConflict(a, this.b()!, this.severity(), this.reason());
    else r = this.data.addUnion(a, this.b()!, this.kind(), this.reason());
    this.feedback.set(r);
    if (r.ok) this.reason.set('');
  }

  protected setCapacity(index: number, e: Event): void {
    this.feedback.set(this.data.setTableCapacity(index, Number(this.value(e))));
  }

  protected toggleNeighbor(i: number, j: number, e: Event): void {
    this.feedback.set(this.data.setNeighbors(i, j, (e.target as HTMLInputElement).checked));
  }

  protected isNeighbor(i: number, j: number): boolean {
    return this.data.tables.find((t) => t.index === i)?.neighbors.includes(j) ?? false;
  }

  // Alta y baja de mesas (escenario G)
  protected readonly newCapacity = signal(6);
  protected readonly newZone = signal<ZoneId>('fondo');
  protected readonly confirmRemoveTable = signal<number | null>(null);
  protected readonly maxTables = MAX_WEDDING_TABLES;

  protected addTable(e: Event): void {
    e.preventDefault();
    // Se intercala en el anillo en el punto más alejado de los novios, como en la escena.
    const { order, fromModel } = ringOrder(this.data.tables);
    const k = Math.floor(order.length / 2);
    const between = fromModel && order.length >= 3 ? ([order[k], order[(k + 1) % order.length]] as const) : undefined;
    const r = this.data.addTable(this.newCapacity(), this.newZone(), between);
    this.feedback.set(r.ok ? { ...r, warnings: [`Se agregó la mesa ${this.data.tables.at(-1)?.number}. Vuelve a ejecutar el motor para usarla.`] } : r);
  }

  protected removeTable(index: number): void {
    if (this.confirmRemoveTable() !== index) return this.confirmRemoveTable.set(index);
    this.confirmRemoveTable.set(null);
    this.feedback.set(this.data.removeTable(index));
  }
}
