import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { Character } from '../../../shared/components/character/character';
import { Icon } from '../../../shared/components/icon/icon';
import { appearanceOf } from '../lab-view';
import { RULE_LABEL } from '../model/edu-types';
import { NIVEL_4 } from '../model/scenarios.data';
import { evaluate, firstFailure, isCompleteSolution } from '../model/validator';

interface LogEntry {
  readonly id: number;
  readonly tone: 'valido' | 'conflicto' | 'retroceso';
  readonly text: string;
}

/**
 * Práctica educativa: la persona hace el papel del algoritmo con el caso del
 * nivel 4. Solo se valida cada decisión con la `esValida` educativa; no hay
 * búsqueda automática.
 */
@Component({
  selector: 'hq-practice',
  imports: [Character, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './practice.html',
  styleUrl: './practice.scss',
})
export class Practice {
  protected readonly sc = NIVEL_4;
  protected readonly sol = signal<number[]>(Array(NIVEL_4.guests.length).fill(-1));
  protected readonly log = signal<LogEntry[]>([]);
  protected readonly attempts = signal({ podas: 0, retrocesos: 0 });
  private seq = 0;

  protected readonly pos = computed(() => {
    const i = this.sol().indexOf(-1);
    return i === -1 ? this.sc.guests.length : i;
  });
  protected readonly occ = computed(() => this.sc.tables.map((t) => this.sol().filter((m) => m === t.index).length));
  protected readonly guest = computed(() => this.sc.guests[this.pos()] ?? null);
  protected readonly done = computed(() => this.pos() === this.sc.guests.length);
  protected readonly valid = computed(() => this.done() && isCompleteSolution(this.sc, this.sol()));

  protected readonly options = computed(() => {
    if (this.done()) return [];
    return this.sc.tables.map((t) => {
      const failed = firstFailure(evaluate(this.sc, this.sol(), this.occ(), this.pos(), t.index));
      return { index: t.index, count: this.occ()[t.index], capacity: t.capacity, failed };
    });
  });
  protected readonly deadEnd = computed(() => !this.done() && this.options().every((o) => !!o.failed));

  protected readonly seats = computed(() =>
    this.sc.tables.map((t) => ({
      index: t.index,
      guests: this.sc.guests.filter((g) => this.sol()[g.pos] === t.index).map((g) => ({ name: g.name, appearance: appearanceOf(g) })),
    })),
  );

  protected appearance(pos: number) {
    return appearanceOf(this.sc.guests[pos]);
  }

  protected choose(mesa: number): void {
    const g = this.guest();
    if (!g) return;
    const failed = firstFailure(evaluate(this.sc, this.sol(), this.occ(), this.pos(), mesa));
    if (failed) {
      this.attempts.update((a) => ({ ...a, podas: a.podas + 1 }));
      this.add('conflicto', `Mesa ${mesa + 1} no válida para ${g.name}: ${RULE_LABEL[failed.rule].toLowerCase()} — ${failed.detail}.`);
      return;
    }
    this.sol.update((s) => s.map((m, i) => (i === g.pos ? mesa : m)));
    this.add('valido', `${g.name} se sienta en la mesa ${mesa + 1}: sol[${g.pos}] = ${mesa}.`);
  }

  protected undo(): void {
    const last = this.pos() - 1;
    if (last < 0) return;
    const g = this.sc.guests[last];
    const mesa = this.sol()[last];
    this.sol.update((s) => s.map((m, i) => (i === last ? -1 : m)));
    this.attempts.update((a) => ({ ...a, retrocesos: a.retrocesos + 1 }));
    this.add('retroceso', `Retroceso: ${g.name} deja la mesa ${mesa + 1}; sol[${last}] vuelve a -1.`);
  }

  protected restart(): void {
    this.sol.set(Array(this.sc.guests.length).fill(-1));
    this.log.set([]);
    this.attempts.set({ podas: 0, retrocesos: 0 });
  }

  private add(tone: LogEntry['tone'], text: string): void {
    this.log.update((l) => [{ id: ++this.seq, tone, text }, ...l].slice(0, 30));
  }
}
