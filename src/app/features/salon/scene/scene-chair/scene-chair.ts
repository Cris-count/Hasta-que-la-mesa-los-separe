import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ChairSide } from '../../model/hall-layout';

/**
 * Silla de banquete (capa 4). Se genera por cada puesto de la mesa; su punto
 * de apoyo es el centro del asiento sobre el suelo. Si mira hacia la mesa
 * desde el lado de la cámara («frente»), el respaldo queda delante del asiento.
 */
@Component({
  selector: 'hq-scene-chair',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-lado]': 'side()', '[class.ocupada]': 'occupied()' },
  template: `
    <svg width="30" height="62" viewBox="-15 -56 30 62" aria-hidden="true" focusable="false">
      <ellipse class="sombra" cx="0" cy="1" rx="11" ry="4.5" />
      <path class="pata" d="M-8,-22 L-8,0 M8,-22 L8,0 M-4,-20 L-4,2 M4,-20 L4,2" />
      @if (side() === 'frente') {
        <ellipse class="asiento" cx="0" cy="-23" rx="11" ry="5.2" />
        <path class="respaldo" d="M-9,-20 L-9,-46 Q0,-53 9,-46 L9,-20 Z" />
        <path class="cojin" d="M-6,-24 L-6,-43 Q0,-47 6,-43 L6,-24 Z" />
      } @else {
        <path class="respaldo" d="M-9,-26 L-9,-50 Q0,-57 9,-50 L9,-26 Z" />
        <path class="cojin" d="M-6,-28 L-6,-47 Q0,-51 6,-47 L6,-28 Z" />
        <ellipse class="asiento" cx="0" cy="-23" rx="11" ry="5.2" />
      }
    </svg>
  `,
  styles: `
    :host { position: absolute; left: 0; top: 0; width: 30px; height: 62px; margin: -56px 0 0 -15px; pointer-events: none; }
    svg { display: block; overflow: visible; }
    .sombra { fill: color-mix(in oklab, var(--c-chocolate) 20%, transparent); }
    .pata { stroke: var(--c-dorado); stroke-width: 1.6; stroke-linecap: round; }
    .asiento { fill: var(--c-blanco); stroke: var(--c-dorado); stroke-width: 1.2; }
    .respaldo { fill: var(--c-dorado); stroke: color-mix(in oklab, var(--c-dorado) 60%, var(--c-chocolate)); stroke-width: 0.8; }
    .cojin { fill: var(--c-borgona); }
    :host(.ocupada) .sombra { opacity: 0.5; }
  `,
})
export class SceneChair {
  readonly side = input.required<ChairSide>();
  readonly occupied = input(false);
}
