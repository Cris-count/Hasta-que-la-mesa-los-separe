import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { Expression } from '../../../core/models';
import { CONFLICT_LEVELS, FAMILY_LABEL, WeddingDataService, ZONE_LABEL } from '../../../core/services/wedding-data.service';
import { SeatingSessionService } from '../../../core/services/seating-session.service';
import { Character, EXPRESSION_LABEL } from '../../../shared/components/character/character';
import { Icon } from '../../../shared/components/icon/icon';
import { StateBadge } from '../../../shared/components/state-badge/state-badge';
import { Ornament } from '../../../shared/components/ornament/ornament';

/**
 * Expediente familiar de un invitado. Reutilizable: galería y mapa de
 * relaciones.
 * La mesa sale de `tableIndex` o, si no se pasa, de la distribución VIGENTE
 * del motor Java (la que corresponde a los datos actuales). Una distribución
 * desactualizada no se muestra como asignación.
 */
@Component({
  selector: 'hq-guest-dossier',
  imports: [Character, Icon, StateBadge, Ornament],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './guest-dossier.html',
  styleUrl: './guest-dossier.scss',
})
export class GuestDossier {
  private readonly data = inject(WeddingDataService);
  private readonly session = inject(SeatingSessionService);

  readonly guestId = input.required<number>();
  /** Mesa asignada por el motor (índice). Si es null, se usa la distribución vigente. */
  readonly tableIndex = input<number | null>(null);
  readonly openGuest = output<number>();
  readonly closed = output<void>();

  protected readonly guest = computed(() => this.data.guest(this.guestId())!);
  protected readonly expression = linkedSignal<Expression>(() => this.guest().mood);
  protected readonly expressions = Object.keys(EXPRESSION_LABEL) as Expression[];
  protected readonly expressionLabel = EXPRESSION_LABEL;
  protected readonly story = computed(() => this.data.story(this.guestId()));
  protected readonly level = computed(() => CONFLICT_LEVELS.find((l) => l.id === this.data.conflictLevel(this.guestId()))!);

  protected readonly conflicts = computed(() =>
    this.data
      .conflictsOf(this.guestId())
      .map((c) => ({ ...c, other: this.data.other(c, this.guestId())! }))
      .sort((x, y) => (x.severity === y.severity ? 0 : x.severity === 'grave' ? -1 : 1)),
  );
  protected readonly unions = computed(() =>
    this.data.unionsOf(this.guestId()).map((u) => ({ ...u, other: this.data.other(u, this.guestId())! })),
  );
  protected readonly kinship = computed(() =>
    this.data.kinshipOf(this.guestId()).map((k) => {
      const self = this.guestId();
      const other = this.data.other(k, self)!;
      // Lectura natural desde el punto de vista de este invitado.
      const text = k.a === self ? `${k.label} ${other.name}` : `${other.name} es ${k.label} ${this.guest().name}`;
      return { ...k, other, text };
    }),
  );
  protected readonly placements = computed(() =>
    this.data.placementOf(this.guestId()).map((p) => ({
      ...p,
      text: `${p.mode === 'evitar' ? 'Debe mantenerse lejos de' : 'Prefiere'} ${ZONE_LABEL[p.zone]}`,
    })),
  );
  protected readonly familyLabel = computed(() =>
    this.guest().relation === 'Amiga de la familia' || this.data.relationGroup(this.guest().relation) === 'allegados'
      ? `${FAMILY_LABEL[this.guest().family]} · sin parentesco`
      : FAMILY_LABEL[this.guest().family],
  );
  protected readonly tableNumber = computed(() => {
    const i =
      this.tableIndex() ??
      (this.session.vigente() ? (this.session.assignment().get(this.guestId()) ?? null) : null);
    return i === null ? null : (this.data.tables.find((t) => t.index === i)?.number ?? null);
  });
  /** Hay una distribución guardada, pero los datos cambiaron después. */
  protected readonly outdated = computed(
    () => this.tableIndex() === null && !!this.session.current() && !this.session.vigente(),
  );
}
