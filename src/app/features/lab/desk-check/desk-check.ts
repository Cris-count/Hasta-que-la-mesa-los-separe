import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { EduScenario, RULE_LABEL, TraceStep } from '../model/edu-types';
import { KIND_META } from '../lab-view';

/**
 * Prueba de escritorio: una fila por paso de la traza.
 * Por defecto muestra hasta el paso actual; se puede desplegar completa.
 */
@Component({
  selector: 'hq-desk-check',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './desk-check.html',
  styleUrl: './desk-check.scss',
})
export class DeskCheck {
  readonly scenario = input.required<EduScenario>();
  readonly steps = input.required<readonly TraceStep[]>();
  readonly current = input.required<number>();
  readonly first = input(0);
  readonly jump = output<number>();

  protected readonly showAll = signal(false);

  protected readonly rows = computed(() => {
    const sc = this.scenario();
    const last = this.showAll() ? this.steps().length - 1 : this.current();
    return this.steps()
      .slice(this.showAll() ? 0 : this.first(), last + 1)
      .map((s) => {
        const meta = KIND_META[s.kind];
        const guest = sc.guests[s.pos];
        const pending = s.checks.filter((c) => c.status === 'pendiente');
        let validation = '—';
        if (s.kind === 'poda' && s.failed) validation = `No cumple: ${RULE_LABEL[s.failed.rule].toLowerCase()}`;
        else if (s.kind === 'eleccion') validation = sc.rules.length ? `Cumple${pending.length ? ' (unión pendiente)' : ''}` : 'Sin reglas: válida';
        return {
          index: s.index,
          pos: s.pos,
          guest: guest?.name ?? '— (caso base)',
          mesa: s.mesa === null ? '—' : `${s.mesa} (Mesa ${s.mesa + 1})`,
          validation,
          sol: `{${s.sol.join(', ')}}`,
          occ: `{${s.ocupacion.join(', ')}}`,
          action: meta.label,
          tone: meta.tone,
          reason: s.failed ? s.failed.detail : s.text,
          current: s.index === this.current(),
          future: s.index > this.current(),
          before: s.index < this.first(),
        };
      });
  });
}
