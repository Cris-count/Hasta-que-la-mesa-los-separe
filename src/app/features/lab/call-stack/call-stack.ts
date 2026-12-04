import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { EduScenario, TraceStep } from '../model/edu-types';

/**
 * Pila de llamadas: un marco por llamada activa de `backtrack(pos)`.
 * `pos` y `mesa` son variables locales de cada marco; `sol[]` y
 * `ocupacion[]` son compartidos por todas las llamadas.
 */
@Component({
  selector: 'hq-call-stack',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (event(); as e) {
      <p class="evento" [attr.data-tipo]="e.type">
        <strong>{{ e.type === 'entrada' ? 'Entrada:' : 'Retorno:' }}</strong> {{ e.text }}
      </p>
    }
    @if (frames().length) {
      <ol class="pila" aria-label="Pila de llamadas, de la más reciente a la más antigua">
        @for (f of frames(); track f.pos) {
          <li class="marco" [class.marco--activo]="f.active">
            <span class="firma"><code>backtracking(pos = {{ f.pos }})</code></span>
            <span class="estado">{{ f.active ? 'Activa' : 'En espera' }}</span>
            <span class="detalle">
              @if (f.pos < scenario().guests.length) {
                Ubicando a <strong>{{ f.guest }}</strong> ·
                variable local <code>mesa = {{ f.mesa === null ? '—' : f.mesa }}</code>
                @if (f.mesa !== null) { (Mesa {{ f.mesa + 1 }}) }
              } @else {
                Caso base: pos == sol.length, no hay a quién ubicar
              }
              @if (!f.active) { · esperando a que termine la llamada de arriba }
            </span>
          </li>
        }
      </ol>
    } @else {
      <p class="vacia">La pila está vacía: el método principal ya recuperó el control.</p>
    }
    <p class="aclaracion">
      Cada marco tiene sus propias variables locales <code>pos</code> y <code>mesa</code>.
      Los arreglos <code>sol[]</code> y <code>ocupacion[]</code> son uno solo, compartido por todas las llamadas:
      por eso hay que deshacer los cambios al volver.
    </p>
  `,
  styles: `
    :host { display: grid; gap: var(--sp-3); }
    code { font-family: var(--font-code); }
    .pila { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
    .marco {
      display: grid; grid-template-columns: auto 1fr; gap: 2px var(--sp-3); align-items: baseline;
      padding: var(--sp-2) var(--sp-3); border: 1px solid var(--c-linea); border-radius: var(--r-control);
      background: var(--c-blanco); font-size: var(--fs-sm); opacity: 0.78;
    }
    .marco--activo { opacity: 1; border: 2px solid var(--c-borgona); background: var(--c-borgona-velo); }
    .estado { justify-self: end; font-size: var(--fs-xs); font-weight: 600; }
    .detalle { grid-column: 1 / -1; font-size: var(--fs-xs); color: var(--c-texto-suave); }
    .evento { margin: 0; padding: var(--sp-2) var(--sp-3); border-left: 3px solid var(--c-valido); background: var(--c-valido-velo); font-size: var(--fs-sm); }
    .evento[data-tipo='retorno'] { border-left-color: var(--c-retroceso); background: var(--c-retroceso-velo); }
    .vacia, .aclaracion { margin: 0; font-size: var(--fs-xs); color: var(--c-texto-suave); max-width: 60ch; }
  `,
})
export class CallStack {
  readonly scenario = input.required<EduScenario>();
  readonly step = input.required<TraceStep>();
  readonly previous = input<TraceStep | null>(null);

  /** De la más reciente (arriba) a la más antigua. */
  protected readonly frames = computed(() => {
    const s = this.step();
    const guests = this.scenario().guests;
    return s.stack
      .map((f, i) => ({ pos: f.pos, mesa: f.mesa, guest: guests[f.pos]?.name ?? '', active: i === s.stack.length - 1 }))
      .reverse();
  });

  protected readonly event = computed(() => {
    const s = this.step();
    const prev = this.previous();
    const before = prev?.stack.length ?? 0;
    if (s.stack.length > before) {
      return { type: 'entrada', text: `se apila backtracking(${s.stack[s.stack.length - 1].pos}).` };
    }
    if (prev && s.stack.length < before) {
      const top = prev.stack[prev.stack.length - 1];
      return { type: 'retorno', text: `termina backtracking(${top.pos}) y se desapila; continúa la llamada que esperaba.` };
    }
    return null;
  });
}
