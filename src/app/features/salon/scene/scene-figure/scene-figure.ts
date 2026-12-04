import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Character } from '../../../../shared/components/character/character';
import { ActorView } from '../../salon-store';

/**
 * Personaje del salón (capa 5). Reutiliza el mismo SVG de la galería en pose
 * de cuerpo completo, a escala del salón (≈ 1,7 m de alto). El punto de apoyo
 * son los pies (de pie) o el asiento (sentado): de ahí sale su profundidad.
 * Convención teatral: todos miran a la cámara.
 */
@Component({
  selector: 'hq-scene-figure',
  imports: [Character],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.sentada]': "actor().pose === 'sentado'",
    '[class.seleccionada]': 'selected()',
    '[class.atenuada]': 'dimmed()',
    '[attr.data-estado]': 'actor().status',
  },
  template: `
    <span class="huella" aria-hidden="true"></span>
    <div class="recorte" (click)="pick.emit(actor().person.id)">
      <hq-character pose="cuerpo" [appearance]="actor().person.appearance" [expression]="actor().expression"
        [name]="actor().person.name" [flip]="actor().flip" />
    </div>
  `,
  styleUrl: './scene-figure.scss',
})
export class SceneFigure {
  readonly actor = input.required<ActorView>();
  readonly selected = input(false);
  readonly dimmed = input(false);
  readonly pick = output<number>();
}
