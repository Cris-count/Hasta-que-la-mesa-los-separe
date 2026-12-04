import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Ornamentos de papelería: separador floral con rosa central y
 * esquina de marco. Puramente decorativos (aria-hidden).
 */
@Component({
  selector: 'hq-ornament',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class]': "'hq-ornament--' + variant()" },
  template: `
    @switch (variant()) {
      @case ('divisor') {
        <svg viewBox="0 0 320 28" preserveAspectRatio="xMidYMid meet">
          <path class="hilo" d="M4 14 H118 M202 14 H316" />
          <path class="hilo" d="M118 14 c8 0 12 -7 18 -7 c4 0 5 4 2 5.5" />
          <path class="hilo" d="M202 14 c-8 0 -12 7 -18 7 c-4 0 -5 -4 -2 -5.5" />
          <path class="hilo" d="M118 14 c8 0 12 7 18 7" />
          <path class="hilo" d="M202 14 c-8 0 -12 -7 -18 -7" />
          <circle class="perla" cx="4" cy="14" r="2" />
          <circle class="perla" cx="316" cy="14" r="2" />
          <g transform="translate(160 14)">
            <path class="hoja" d="M-9 2 q-10 -1 -15 5 q10 2 15 -5z" />
            <path class="hoja" d="M9 2 q10 -1 15 5 q-10 2 -15 -5z" />
            <circle class="petalo" r="8.5" />
            <path class="espiral" d="M0.8 0 a0.8 0.8 0 1 1 -1.6 0 a2.4 2.4 0 1 1 4.8 0 a4 4 0 1 1 -8 0 a5.6 5.6 0 1 1 11.2 0" />
          </g>
        </svg>
      }
      @case ('rosa') {
        <svg viewBox="-20 -20 40 40">
          <path class="hoja" d="M-6 6 q-10 2 -13 10 q10 0 13 -10z" />
          <path class="hoja" d="M6 6 q10 2 13 10 q-10 0 -13 -10z" />
          <circle class="petalo" r="10" />
          <path class="espiral" d="M1 0 a1 1 0 1 1 -2 0 a3 3 0 1 1 6 0 a5 5 0 1 1 -10 0 a7 7 0 1 1 14 0" />
        </svg>
      }
      @case ('esquina') {
        <svg viewBox="0 0 64 64">
          <path class="hilo" d="M3 61 V22 C3 10 10 3 22 3 H61" />
          <path class="hilo fino" d="M9 55 V24 C9 15 15 9 24 9 H55" />
          <path class="hilo" d="M22 3 c0 9 -7 14 -12 10 c-3.5 -3 -1 -8 3.5 -6.5" />
          <path class="hoja" d="M30 9 q6 -6 13 -4 q-5 6 -13 4z" />
          <path class="hoja" d="M9 30 q-6 6 -4 13 q6 -5 4 -13z" />
          <circle class="perla" cx="61" cy="3" r="1.8" />
          <circle class="perla" cx="3" cy="61" r="1.8" />
        </svg>
      }
    }
  `,
  styles: `
    :host {
      display: block;
      line-height: 0;
    }
    :host(.hq-ornament--divisor) {
      width: min(100%, 320px);
      margin-inline: auto;
    }
    :host(.hq-ornament--rosa) {
      width: 40px;
    }
    :host(.hq-ornament--esquina) {
      width: 64px;
    }
    svg {
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .hilo {
      fill: none;
      stroke: var(--c-dorado);
      stroke-width: 1.2;
      stroke-linecap: round;
    }
    .fino {
      stroke-width: 0.7;
      opacity: 0.8;
    }
    .perla {
      fill: var(--c-dorado);
    }
    .hoja {
      fill: var(--c-dorado);
      opacity: 0.9;
    }
    .petalo {
      fill: var(--c-borgona);
    }
    .espiral {
      fill: none;
      stroke: color-mix(in oklab, var(--c-rosa) 70%, var(--c-blanco));
      stroke-width: 1;
      opacity: 0.85;
    }
  `,
})
export class Ornament {
  readonly variant = input<'divisor' | 'rosa' | 'esquina'>('divisor');
}
