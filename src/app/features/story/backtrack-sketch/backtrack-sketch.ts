import { ChangeDetectionStrategy, Component } from '@angular/core';
import { StateBadge } from '../../../shared/components/state-badge/state-badge';
import { layoutTree } from '../../lab/decision-tree/tree-layout';
import { RULE_LABEL } from '../../lab/model/edu-types';
import { NIVEL_4 } from '../../lab/model/scenarios.data';
import { buildTrace, nodeStateAt } from '../../lab/model/trace-builder';

/**
 * Árbol del caso principal (nivel 4 del laboratorio), tal como lo recorre la
 * plantilla Java: se deriva de la misma traza verificada por pruebas, así que
 * cada poda y el retroceso son reales para ese escenario reducido.
 */
const trace = buildTrace(NIVEL_4);
const last = trace.steps[trace.steps.length - 1];
const layout = layoutTree(trace.tree);
const byId = new Map(layout.placed.map((p) => [p.node.id, p]));

@Component({
  selector: 'hq-backtrack-sketch',
  imports: [StateBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './backtrack-sketch.html',
  styleUrl: './backtrack-sketch.scss',
})
export class BacktrackSketch {
  protected readonly width = layout.width;
  protected readonly height = layout.height;
  protected readonly levels = NIVEL_4.guests.map((g, i) => ({ y: 30 + (i + 1) * 66, label: g.name }));

  protected readonly nodes = layout.placed.map((p) => ({
    ...p,
    state: nodeStateAt(p.node, last),
    parent: p.node.parent !== null ? byId.get(p.node.parent) : undefined,
    label: p.node.mesa === null ? '' : String(p.node.mesa + 1),
  }));

  /** Cada poda con invitado, mesa, regla y causa. */
  protected readonly podas = trace.steps
    .filter((s) => s.kind === 'poda')
    .map((s) => ({
      index: s.index,
      guest: NIVEL_4.guests[s.pos].name,
      mesa: s.mesa! + 1,
      rule: RULE_LABEL[s.failed!.rule],
      cause: s.failed!.detail,
    }));

  protected readonly retroceso = (() => {
    const s = trace.steps.find((x) => x.kind === 'retroceso')!;
    return { guest: NIVEL_4.guests[s.pos].name, mesa: s.mesa! + 1, blocked: NIVEL_4.guests[s.pos + 1].name };
  })();

  protected readonly solution = last.sol.map((m, pos) => `${NIVEL_4.guests[pos].name} → mesa ${m + 1}`).join(', ');
}
