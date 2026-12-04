import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ESTADO_TEXTO } from '../../core/interfaces/seating-engine.port';
import { SYSTEM_STATE_LABEL, SeatingSessionService } from '../../core/services/seating-session.service';
import { ComparisonView } from './comparison-view/comparison-view';

/** «¡Que vivan los novios!»: resultado vigente y comparación antes/después. */
@Component({
  selector: 'hq-results-page',
  imports: [ComparisonView, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pagina">
      <header class="portada">
        <p class="acto">Acto III · Que comience el caos</p>
        <h1>¡Que vivan los novios!</h1>
        @if (session.state() === 'resuelto' && session.vigente(); as cur) {
          <p class="entrada">
            {{ estado[cur.respuesta.estado] }}.
            @if (cur.tipo === 'reorganizacion') {
              {{ cur.respuesta.movimientos }} invitado(s) ya ubicados cambiaron de mesa{{ cur.respuesta.optimalidadDemostrada ? ', y el motor demostró que no se puede con menos' : '' }}.
            }
            Calculado por el motor Java el {{ fecha() }}.
          </p>
          <p class="estado">{{ label[session.state()] }}</p>
        } @else if (session.state() === 'sin-solucion') {
          <p class="entrada fallo">Ni el algoritmo pudo con esta familia: el motor demostró que no existe una distribución válida con estas restricciones.</p>
        } @else {
          <p class="entrada">{{ label[session.state()] }}. <a routerLink="/simulador">Ve al simulador</a> para consultar el último intento o volver a calcular.</p>
        }
      </header>
      @if (session.state() === 'resuelto') { <hq-comparison-view /> }
      <p class="enlaces"><a routerLink="/salon">Ver en el salón</a> · <a routerLink="/simulador">Volver al simulador</a></p>
    </div>
  `,
  styles: `
    .pagina { display: grid; gap: var(--sp-6); max-width: var(--ancho-max); margin: 0 auto; padding: var(--sp-7) var(--gutter) var(--sp-9); }
    .portada { display: grid; gap: var(--sp-3); }
    h1 { margin: 0; font-family: var(--font-display); font-size: var(--fs-3xl); font-weight: 600; line-height: var(--lh-title); }
    .acto { margin: 0; font-family: var(--font-display); font-style: italic; font-size: var(--fs-md); color: var(--c-borgona); }
    .entrada { margin: 0; max-width: var(--ancho-texto); }
    .fallo { padding: var(--sp-3) var(--sp-4); border-left: 4px double var(--c-conflicto); background: var(--c-conflicto-velo); }
    .estado { margin: 0; font-size: var(--fs-sm); color: var(--c-texto-suave); }
    a { color: var(--c-borgona); }
    .enlaces { margin: 0; }
  `,
})
export class ResultsPage {
  protected readonly session = inject(SeatingSessionService);
  protected readonly estado = ESTADO_TEXTO;
  protected readonly label = SYSTEM_STATE_LABEL;
  protected readonly fecha = computed(() => {
    const f = this.session.current()?.fecha;
    return f ? new Date(f).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  });
}
