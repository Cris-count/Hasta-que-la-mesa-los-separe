import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Ornament } from '../ornament/ornament';

/**
 * Marco de invitación: filete dorado doble con esquinas ornamentadas.
 * Proyecta su contenido; no impone tipografía ni espaciado interior.
 */
@Component({
  selector: 'hq-frame',
  imports: [Ornament],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.hq-frame--papel]': "tone() === 'papel'" },
  template: `
    <hq-ornament variant="esquina" class="esquina esquina--si" />
    <hq-ornament variant="esquina" class="esquina esquina--sd" />
    <hq-ornament variant="esquina" class="esquina esquina--ii" />
    <hq-ornament variant="esquina" class="esquina esquina--id" />
    <div class="interior"><ng-content /></div>
  `,
  styles: `
    :host {
      --frame-pad: clamp(1.25rem, 0.6rem + 2.6vw, 3.25rem);
      position: relative;
      display: block;
      border: 1px solid var(--c-linea);
      border-radius: var(--r-marco);
    }
    :host::after {
      content: '';
      position: absolute;
      inset: 9px;
      border: 1px solid var(--c-linea-suave);
      pointer-events: none;
    }
    :host(.hq-frame--papel) {
      background: var(--c-blanco);
      box-shadow: var(--sombra-elevada);
    }
    .interior {
      position: relative;
      z-index: 1;
      padding: var(--frame-pad);
    }
    .esquina {
      position: absolute;
      z-index: 2;
      width: clamp(36px, 4vw, 58px);
      pointer-events: none;
    }
    .esquina--si { top: 4px; left: 4px; }
    .esquina--sd { top: 4px; right: 4px; transform: scaleX(-1); }
    .esquina--ii { bottom: 4px; left: 4px; transform: scaleY(-1); }
    .esquina--id { bottom: 4px; right: 4px; transform: scale(-1, -1); }
  `,
})
export class Frame {
  readonly tone = input<'papel' | 'transparente'>('papel');
}
