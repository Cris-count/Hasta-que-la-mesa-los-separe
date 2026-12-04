import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WeddingDataService } from '../../core/services/wedding-data.service';
import { SURPRISE_GUESTS } from '../../data/demonstration-scenarios/surprise-guests.data';
import { Character } from '../../shared/components/character/character';
import { Icon } from '../../shared/components/icon/icon';
import { Ornament } from '../../shared/components/ornament/ornament';
import { StateBadge } from '../../shared/components/state-badge/state-badge';
import { RevealDirective } from '../../shared/animations/reveal.directive';
import { BacktrackSketch } from './backtrack-sketch/backtrack-sketch';

/**
 * Pantalla 2 · Historia del problema.
 * Cinco escenas editoriales: de la boda soñada al problema de restricciones.
 * Todas las cifras se derivan de los datos centralizados.
 */
@Component({
  selector: 'hq-story',
  imports: [RouterLink, Character, Icon, Ornament, StateBadge, RevealDirective, BacktrackSketch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './story.html',
  styleUrl: './story.scss',
})
export class Story {
  private readonly data = inject(WeddingDataService);

  protected readonly couple = this.data.couple;
  protected readonly stats = this.data.stats;
  protected readonly surprises = SURPRISE_GUESTS;

  protected readonly graves = computed(() =>
    this.data
      .conflicts()
      .filter((c) => c.severity === 'grave')
      .map((c) => ({ id: c.id, a: this.data.guest(c.a)!, b: this.data.guest(c.b)!, reason: c.reason })),
  );

  protected readonly crossFamily = computed(
    () => this.data.conflicts().filter((c) => this.data.guest(c.a)!.family !== this.data.guest(c.b)!.family).length,
  );

  protected readonly calmGuests = computed(
    () => this.data.guests().filter((g) => this.data.conflictsOf(g.id).length === 0).length,
  );

  /**
   * Cota superior sin podas: cada invitado puede ir a cualquiera de las
   * mesas → mesas^invitados. Se expresa en notación científica.
   */
  protected readonly searchSpace = computed(() => {
    const { guests, tables } = this.stats();
    const exponent = guests * Math.log10(tables);
    const power = Math.floor(exponent);
    const mantissa = Math.pow(10, exponent - power);
    return {
      base: tables,
      exp: guests,
      mantissa: mantissa.toLocaleString('es-CO', { maximumFractionDigits: 2, minimumFractionDigits: 2 }),
      power,
    };
  });

  /** Plano esquemático: 8 mesas en dos filas, 6 sillas por mesa. */
  protected readonly plan = computed(() =>
    this.data.tables.map((t, i) => {
      const cx = 70 + (i % 4) * 120;
      const cy = 110 + Math.floor(i / 4) * 120;
      const seats = Array.from({ length: t.capacity }, (_, s) => {
        const ang = (s / t.capacity) * Math.PI * 2 - Math.PI / 2;
        return { x: cx + Math.cos(ang) * 38, y: cy + Math.sin(ang) * 38 };
      });
      return { number: t.number, cx, cy, seats, near: t.zone === 'cerca-novios' };
    }),
  );
}
