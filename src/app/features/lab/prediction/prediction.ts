import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { Icon } from '../../../shared/components/icon/icon';
import { EduScenario, TraceStep } from '../model/edu-types';
import { LabPlayer } from '../model/lab-player';
import { CONCEPT_LABEL, PredictionStats, Question, questionFor } from '../model/prediction';

/**
 * Tarjeta del modo predicción. Cuando está activo, instala una guardia en el
 * reproductor: antes de mostrar un paso clave se detiene y pregunta. Al
 * responder se explica el motivo y se muestra el paso real.
 */
@Component({
  selector: 'hq-prediction',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (question(); as q) {
      <section class="pregunta" aria-live="polite" aria-labelledby="pq-titulo">
        <p class="eyebrow"><hq-icon name="info" [size]="16" /> ¿Qué crees que pasa? · {{ conceptLabel[q.concept] }}</p>
        <p id="pq-titulo" class="enunciado">{{ q.prompt }}</p>
        <div class="opciones" role="group" aria-label="Opciones">
          @for (o of q.options; track $index; let i = $index) {
            <button type="button" class="opcion" [disabled]="chosen() !== null"
              [class.opcion--correcta]="chosen() !== null && i === q.correct" [class.opcion--erronea]="chosen() === i && i !== q.correct"
              (click)="answer(i)">{{ o }}</button>
          }
        </div>
        @if (chosen() !== null) {
          <p class="veredicto" [attr.data-ok]="chosen() === q.correct">
            <strong>{{ chosen() === q.correct ? '¡Correcto!' : 'No exactamente.' }}</strong> {{ q.explanation }}
          </p>
          <button type="button" class="btn btn--primario btn--compacto" (click)="continue()" #cont>Ver el paso real</button>
        }
      </section>
    }
    <div class="marcador" aria-label="Resultados del modo predicción">
      <span>Respondidas <strong class="t-numero">{{ stats.answered() }}</strong></span>
      <span>Correctas <strong class="t-numero">{{ stats.correct() }}</strong></span>
      <span>Incorrectas <strong class="t-numero">{{ stats.wrong() }}</strong></span>
      <span>Aciertos <strong class="t-numero">{{ stats.percent() }} %</strong></span>
      @if (stats.toReinforce().length) { <span class="refuerzo">Repasa: {{ stats.toReinforce().join(', ') }}</span> }
      <button type="button" class="btn btn--sutil btn--compacto" (click)="stats.reset()" [disabled]="!stats.answered()">Reiniciar cuestionario</button>
    </div>
  `,
  styles: `
    :host { display: grid; gap: var(--sp-2); }
    .pregunta { display: grid; gap: var(--sp-2); padding: var(--sp-3); border: 2px solid var(--c-borgona); border-radius: var(--r-tarjeta); background: var(--c-borgona-velo); }
    .eyebrow { margin: 0; display: flex; gap: 6px; align-items: center; font-size: var(--fs-xs); color: var(--c-borgona); font-weight: 600; }
    .enunciado { margin: 0; font-family: var(--font-display); font-size: var(--fs-lg); font-weight: 600; }
    .opciones { display: grid; gap: var(--sp-1); grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }
    .opcion { text-align: left; padding: var(--sp-2) var(--sp-3); border: 1px solid var(--c-linea); border-radius: var(--r-control); background: var(--c-blanco); font: inherit; font-size: var(--fs-sm); cursor: pointer; color: inherit; }
    .opcion:hover:not(:disabled) { border-color: var(--c-borgona); }
    .opcion--correcta { border-color: var(--c-valido); background: var(--c-valido-velo); }
    .opcion--erronea { border-color: var(--c-conflicto); background: var(--c-conflicto-velo); }
    .veredicto { margin: 0; font-size: var(--fs-sm); }
    .veredicto[data-ok='true'] strong { color: var(--c-valido); }
    .veredicto[data-ok='false'] strong { color: var(--c-conflicto); }
    .marcador { display: flex; flex-wrap: wrap; gap: var(--sp-1) var(--sp-3); align-items: center; font-size: var(--fs-xs); color: var(--c-texto-suave); }
    .refuerzo { color: var(--c-retroceso-texto); }
  `,
})
export class Prediction {
  readonly scenario = input.required<EduScenario>();
  readonly steps = input.required<readonly TraceStep[]>();
  readonly player = input.required<LabPlayer>();
  readonly enabled = input(false);

  protected readonly stats = inject(PredictionStats);
  protected readonly conceptLabel = CONCEPT_LABEL;
  protected readonly question = signal<Question | null>(null);
  protected readonly chosen = signal<number | null>(null);
  private readonly answered = new Set<number>();

  constructor() {
    effect(() => {
      const p = this.player();
      const on = this.enabled();
      const steps = this.steps();
      const sc = this.scenario();
      untracked(() => {
        this.answered.clear();
        this.question.set(null);
        this.chosen.set(null);
        p.guard = on
          ? (to) => {
              if (this.answered.has(to)) return true;
              const q = questionFor(sc, steps, to);
              if (!q) return true;
              this.question.set(q);
              this.chosen.set(null);
              return false;
            }
          : null;
      });
    });
    inject(DestroyRef).onDestroy(() => (this.player().guard = null));
  }

  protected answer(i: number): void {
    const q = this.question();
    if (!q || this.chosen() !== null) return;
    this.chosen.set(i);
    this.answered.add(q.step);
    this.stats.record(q.concept, i === q.correct);
  }

  protected continue(): void {
    const q = this.question();
    this.question.set(null);
    this.chosen.set(null);
    if (q && this.player().index() === q.step - 1) this.player().advance();
  }
}
