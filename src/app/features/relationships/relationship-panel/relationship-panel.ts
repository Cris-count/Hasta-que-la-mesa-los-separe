import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FAMILY_LABEL, WeddingDataService } from '../../../core/services/wedding-data.service';
import { Character } from '../../../shared/components/character/character';
import { Icon } from '../../../shared/components/icon/icon';
import { StateBadge } from '../../../shared/components/state-badge/state-badge';
import type { EdgeType } from '../relationship-map';

/** Resumen lateral del invitado seleccionado en el mapa. */
@Component({
  selector: 'hq-relationship-panel',
  imports: [RouterLink, Character, Icon, StateBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './relationship-panel.html',
  styleUrl: './relationship-panel.scss',
})
export class RelationshipPanel {
  private readonly data = inject(WeddingDataService);

  readonly guestId = input.required<number>();
  readonly shown = input.required<Record<EdgeType, boolean>>();
  readonly pick = output<number>();
  readonly cleared = output<void>();

  protected readonly familyLabel = FAMILY_LABEL;
  protected readonly guest = computed(() => this.data.guest(this.guestId())!);

  protected readonly rows = computed(() => {
    const id = this.guestId();
    const s = this.shown();
    const conflicts = this.data
      .conflictsOf(id)
      .filter((c) => s[c.severity === 'grave' ? 'grave' : 'conflicto'])
      .map((c) => ({ key: c.id, other: this.data.other(c, id)!, grave: c.severity === 'grave', reason: c.reason }));
    const unions = s.union
      ? this.data.unionsOf(id).map((u) => ({ key: u.id, other: this.data.other(u, id)!, reason: u.reason }))
      : [];
    const kin = s.parentesco
      ? this.data.kinshipOf(id).map((k) => ({ key: k.id, other: this.data.other(k, id)!, kind: k.kind }))
      : [];
    return { conflicts, unions, kin };
  });

}
