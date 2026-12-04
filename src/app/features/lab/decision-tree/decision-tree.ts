import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { EduScenario, TraceStep, TreeNode } from '../model/edu-types';
import { nodeStateAt } from '../model/trace-builder';
import { layoutTree, TREE_DY, TREE_TOP } from './tree-layout';

type VisibleState = ReturnType<typeof nodeStateAt>;

const STATE_LABEL: Record<VisibleState, string> = {
  oculto: 'Todavía no explorado',
  visitado: 'Explorado',
  actual: 'Posición actual de la búsqueda',
  podado: 'Podado: no se hizo la llamada recursiva',
  solucion: 'Solución completa',
  agotado: 'Sin opciones: provocó un retroceso',
};

/**
 * Árbol de decisiones derivado de la traza. Cada nodo es «invitado de este
 * nivel → mesa». Solo se dibujan los nodos que ya aparecieron en el paso actual.
 */
@Component({
  selector: 'hq-decision-tree',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './decision-tree.html',
  styleUrl: './decision-tree.scss',
})
export class DecisionTree {
  readonly scenario = input.required<EduScenario>();
  readonly tree = input.required<readonly TreeNode[]>();
  readonly step = input.required<TraceStep>();
  readonly jump = output<number>();

  protected readonly selectedId = signal<string | null>(null);
  protected readonly layout = computed(() => layoutTree(this.tree()));
  protected readonly stateLabel = STATE_LABEL;

  protected readonly levels = computed(() => {
    const sc = this.scenario();
    return [
      { y: TREE_TOP, label: 'inicio' },
      ...sc.guests.map((g, i) => ({ y: TREE_TOP + (i + 1) * TREE_DY, label: `pos ${g.pos} · ${g.name}` })),
    ];
  });

  protected readonly nodes = computed(() => {
    const step = this.step();
    const byId = new Map(this.layout().placed.map((p) => [p.node.id, p]));
    return this.layout()
      .placed.map((p) => {
        const state = nodeStateAt(p.node, step);
        const parent = p.node.parent !== null ? byId.get(p.node.parent) : undefined;
        return { ...p, state, parent, label: p.node.mesa === null ? 'raíz' : `M${p.node.mesa + 1}` };
      })
      .filter((n) => n.state !== 'oculto');
  });

  protected readonly selected = computed(() => {
    const id = this.selectedId();
    if (id === null) return null;
    const n = this.nodes().find((x) => x.node.id === id);
    if (!n) return null;
    const guest = n.node.depth > 0 ? this.scenario().guests[n.node.depth - 1] : null;
    return {
      ...n,
      guest,
      path: n.node.id === '' ? '{}' : `{${n.node.id.split('.').join(', ')}}`,
    };
  });

  protected select(id: string): void {
    this.selectedId.update((cur) => (cur === id ? null : id));
  }

  protected nodeName(n: { node: TreeNode; state: VisibleState; label: string }): string {
    if (n.node.depth === 0) return 'Raíz del árbol';
    const g = this.scenario().guests[n.node.depth - 1];
    return `${g.name} en la mesa ${(n.node.mesa ?? 0) + 1}: ${STATE_LABEL[n.state]}`;
  }
}
