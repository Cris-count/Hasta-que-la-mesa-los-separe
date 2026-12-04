import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TraceView } from './trace-view/trace-view';

/** Visualizador: la traza real de la última búsqueda del motor Java. */
@Component({
  selector: 'hq-visualizer-page',
  imports: [TraceView, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pagina">
      <header>
        <p class="acto">Acto III · Que comience el caos</p>
        <h1>Visualizador del algoritmo</h1>
        <p class="entrada">
          Cada paso es un evento emitido por el motor Java en la última búsqueda: invitado elegido, mesa evaluada,
          poda con la restricción que la causó, retroceso y solución. Para generar una traza nueva,
          usa el <a routerLink="/simulador">panel del simulador</a>.
        </p>
      </header>
      <hq-trace-view />
    </div>
  `,
  styles: `
    .pagina { display: grid; gap: var(--sp-6); max-width: 64rem; margin: 0 auto; padding: var(--sp-7) var(--gutter) var(--sp-9); }
    h1 { margin: 0; font-family: var(--font-display); font-size: var(--fs-3xl); font-weight: 600; line-height: var(--lh-title); }
    .acto { margin: 0; font-family: var(--font-display); font-style: italic; font-size: var(--fs-md); color: var(--c-borgona); }
    .entrada { max-width: var(--ancho-texto); color: var(--c-texto-suave); }
    a { color: var(--c-borgona); }
  `,
})
export class VisualizerPage {}
