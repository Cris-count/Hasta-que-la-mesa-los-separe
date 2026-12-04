import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WeddingDataService } from '../../core/services/wedding-data.service';
import { Expression } from '../../core/models';
import { Character, EXPRESSION_LABEL } from '../../shared/components/character/character';
import { EscortCard } from '../../shared/components/escort-card/escort-card';
import { Frame } from '../../shared/components/frame/frame';
import { Icon } from '../../shared/components/icon/icon';
import { ICONS, IconName } from '../../shared/components/icon/icons';
import { Monogram } from '../../shared/components/monogram/monogram';
import { Ornament } from '../../shared/components/ornament/ornament';
import { SemanticState, StateBadge } from '../../shared/components/state-badge/state-badge';

interface Swatch {
  name: string;
  hex: string;
  token: string;
  use: string;
  dark?: boolean;
}

/** FASE 01 — Referencia viva del sistema de diseño «Romance y caos». */
@Component({
  selector: 'hq-design-system',
  imports: [RouterLink, Character, EscortCard, Frame, Icon, Monogram, Ornament, StateBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './design-system.html',
  styleUrl: './design-system.scss',
})
export class DesignSystem {
  private readonly data = inject(WeddingDataService);

  protected readonly principal: Swatch[] = [
    { name: 'Borgoña', hex: '#722F37', token: '--c-borgona', use: 'Identidad y acciones primarias', dark: true },
    { name: 'Marfil', hex: '#F8F3EA', token: '--c-marfil', use: 'Fondo general' },
    { name: 'Dorado', hex: '#C5A46D', token: '--c-dorado', use: 'Bordes, ornamentos (nunca texto)' },
    { name: 'Chocolate oscuro', hex: '#302627', token: '--c-chocolate', use: 'Textos y contrastes', dark: true },
    { name: 'Rosa antiguo', hex: '#C97878', token: '--c-rosa', use: 'Elementos secundarios' },
    { name: 'Blanco cálido', hex: '#FFFCF5', token: '--c-blanco', use: 'Superficies y tarjetas' },
  ];

  protected readonly semantica: Swatch[] = [
    { name: 'Verde', hex: '#397A59', token: '--c-valido', use: 'Asignación válida', dark: true },
    { name: 'Rojo', hex: '#C43D45', token: '--c-conflicto', use: 'Conflicto y poda', dark: true },
    { name: 'Ámbar', hex: '#CA852D', token: '--c-retroceso', use: 'Retroceso' },
    { name: 'Azul', hex: '#4275B5', token: '--c-reubicado', use: 'Invitado reubicado', dark: true },
    { name: 'Gris cálido', hex: '#D8D0C4', token: '--c-disponible', use: 'Puesto disponible' },
  ];

  protected readonly states: SemanticState[] = [
    'eleccion', 'valido', 'conflicto', 'grave', 'poda', 'retroceso', 'reubicado', 'disponible', 'demo', 'no-conectado',
  ];

  protected readonly icons = Object.keys(ICONS) as IconName[];

  protected readonly expressions = Object.keys(EXPRESSION_LABEL) as Expression[];
  protected readonly expressionLabel = EXPRESSION_LABEL;
  protected readonly couple = this.data.couple;
  protected readonly model = this.data.guest(31)!; // Manuela: conoce todos los secretos
  protected readonly sample = [0, 6, 14, 18, 23, 39].map((id) => this.data.guest(id)!);

  // Formulario de muestra (sin envío): demuestra validaciones visuales.
  protected readonly nombre = signal('');
  protected readonly nombreTocado = signal(false);
}
