import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, computed, input, viewChild } from '@angular/core';
import { CodeTemplate } from '../model/code-templates';

/** Código Java con la línea del paso actual resaltada y su explicación. */
@Component({
  selector: 'hq-code-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="codigo" [attr.data-tono]="tone()">
      <figcaption>
        <span>{{ template().title }}</span>
        @if (template().file; as file) {
          <span class="aviso aviso--real">Código real · {{ fileName() }}, líneas {{ base() }}–{{ base() + template().lines.length - 1 }}</span>
        } @else {
          <span class="aviso">Molde educativo en Java · no es un programa completo</span>
        }
      </figcaption>
      <pre aria-label="Código Java" #pre><code>@for (line of template().lines; track $index; let i = $index) {<span class="linea" [class.activa]="isActive(i + 1)" [attr.aria-current]="isActive(i + 1) ? 'step' : null"><span class="num" aria-hidden="true">{{ i + base() }}</span>{{ line || ' ' }}</span>}</code></pre>
      @if (note()) {
        <p class="nota"><strong>Línea {{ active()[0] + base() - 1 }}.</strong> {{ note() }}</p>
      }
      <details class="detalle">
        <summary>Explicación línea por línea</summary>
        <ol>
          @for (n of template().notes; track $index; let i = $index) {
            @if (n) {
              <li [value]="i + base()"><code>{{ template().lines[i].trim() }}</code> — {{ n }}</li>
            }
          }
        </ol>
      </details>
    </figure>
  `,
  styleUrl: './code-panel.scss',
})
export class CodePanel {
  readonly template = input.required<CodeTemplate>();
  /** Líneas resaltadas (desde 1). */
  readonly active = input<readonly number[]>([]);
  /** Tono semántico del paso: poda, retroceso, eleccion, valido… */
  readonly tone = input('neutro');

  private readonly pre = viewChild<ElementRef<HTMLElement>>('pre');
  /** Número real de la primera línea (1 en los moldes). */
  protected readonly base = computed(() => this.template().firstLine ?? 1);
  protected readonly fileName = computed(() => this.template().file?.split('/').pop() ?? '');

  constructor() {
    // Lleva la línea activa a la vista DENTRO del bloque de código (no desplaza la página).
    afterRenderEffect(() => {
      const first = this.active()[0];
      const pre = this.pre()?.nativeElement;
      if (!pre || !first || pre.scrollHeight <= pre.clientHeight) return;
      const line = pre.querySelectorAll<HTMLElement>('.linea')[first - 1];
      if (!line) return;
      const top = line.offsetTop - pre.clientHeight / 3;
      pre.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
    });
  }

  protected readonly note = computed(() => {
    const first = this.active()[0];
    return first ? this.template().notes[first - 1] || this.template().notes[first] || '' : '';
  });

  protected isActive(line: number): boolean {
    return this.active().includes(line);
  }
}
