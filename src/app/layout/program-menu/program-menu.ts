import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '../../shared/components/icon/icon';
import { Ornament } from '../../shared/components/ornament/ornament';
import { ACTS, DESIGN_SYSTEM_SCREEN, PROGRAM, screensOfAct } from '../../core/navigation/program';

/** Menú principal con forma de programa impreso de la ceremonia. */
@Component({
  selector: 'hq-program-menu',
  imports: [RouterLink, RouterLinkActive, Icon, Ornament],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './program-menu.html',
  styleUrl: './program-menu.scss',
})
export class ProgramMenu {
  readonly closed = output<void>();
  protected readonly acts = ACTS.map((a) => ({ ...a, screens: screensOfAct(a.number) }));
  protected readonly cover = PROGRAM[0];
  protected readonly designSystem = DESIGN_SYSTEM_SCREEN;
}
