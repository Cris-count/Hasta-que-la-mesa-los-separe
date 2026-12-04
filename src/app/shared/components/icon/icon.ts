import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconName, iconShapes } from './icons';

/**
 * Icono de línea. Decorativo por defecto (aria-hidden);
 * con `label` se anuncia a lectores de pantalla.
 */
@Component({
  selector: 'hq-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--icon-size.px]': 'size()',
  },
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="stroke()"
      stroke-linecap="round"
      stroke-linejoin="round"
      [attr.aria-hidden]="label() ? null : 'true'"
      [attr.role]="label() ? 'img' : null"
      [attr.aria-label]="label() || null"
      focusable="false"
    >
      @for (s of shapes(); track $index) {
        @if (s.kind === 'circle') {
          <circle [attr.cx]="s.cx" [attr.cy]="s.cy" [attr.r]="s.r" />
        } @else {
          <path [attr.d]="s.d" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      width: var(--icon-size);
      height: var(--icon-size);
      flex: none;
    }
    svg {
      width: 100%;
      height: 100%;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(20);
  readonly stroke = input(1.6);
  readonly label = input<string>('');
  protected readonly shapes = computed(() => iconShapes(this.name()));
}
