import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Character } from '../../../shared/components/character/character';
import { Icon } from '../../../shared/components/icon/icon';
import { Expression } from '../../../core/models';
import { appearanceOf, KIND_META } from '../lab-view';
import { EduGuest, EduScenario, RULE_LABEL, TraceStep } from '../model/edu-types';
import { LabHighlight } from '../model/lab-highlight';

interface SeatView {
  readonly x: number;
  readonly y: number;
  readonly guest: (EduGuest & { arrived: boolean; leaving: boolean }) | null;
}

/** Posición de la silla k de n alrededor de una mesa redonda (en % del recuadro). */
export function seatPosition(k: number, n: number): { x: number; y: number } {
  const a = -Math.PI / 2 + (2 * Math.PI * k) / Math.max(1, n);
  return { x: 50 + 41 * Math.cos(a), y: 50 + 41 * Math.sin(a) };
}

/**
 * Escena ilustrada del laboratorio: fila de espera, invitado actual, mesas
 * redondas con sillas y quién ocupa cada una. TODO se deriva del paso actual
 * de la traza (sol[], ocupacion[], tipo de paso); no hay estado propio.
 */
@Component({
  selector: 'hq-lab-scene',
  imports: [Character, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lab-scene.html',
  styleUrl: './lab-scene.scss',
})
export class LabScene {
  readonly scenario = input.required<EduScenario>();
  readonly step = input.required<TraceStep>();
  readonly previous = input<TraceStep | null>(null);

  protected readonly hl = inject(LabHighlight);
  protected readonly meta = computed(() => KIND_META[this.step().kind]);
  protected readonly ruleLabel = RULE_LABEL;
  protected readonly appearanceOf = appearanceOf;

  /** Invitado cuya mesa se decide en este paso (null en el caso base). */
  protected readonly current = computed(() => {
    const s = this.step();
    const g = this.scenario().guests[s.pos];
    return g && s.kind !== 'fin' && s.kind !== 'solucion' ? g : null;
  });

  /** El invitado actual está de pie junto a la mesa evaluada. */
  protected readonly visiting = computed(() => {
    const s = this.step();
    return s.mesa !== null && ['evaluar', 'poda', 'eleccion'].includes(s.kind) ? s.mesa : null;
  });

  protected readonly queue = computed(() => {
    const s = this.step();
    const cur = this.current();
    return this.scenario()
      .guests.filter((g) => s.sol[g.pos] === -1 && !(cur && g.key === cur.key && this.visiting() !== null))
      .map((g) => ({ ...g, isCurrent: !!cur && g.key === cur.key, justReturned: s.kind === 'retroceso' && g.pos === s.pos }));
  });

  protected readonly tables = computed(() => {
    const sc = this.scenario();
    const s = this.step();
    const prev = this.previous();
    return sc.tables.map((t) => {
      const seated = sc.guests.filter((g) => s.sol[g.pos] === t.index);
      const leaving = s.kind === 'retroceso' && s.mesa === t.index ? sc.guests[s.pos] : null;
      const seats: SeatView[] = Array.from({ length: t.capacity }, (_, k) => {
        const g = seated[k];
        return {
          ...seatPosition(k, t.capacity),
          guest: g ? { ...g, arrived: !!prev && prev.sol[g.pos] !== t.index, leaving: false } : null,
        };
      });
      if (leaving) {
        const free = seats.findIndex((x) => !x.guest);
        if (free >= 0) seats[free] = { ...seats[free], guest: { ...leaving, arrived: false, leaving: true } };
      }
      const evaluated = s.mesa === t.index && ['evaluar', 'poda', 'eleccion', 'asignacion', 'retroceso'].includes(s.kind);
      return {
        index: t.index,
        capacity: t.capacity,
        count: s.ocupacion[t.index],
        nearCouple: !!t.nearCouple,
        neighbors: t.neighbors.map((n) => n + 1),
        seats,
        evaluated,
        verdict: evaluated ? s.kind : null,
        solved: s.kind === 'solucion' || (s.kind === 'fin' && s.solutions.length > 0) || s.kind === 'retorno-exito',
      };
    });
  });

  protected readonly expression = computed((): Expression => {
    const k = this.step().kind;
    return k === 'poda' || k === 'sin-opciones' ? 'preocupacion' : k === 'eleccion' || k === 'asignacion' ? 'feliz' : 'tranquilo';
  });

  protected readonly banner = computed(() => {
    const s = this.step();
    const n = this.scenario().guests.length;
    if (s.kind === 'solucion') return { tone: 'solucion', text: `Caso base: pos == ${n}. Todos tienen mesa.` };
    if (s.kind === 'sin-opciones') return { tone: 'retroceso', text: `${this.scenario().guests[s.pos]?.name ?? ''} no encuentra mesa: hay que volver a la decisión anterior.` };
    if (s.kind === 'retroceso') return { tone: 'retroceso', text: `Se libera el puesto que había ocupado ${this.scenario().guests[s.pos]?.name ?? ''}.` };
    return null;
  });

  protected name(i: number): string {
    return `Mesa ${i + 1}`;
  }
}
