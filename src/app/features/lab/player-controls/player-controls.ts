import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input } from '@angular/core';
import { Icon } from '../../../shared/components/icon/icon';
import { LabPlayer, SPEEDS, SpeedId } from '../model/lab-player';

/**
 * Controles de reproducción. Manejan el índice del paso mostrado y el
 * temporizador de la reproducción automática.
 */
@Component({
  selector: 'hq-player-controls',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="controles" role="group" aria-label="Controles de la demostración">
      <button type="button" class="btn btn--sutil btn--compacto" (click)="player().toStart()" [disabled]="player().atStart()">
        <hq-icon name="paso-atras" [size]="16" /><hq-icon name="paso-atras" [size]="16" class="doble" />
        <span class="texto">Inicio</span>
      </button>
      <button type="button" class="btn btn--secundario btn--compacto" (click)="player().prev()" [disabled]="player().atStart()"
        title="Muestra el estado anterior de la reproducción (no es un retroceso del algoritmo)">
        <hq-icon name="paso-atras" [size]="16" /> <span class="texto">Paso anterior</span>
      </button>
      <button type="button" class="btn btn--primario btn--compacto reproducir" (click)="player().toggle()" [attr.aria-pressed]="player().playing()">
        <hq-icon [name]="player().playing() ? 'pausar' : 'reproducir'" [size]="16" />
        {{ player().playing() ? 'Pausar' : player().atEnd() ? 'Repetir' : 'Reproducir' }}
      </button>
      <button type="button" class="btn btn--secundario btn--compacto" (click)="player().next()" [disabled]="player().atEnd()">
        <span class="texto">Paso siguiente</span> <hq-icon name="paso-adelante" [size]="16" />
      </button>
      <button type="button" class="btn btn--sutil btn--compacto" (click)="player().toEnd()" [disabled]="player().atEnd()">
        <span class="texto">Final</span><hq-icon name="paso-adelante" [size]="16" /><hq-icon name="paso-adelante" [size]="16" class="doble" />
      </button>
      <button type="button" class="btn btn--sutil btn--compacto" (click)="player().reset()">
        <hq-icon name="reiniciar" [size]="16" /> <span class="texto">Reiniciar</span>
      </button>
      <label class="velocidad">
        <hq-icon name="velocidad" [size]="16" />
        <span class="solo-lectores">Velocidad</span>
        <select class="control" [value]="player().speed()" (change)="setSpeed($event)">
          @for (s of speeds; track s.id) {
            <option [value]="s.id" [selected]="player().speed() === s.id">{{ s.label }}</option>
          }
        </select>
      </label>
    </div>
    <div class="progreso">
      <span class="t-numero">Paso {{ player().index() - player().first() + 1 }} de {{ player().last() - player().first() + 1 }}</span>
      <div class="barra" role="progressbar" [attr.aria-valuenow]="player().index() - player().first() + 1"
        aria-valuemin="1" [attr.aria-valuemax]="player().last() - player().first() + 1" aria-label="Progreso de la demostración">
        <i [style.width.%]="player().progress() * 100"></i>
      </div>
    </div>
  `,
  styles: `
    :host { display: grid; gap: var(--sp-2); }
    .controles { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-1); }
    .doble { margin-left: -10px; }
    .velocidad { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; }
    .velocidad .control { padding-block: 0.3rem; min-width: 5rem; }
    .progreso { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: var(--sp-3); font-size: var(--fs-xs); }
    .barra { height: 4px; background: var(--c-linea-suave); border-radius: 2px; overflow: hidden; }
    .barra i { display: block; height: 100%; background: var(--c-borgona); transition: width var(--dur-rapida); }
    @media (max-width: 599.98px) { .texto { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); } }
  `,
})
export class PlayerControls {
  readonly player = input.required<LabPlayer>();
  protected readonly speeds = SPEEDS;

  constructor() {
    // Temporizador de la reproducción: se reinicia si cambia la velocidad.
    let timer: ReturnType<typeof setInterval> | undefined;
    effect(() => {
      const p = this.player();
      clearInterval(timer);
      if (p.playing()) timer = setInterval(() => p.tick(), p.interval());
    });
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected setSpeed(e: Event): void {
    this.player().setSpeed((e.target as HTMLSelectElement).value as SpeedId);
  }
}
