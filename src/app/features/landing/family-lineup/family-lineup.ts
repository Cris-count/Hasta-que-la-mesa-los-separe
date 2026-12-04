import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WeddingDataService } from '../../../core/services/wedding-data.service';
import { Character } from '../../../shared/components/character/character';
import { Icon } from '../../../shared/components/icon/icon';
import { RevealDirective } from '../../../shared/animations/reveal.directive';

/**
 * «Una boda. Dos familias. Demasiados secretos.»
 * Las dos familias enfrentadas y las cifras de sus conflictos,
 * todas derivadas de los datos centralizados.
 */
@Component({
  selector: 'hq-family-lineup',
  imports: [RouterLink, Character, Icon, RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './family-lineup.html',
  styleUrl: './family-lineup.scss',
})
export class FamilyLineup {
  private readonly data = inject(WeddingDataService);

  protected readonly families = computed(() => {
    const guests = this.data.guests();
    return [
      { key: 'novia', title: 'Familia de la novia', guests: guests.filter((g) => g.family === 'novia') },
      { key: 'novio', title: 'Familia del novio', guests: guests.filter((g) => g.family === 'novio') },
    ];
  });

  protected readonly tally = computed(() => {
    const familyOf = (id: number) => this.data.guest(id)?.family;
    const conflicts = this.data.conflicts();
    return {
      bride: conflicts.filter((c) => familyOf(c.a) === 'novia' && familyOf(c.b) === 'novia').length,
      groom: conflicts.filter((c) => familyOf(c.a) === 'novio' && familyOf(c.b) === 'novio').length,
      cross: conflicts.filter((c) => familyOf(c.a) !== familyOf(c.b)).length,
      grave: conflicts.filter((c) => c.severity === 'grave').length,
      unions: this.data.unions().length,
      placements: this.data.placementRules.length,
    };
  });
}
