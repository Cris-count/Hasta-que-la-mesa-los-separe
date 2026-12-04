import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Character } from '../../../shared/components/character/character';
import { EduScenario, RULE_LABEL, TraceStep } from '../model/edu-types';
import { evaluate, firstFailure } from '../model/validator';
import { appearanceOf } from '../lab-view';

/**
 * Invitados en el orden de búsqueda (pos), su identificador estable y sus
 * restricciones dentro del escenario; para el invitado actual, qué diría
 * `esValida` de cada mesa en este momento.
 */
@Component({
  selector: 'hq-guests-panel',
  imports: [Character],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './guests-panel.html',
  styleUrl: './guests-panel.scss',
})
export class GuestsPanel {
  readonly scenario = input.required<EduScenario>();
  readonly step = input.required<TraceStep>();

  protected readonly ruleLabel = RULE_LABEL;

  protected readonly guests = computed(() => {
    const sc = this.scenario();
    const s = this.step();
    const nameOf = (k: string) => sc.guests.find((g) => g.key === k)?.name ?? k;
    return sc.guests.map((g) => {
      const conflicts = sc.conflicts
        .filter((c) => c.a === g.key || c.b === g.key)
        .map((c) => ({ with: nameOf(c.a === g.key ? c.b : c.a), grave: c.severity === 'grave' }));
      const unions = sc.unions.filter((u) => u.a === g.key || u.b === g.key).map((u) => nameOf(u.a === g.key ? u.b : u.a));
      return {
        ...g,
        appearance: appearanceOf(g),
        mesa: s.sol[g.pos],
        current: g.pos === s.pos && s.pos < sc.guests.length,
        conflicts,
        unions,
        idLabel: g.guestId !== null ? `id ${g.guestId}` : 'invitada sorpresa (sin id del universo)',
      };
    });
  });

  /** Vista previa de esValida para el invitado en curso (no altera la traza). */
  protected readonly preview = computed(() => {
    const sc = this.scenario();
    const s = this.step();
    // En trazas reales del motor Java no se muestra una predicción calculada en
    // TypeScript: el caso puede tener reglas (vecindad, uniones) que el
    // validador educativo no modela, y la única fuente válida es la traza.
    if (sc.source === 'motor') return null;
    if (s.pos >= sc.guests.length || s.kind === 'fin' || s.kind === 'solucion' || s.kind === 'retorno-exito') return null;
    const g = sc.guests[s.pos];
    // Se evalúa con sol[] sin la casilla propia, como al entrar en el for.
    const sol = [...s.sol];
    const occ = [...s.ocupacion];
    if (sol[s.pos] !== -1) {
      occ[sol[s.pos]]--;
      sol[s.pos] = -1;
    }
    return {
      guest: g.name,
      rows: sc.tables.map((t) => {
        const checks = evaluate(sc, sol, occ, s.pos, t.index);
        const failed = firstFailure(checks);
        const pending = checks.filter((c) => c.status === 'pendiente');
        return { mesa: t.index, ok: !failed, failed, pending };
      }),
    };
  });
}
