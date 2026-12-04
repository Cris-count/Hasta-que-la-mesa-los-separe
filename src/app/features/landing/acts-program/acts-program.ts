import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ACTS, screensOfAct } from '../../../core/navigation/program';
import { Icon } from '../../../shared/components/icon/icon';
import { RevealDirective } from '../../../shared/animations/reveal.directive';

/** Los tres actos de la experiencia, presentados como un programa impreso. */
@Component({
  selector: 'hq-acts-program',
  imports: [RouterLink, Icon, RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="programa" aria-labelledby="titulo-programa">
      <div class="contenedor">
        <header class="encabezado" hqReveal>
          <p class="t-formula">Orden de la velada</p>
          <h2 id="titulo-programa">Una comedia en tres actos</h2>
        </header>
        <ol class="actos">
          @for (act of acts; track act.number; let i = $index) {
            <li class="acto" [hqReveal]="i * 140">
              <p class="acto__numeral" aria-hidden="true">{{ act.numeral }}</p>
              <h3 class="acto__titulo">
                <span class="solo-lectores">Acto {{ act.numeral }}: </span>{{ act.title }}
              </h3>
              <p class="acto__lema">{{ act.tagline }}</p>
              <ul class="escenas">
                @for (s of act.screens; track s.path) {
                  <li>
                    <a [routerLink]="'/' + s.path">{{ s.title }}</a>
                    <span class="fase">Fase {{ s.phase }}</span>
                  </li>
                }
              </ul>
              <a [routerLink]="'/' + act.screens[0].path" class="btn btn--sutil btn--compacto entrar">
                Entrar al acto {{ act.numeral }}
                <hq-icon name="flecha" [size]="16" />
              </a>
            </li>
          }
        </ol>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    .programa {
      padding-block: var(--sp-8);
      background: var(--c-borgona);
      color: var(--c-marfil);
      position: relative;
      margin-block: var(--sp-7);
    }
    .programa::before,
    .programa::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      height: 1px;
      background: var(--c-dorado);
    }
    .programa::before { top: 8px; }
    .programa::after { bottom: 8px; }
    .encabezado {
      text-align: center;
      display: grid;
      gap: var(--sp-2);
      margin-bottom: var(--sp-7);
    }
    .encabezado .t-formula {
      color: var(--c-dorado);
    }
    h2, h3 {
      color: var(--c-marfil);
    }
    .actos {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: var(--sp-7);
    }
    @media (min-width: 900px) {
      .actos {
        grid-template-columns: repeat(3, 1fr);
        gap: 0;
      }
      .acto + .acto {
        border-left: 1px solid color-mix(in oklab, var(--c-dorado) 45%, transparent);
      }
    }
    .acto {
      padding-inline: var(--sp-5);
      display: grid;
      align-content: start;
      gap: var(--sp-3);
    }
    .acto__numeral {
      font-family: var(--font-display);
      font-size: clamp(3.5rem, 2.5rem + 3vw, 5.5rem);
      line-height: 0.9;
      font-weight: 500;
      color: var(--c-dorado);
    }
    .acto__titulo {
      font-size: var(--fs-xl);
    }
    .acto__lema {
      color: color-mix(in oklab, var(--c-marfil) 82%, transparent);
      max-width: 26rem;
    }
    .escenas {
      list-style: none;
      margin: var(--sp-2) 0 0;
      padding: 0;
      display: grid;
      gap: var(--sp-2);
    }
    .escenas li {
      display: flex;
      align-items: baseline;
      gap: var(--sp-2);
    }
    .escenas li::after {
      content: '';
      order: 1;
      flex: 1;
      border-bottom: 1px dotted color-mix(in oklab, var(--c-dorado) 55%, transparent);
    }
    .escenas a {
      font-family: var(--font-display);
      font-size: var(--fs-md);
      color: var(--c-marfil);
      text-decoration: none;
    }
    .escenas a:hover {
      text-decoration: underline;
      text-decoration-color: var(--c-dorado);
    }
    .escenas a:focus-visible {
      outline: 2px solid var(--c-dorado);
      outline-offset: 2px;
    }
    .fase {
      order: 2;
      font-size: var(--fs-xs);
      color: color-mix(in oklab, var(--c-marfil) 70%, transparent);
      white-space: nowrap;
    }
    .entrar {
      justify-self: start;
      margin-top: var(--sp-2);
      --btn-fg: var(--c-dorado);
    }
    .entrar:hover {
      --btn-bg: color-mix(in oklab, var(--c-marfil) 10%, transparent);
    }
    .entrar:focus-visible {
      outline-color: var(--c-dorado);
    }
  `,
})
export class ActsProgram {
  protected readonly acts = ACTS.map((a) => ({ ...a, screens: screensOfAct(a.number) }));
}
