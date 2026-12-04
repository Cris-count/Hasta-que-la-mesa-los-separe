import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Monograma V & S. Concepto del logotipo: dos anillos entrelazados forman
 * el centro de una mesa redonda rodeada por seis puestos — el matrimonio
 * y la organización de los invitados en una sola marca.
 *
 * variant="sello": sello de lacre borgoña para invitaciones y portada.
 * variant="emblema": versión lineal para cabecera y pie.
 */
@Component({
  selector: 'hq-monogram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--mono-size.px]': 'size()', '[class.emblema]': "variant() === 'emblema'" },
  template: `
    <svg viewBox="0 0 120 120" role="img" [attr.aria-label]="label()">
      @if (variant() === 'sello') {
        <path [attr.d]="waxPath" class="lacre" />
        <path [attr.d]="waxPath" class="lacre-brillo" transform="translate(-2 -3) scale(1.0)" />
        <circle cx="60" cy="60" r="38" class="filete" />
        <circle cx="60" cy="60" r="35.5" class="filete filete--fino" />
      } @else {
        <circle cx="60" cy="60" r="38" class="filete-linea" />
      }
      @for (s of seats; track $index) {
        <circle [attr.cx]="s.x" [attr.cy]="s.y" r="3.6" class="puesto" />
      }
      <g class="anillos">
        <circle cx="53" cy="52" r="13" class="anillo anillo--a" />
        <circle cx="67" cy="52" r="13" class="anillo anillo--b" />
        <path d="M56.36 39.44 A13 13 0 0 1 62.96 43.64" class="anillo anillo--a" />
        <path d="M60 33.6 l2.4 -3 l2.4 3 l-2.4 2.6 Z" transform="translate(-2.4 -0.6)" class="diamante" />
      </g>
      <text x="60" y="88" text-anchor="middle" class="iniciales">V &amp; S</text>
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      width: var(--mono-size);
      height: var(--mono-size);
      flex: none;
    }
    svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .lacre {
      fill: var(--c-borgona);
      filter: drop-shadow(0 3px 4px color-mix(in oklab, var(--c-chocolate) 45%, transparent));
    }
    .lacre-brillo {
      fill: none;
      stroke: color-mix(in oklab, var(--c-rosa) 55%, transparent);
      stroke-width: 1.2;
      opacity: 0.5;
    }
    .filete {
      fill: none;
      stroke: var(--c-dorado);
      stroke-width: 1.4;
    }
    .filete--fino {
      stroke-width: 0.6;
      stroke-dasharray: 1.5 2.5;
    }
    .filete-linea {
      fill: var(--c-blanco);
      stroke: var(--c-dorado);
      stroke-width: 1.4;
    }
    .puesto {
      fill: var(--c-dorado);
    }
    :host(.emblema) .puesto {
      fill: var(--c-borgona);
    }
    .anillo {
      fill: none;
      stroke-width: 3.2;
      stroke-linecap: round;
    }
    .anillo--a {
      stroke: var(--c-dorado);
    }
    .anillo--b {
      stroke: var(--c-marfil);
    }
    :host(.emblema) .anillo--b {
      stroke: var(--c-borgona);
    }
    .diamante {
      fill: var(--c-blanco);
      stroke: var(--c-dorado);
      stroke-width: 0.8;
    }
    .iniciales {
      font-family: var(--font-display);
      font-style: italic;
      font-weight: 600;
      font-size: 17px;
      letter-spacing: 0.04em;
      fill: var(--c-dorado);
    }
    :host(.emblema) .iniciales {
      fill: var(--c-chocolate);
    }
  `,
})
export class Monogram {
  readonly variant = input<'sello' | 'emblema'>('sello');
  readonly size = input(96);
  readonly label = input('Monograma de Valentina y Sebastián');

  /** Seis puestos alrededor de la mesa-anillo. */
  protected readonly seats = Array.from({ length: 6 }, (_, k) => {
    const a = ((-90 + k * 60) * Math.PI) / 180;
    return { x: +(60 + 45 * Math.cos(a)).toFixed(2), y: +(60 + 45 * Math.sin(a)).toFixed(2) };
  });

  /** Contorno irregular de lacre (determinista, sin aleatoriedad). */
  protected readonly waxPath = (() => {
    const lobes = 15;
    const pts: string[] = [];
    for (let i = 0; i <= lobes * 4; i++) {
      const t = (i / (lobes * 4)) * Math.PI * 2;
      const r = 55 + 2.6 * Math.sin(t * lobes) + 1.2 * Math.sin(t * 4 + 1);
      pts.push(`${(60 + r * Math.cos(t)).toFixed(2)} ${(60 + r * Math.sin(t)).toFixed(2)}`);
    }
    return `M${pts.join(' L')} Z`;
  })();

}
