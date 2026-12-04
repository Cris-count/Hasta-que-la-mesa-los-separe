import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Monogram } from '../../shared/components/monogram/monogram';

@Component({
  selector: 'hq-site-footer',
  imports: [RouterLink, Monogram],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="pie">
      <div class="contenedor pie__fila">
        <hq-monogram variant="emblema" [size]="56" label="" />
        <div class="pie__texto">
          <p class="lema">El amor es infinito. Los puestos disponibles, no.</p>
          <p class="t-nota">
            Proyecto académico de Estructuras de Datos · Ingeniería de Software. Todos los personajes son ficticios.
            Las distribuciones las calcula el motor de backtracking en Java; las demostraciones rotuladas son ilustrativas.
          </p>
        </div>
        <nav class="pie__enlaces" aria-label="Enlaces del pie">
          <a routerLink="/sistema-de-diseno">Sistema de diseño</a>
          <a routerLink="/detras-del-algoritmo">Detrás del algoritmo</a>
        </nav>
      </div>
    </footer>
  `,
  styles: `
    .pie {
      margin-top: var(--sp-9);
      padding-block: var(--sp-7);
      border-top: 1px solid var(--c-linea-suave);
      background: color-mix(in oklab, var(--c-marfil) 70%, var(--c-blanco));
    }
    .pie__fila {
      display: grid;
      gap: var(--sp-5);
      align-items: center;
    }
    @media (min-width: 900px) {
      .pie__fila {
        grid-template-columns: auto 1fr auto;
        gap: var(--sp-6);
      }
    }
    .pie__texto {
      display: grid;
      gap: var(--sp-2);
      max-width: 46rem;
    }
    .lema {
      font-family: var(--font-display);
      font-style: italic;
      font-size: var(--fs-lg);
      line-height: 1.25;
    }
    .pie__enlaces {
      display: flex;
      flex-wrap: wrap;
      gap: var(--sp-4);
      font-size: var(--fs-sm);
    }
  `,
})
export class SiteFooter {}
