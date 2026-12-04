import { ChangeDetectionStrategy, Component, computed, effect, signal, untracked } from '@angular/core';
import { Icon } from '../../../shared/components/icon/icon';
import { CodePanel } from '../code-panel/code-panel';
import { TEMPLATE_CUENTA, linesFor } from '../model/code-templates';
import { LabPlayer } from '../model/lab-player';
import { buildRecursionTrace } from '../model/recursion-trace';
import { PlayerControls } from '../player-controls/player-controls';

const KIND_LABEL = {
  llamada: 'Llamada',
  comparacion: 'Comparación',
  'caso-base': 'Caso base',
  imprimir: 'Trabajo de la llamada',
  retorno: 'Retorno',
} as const;

/** Nivel 1: recursividad sin decisiones, con la pila visible. */
@Component({
  selector: 'hq-recursion-lab',
  imports: [Icon, CodePanel, PlayerControls],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './recursion-lab.html',
  styleUrl: './recursion-lab.scss',
})
export class RecursionLab {
  protected readonly player = new LabPlayer();
  protected readonly start = signal(3);
  protected readonly options = [1, 2, 3, 4, 5];
  protected readonly template = TEMPLATE_CUENTA;
  protected readonly kindLabel = KIND_LABEL;

  protected readonly steps = computed(() => buildRecursionTrace(this.start()));
  protected readonly step = computed(() => this.steps()[this.player.index()]);
  protected readonly lines = computed(() => linesFor(TEMPLATE_CUENTA, this.step().anchor));
  protected readonly tone = computed(() => {
    const k = this.step().kind;
    return k === 'caso-base' ? 'valido' : k === 'retorno' ? 'retroceso' : 'neutro';
  });
  protected readonly frames = computed(() => {
    const st = this.step().stack;
    return st.map((n, i) => ({ n, active: i === st.length - 1 })).reverse();
  });
  protected readonly maxDepth = computed(() => this.start() + 1);

  constructor() {
    effect(() => {
      const len = this.steps().length;
      untracked(() => this.player.load(len, 0));
    });
  }

  protected setStart(e: Event): void {
    this.start.set(Number((e.target as HTMLSelectElement).value));
  }
}
