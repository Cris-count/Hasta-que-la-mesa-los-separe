import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Tarjeta de mesa (escort card): la cartulina doblada que indica a cada
 * invitado su mesa. Se usa para cifras clave del caso.
 */
@Component({
  selector: 'hq-escort-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--inclinacion]': "tilt() + 'deg'" },
  template: `
    <div class="pliegue" aria-hidden="true"></div>
    <p class="valor t-numero">{{ value() }}</p>
    <p class="etiqueta">{{ label() }}</p>
    @if (note()) {
      <p class="nota">{{ note() }}</p>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: grid;
      justify-items: center;
      align-content: start;
      gap: 0.1rem;
      min-width: 7.5rem;
      padding: 1.1rem 1.1rem 0.9rem;
      background: var(--c-blanco);
      border: 1px solid var(--c-linea);
      border-radius: var(--r-tarjeta);
      box-shadow: var(--sombra-papel);
      rotate: var(--inclinacion, 0deg);
      text-align: center;
      transition: rotate var(--dur-media) var(--ease-teatral), translate var(--dur-media) var(--ease-teatral);
    }
    :host(:hover) {
      rotate: 0deg;
      translate: 0 -3px;
    }
    .pliegue {
      position: absolute;
      inset: 0 0 auto;
      height: 0.55rem;
      border-bottom: 1px dashed var(--c-linea);
      background: linear-gradient(var(--c-marfil-hondo), var(--c-blanco));
      border-radius: var(--r-tarjeta) var(--r-tarjeta) 0 0;
    }
    .valor {
      font-size: var(--fs-2xl);
      font-weight: 600;
      line-height: 1;
      color: var(--c-borgona);
      margin-top: 0.35rem;
    }
    .etiqueta {
      font-family: var(--font-display);
      font-style: italic;
      font-size: var(--fs-md);
      color: var(--c-chocolate);
      line-height: 1.2;
    }
    .nota {
      font-size: var(--fs-xs);
      color: var(--c-texto-tenue);
    }
  `,
})
export class EscortCard {
  readonly value = input.required<string | number>();
  readonly label = input.required<string>();
  readonly note = input('');
  readonly tilt = input(0);
}
