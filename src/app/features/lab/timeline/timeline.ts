import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { StepKind, TraceStep } from '../model/edu-types';
import { LabPlayer } from '../model/lab-player';

/** Color semántico de cada tipo de paso en la línea de tiempo (siempre con leyenda). */
export const MARK_TONE: Partial<Record<StepKind, string>> = {
  asignacion: 'valido',
  poda: 'conflicto',
  retroceso: 'retroceso',
  'sin-opciones': 'retroceso',
  solucion: 'solucion',
  llamada: 'eleccion',
  eleccion: 'eleccion',
};

export const isPoda = (s: TraceStep) => s.kind === 'poda';
export const isRetroceso = (s: TraceStep) => s.kind === 'retroceso' || s.kind === 'sin-opciones';
export const isSolucion = (s: TraceStep) => s.kind === 'solucion';

/**
 * Línea de tiempo de la traza: una marca por paso relevante, la posición
 * actual y saltos a la siguiente poda, retroceso o solución. Controla la
 * MISMA instancia de LabPlayer que los botones (no duplica estado).
 */
@Component({
  selector: 'hq-lab-timeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="linea">
      <svg class="marcas" viewBox="0 0 1000 20" preserveAspectRatio="none" aria-hidden="true">
        @for (m of marks(); track m.i) {
          <rect [attr.x]="m.x" y="2" [attr.width]="m.w" height="16" [attr.class]="'m m--' + m.tone" />
        }
        <rect class="cursor" [attr.x]="cursor()" y="0" width="4" height="20" />
      </svg>
      <input type="range" class="deslizador" [min]="player().first()" [max]="player().last()" [value]="player().index()"
        (input)="scrub($event)" aria-label="Línea de tiempo de la traza" [attr.aria-valuetext]="'Paso ' + (player().index() + 1) + ' de ' + steps().length" />
    </div>
    <div class="saltos" role="group" aria-label="Saltar a eventos">
      <button type="button" class="btn btn--sutil btn--compacto" (click)="go('poda')" [disabled]="!hasNext().poda">
        <i class="muestra muestra--conflicto"></i> Siguiente poda
      </button>
      <button type="button" class="btn btn--sutil btn--compacto" (click)="go('retroceso')" [disabled]="!hasNext().retroceso">
        <i class="muestra muestra--retroceso"></i> Siguiente retroceso
      </button>
      <button type="button" class="btn btn--sutil btn--compacto" (click)="go('solucion')" [disabled]="!hasNext().solucion">
        <i class="muestra muestra--solucion"></i> Ir a la solución
      </button>
    </div>
    <ul class="leyenda" aria-label="Leyenda de colores">
      <li><i class="muestra muestra--valido"></i> Asignación válida</li>
      <li><i class="muestra muestra--conflicto"></i> Poda</li>
      <li><i class="muestra muestra--retroceso"></i> Retroceso</li>
      <li><i class="muestra muestra--eleccion"></i> Decisión o llamada</li>
      <li><i class="muestra muestra--solucion"></i> Solución</li>
    </ul>
  `,
  styles: `
    :host { display: grid; gap: var(--sp-1); }
    .linea { position: relative; height: 22px; }
    .marcas { position: absolute; inset: 0; width: 100%; height: 100%; background: var(--c-linea-suave); border-radius: 3px; }
    .m--valido { fill: var(--c-valido); }
    .m--conflicto { fill: var(--c-conflicto); }
    .m--retroceso { fill: var(--c-retroceso); }
    .m--solucion { fill: var(--c-dorado); }
    .m--eleccion { fill: color-mix(in oklab, var(--c-borgona) 45%, transparent); }
    .cursor { fill: var(--c-chocolate); }
    .deslizador { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    .deslizador:focus-visible { opacity: 0.35; }
    .linea:has(.deslizador:focus-visible) { outline: 3px solid var(--c-foco); outline-offset: 2px; border-radius: 3px; }
    .saltos { display: flex; flex-wrap: wrap; gap: var(--sp-1); }
    .leyenda { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 2px var(--sp-3); font-size: var(--fs-xs); color: var(--c-texto-suave); }
    .leyenda li { display: inline-flex; align-items: center; gap: 4px; }
    .muestra { display: inline-block; width: 10px; height: 10px; border-radius: 2px; }
    .muestra--valido { background: var(--c-valido); }
    .muestra--conflicto { background: var(--c-conflicto); }
    .muestra--retroceso { background: var(--c-retroceso); }
    .muestra--solucion { background: var(--c-dorado); }
    .muestra--eleccion { background: var(--c-borgona); }
  `,
})
export class LabTimeline {
  readonly steps = input.required<readonly TraceStep[]>();
  readonly player = input.required<LabPlayer>();

  private readonly span = computed(() => Math.max(1, this.player().last() - this.player().first() + 1));
  private readonly x = (i: number) => ((i - this.player().first()) / this.span()) * 1000;

  protected readonly marks = computed(() => {
    const w = Math.max(1.5, 1000 / this.span() - 0.5);
    return this.steps()
      .filter((s) => s.index >= this.player().first() && MARK_TONE[s.kind])
      .map((s) => ({ i: s.index, x: this.x(s.index), w, tone: MARK_TONE[s.kind]! }));
  });

  protected readonly cursor = computed(() => Math.min(996, this.x(this.player().index())));

  protected readonly hasNext = computed(() => {
    const i = this.player().index();
    const rest = this.steps().slice(i + 1);
    return { poda: rest.some(isPoda), retroceso: rest.some(isRetroceso), solucion: rest.some(isSolucion) };
  });

  protected go(kind: 'poda' | 'retroceso' | 'solucion'): void {
    const pred = kind === 'poda' ? isPoda : kind === 'retroceso' ? isRetroceso : isSolucion;
    const steps = this.steps();
    this.player().jumpTo((i) => pred(steps[i]));
  }

  protected scrub(e: Event): void {
    this.player().goTo(Number((e.target as HTMLInputElement).value));
  }
}
