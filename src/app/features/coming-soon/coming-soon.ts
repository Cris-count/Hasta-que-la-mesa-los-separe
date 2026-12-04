import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ACTS, ProgramScreen } from '../../core/navigation/program';
import { Frame } from '../../shared/components/frame/frame';
import { Icon } from '../../shared/components/icon/icon';
import { Ornament } from '../../shared/components/ornament/ornament';

/**
 * Escena en preparación: página honesta para las pantallas de fases
 * posteriores. Dice qué incluirá y en qué fase, sin simular contenido.
 * `screen` llega desde los datos de la ruta (withComponentInputBinding).
 */
@Component({
  selector: 'hq-coming-soon',
  imports: [RouterLink, Frame, Icon, Ornament],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="contenedor preparacion" aria-labelledby="titulo-preparacion">
      <hq-frame>
        <div class="contenido">
          @if (act(); as a) {
            <p class="t-formula">Acto {{ a.numeral }} · {{ a.title }}</p>
          }
          <h1 id="titulo-preparacion">{{ screen().title }}</h1>
          <p class="t-lead">{{ screen().summary }}</p>

          <div class="tarjeta-reservado" aria-hidden="true">
            <span class="reservado__texto">Reservado</span>
            <span class="reservado__fase">Fase {{ screen().phase }}</span>
          </div>

          <hq-ornament variant="divisor" />

          <h2 class="incluye__titulo">Lo que tendrá esta escena</h2>
          <ul class="incluye">
            @for (item of screen().includes; track item) {
              <li><hq-icon name="rosa" [size]="18" /> {{ item }}</li>
            }
          </ul>

          <p class="t-nota">
            Esta escena se construye en la fase {{ screen().phase }} del plan de implementación. Mientras tanto,
            no mostramos contenido simulado.
          </p>

          <div class="acciones">
            <a routerLink="/" class="btn btn--secundario">
              <hq-icon name="flecha-izquierda" [size]="18" />
              Volver a la portada
            </a>
            <a routerLink="/sistema-de-diseno" class="btn btn--sutil">Ver el sistema de diseño</a>
          </div>
        </div>
      </hq-frame>
    </section>
  `,
  styles: `
    .preparacion {
      padding-top: var(--sp-6);
      max-width: 860px;
    }
    .contenido {
      display: grid;
      gap: var(--sp-4);
      justify-items: center;
      text-align: center;
    }
    h1 {
      font-size: var(--fs-3xl);
    }
    .tarjeta-reservado {
      display: grid;
      gap: 0.15rem;
      justify-items: center;
      padding: 1.1rem 2.2rem 0.9rem;
      margin-block: var(--sp-3);
      background: var(--c-blanco);
      border: 1px solid var(--c-linea);
      border-top: 10px solid var(--c-marfil-hondo);
      border-radius: var(--r-tarjeta);
      box-shadow: var(--sombra-papel);
      transform: rotate(-2deg);
    }
    .reservado__texto {
      font-family: var(--font-display);
      font-style: italic;
      font-size: var(--fs-xl);
      color: var(--c-borgona);
      line-height: 1;
    }
    .reservado__fase {
      font-size: var(--fs-xs);
      color: var(--c-texto-tenue);
    }
    .incluye__titulo {
      font-size: var(--fs-lg);
    }
    .incluye {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: var(--sp-2);
      text-align: left;
    }
    .incluye li {
      display: flex;
      gap: var(--sp-2);
      align-items: center;
    }
    .incluye hq-icon {
      color: var(--c-borgona);
    }
    .acciones {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--sp-3);
      margin-top: var(--sp-2);
    }
  `,
})
export class ComingSoon {
  readonly screen = input.required<ProgramScreen>();
  protected readonly act = computed(() => ACTS.find((a) => a.number === this.screen().act));
}
