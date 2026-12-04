import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../../shared/components/icon/icon';
import { IconName } from '../../../shared/components/icon/icons';
import { StateBadge } from '../../../shared/components/state-badge/state-badge';
import { RevealDirective } from '../../../shared/animations/reveal.directive';

interface Step {
  icon: IconName;
  tone: string;
  title: string;
  line: string;
  quote: string;
}

/**
 * Adelanto conceptual del backtracking. Es una explicación, no una
 * ejecución: no muestra métricas ni resultados del algoritmo.
 */
@Component({
  selector: 'hq-algorithm-teaser',
  imports: [RouterLink, Icon, StateBadge, RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './algorithm-teaser.html',
  styleUrl: './algorithm-teaser.scss',
})
export class AlgorithmTeaser {
  protected readonly steps: Step[] = [
    { icon: 'eleccion', tone: 'eleccion', title: 'Elegir', line: 'Tomar al invitado número pos y probar una mesa para sol[pos].', quote: 'A ver, ¿la mesa 3?' },
    { icon: 'valido', tone: 'valido', title: 'Validar y avanzar', line: 'Si cumple todas las restricciones, pasar a pos + 1.', quote: 'Por ahora, todo en calma.' },
    { icon: 'poda', tone: 'conflicto', title: 'Podar', line: 'Si una restricción falla, descartar la rama entera.', quote: 'Mejor no arriesgarnos.' },
    { icon: 'retroceso', tone: 'retroceso', title: 'Retroceder', line: 'Si ninguna mesa sirve, deshacer la decisión anterior.', quote: 'Reconsiderando decisiones.' },
    { icon: 'reubicacion', tone: 'reubicado', title: 'Reubicar', line: 'Con todos sentados, comparar con solAnterior[].', quote: '¡La boda está a salvo!' },
  ];
}
