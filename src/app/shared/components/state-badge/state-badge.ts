import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { IconName } from '../icon/icons';

export type SemanticState =
  | 'eleccion'
  | 'valido'
  | 'conflicto'
  | 'grave'
  | 'poda'
  | 'retroceso'
  | 'reubicado'
  | 'disponible'
  | 'demo'
  | 'no-conectado';

const STATES: Record<SemanticState, { icon: IconName; label: string; chip: string }> = {
  eleccion: { icon: 'eleccion', label: 'Elección', chip: 'eleccion' },
  valido: { icon: 'valido', label: 'Asignación válida', chip: 'valido' },
  conflicto: { icon: 'conflicto', label: 'Conflicto', chip: 'conflicto' },
  grave: { icon: 'grave', label: 'Conflicto grave', chip: 'grave' },
  poda: { icon: 'poda', label: 'Poda', chip: 'conflicto' },
  retroceso: { icon: 'retroceso', label: 'Retroceso', chip: 'retroceso' },
  reubicado: { icon: 'reubicacion', label: 'Reubicado', chip: 'reubicado' },
  disponible: { icon: 'disponible', label: 'Puesto disponible', chip: 'disponible' },
  demo: { icon: 'demostracion', label: 'Demostración', chip: 'demo' },
  'no-conectado': { icon: 'no-conectado', label: 'Motor Java no conectado', chip: 'disponible' },
};

/** Estado semántico: icono + texto + color. Nunca solo color. */
@Component({
  selector: 'hq-state-badge',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="chip" [class]="'chip chip--' + def().chip">
      <hq-icon [name]="def().icon" [size]="15" [stroke]="1.9" />
      {{ text() || def().label }}
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
      max-width: 100%;
    }
    .chip {
      white-space: normal;
    }
  `,
})
export class StateBadge {
  readonly state = input.required<SemanticState>();
  readonly text = input('');
  protected readonly def = computed(() => STATES[this.state()]);
}
