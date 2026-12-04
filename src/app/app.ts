import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteHeader } from './layout/site-header/site-header';
import { SiteFooter } from './layout/site-footer/site-footer';
import { ActCurtain } from './layout/act-curtain/act-curtain';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SiteHeader, SiteFooter, ActCurtain],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="saltar-contenido" href="#contenido">Saltar al contenido</a>
    <hq-site-header />
    <main id="contenido" tabindex="-1">
      <router-outlet />
    </main>
    <hq-site-footer />
    <hq-act-curtain />
  `,
  styles: `
    main:focus {
      outline: none;
    }
  `,
})
export class App {}
