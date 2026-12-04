import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, NavigationStart, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Monogram } from '../../shared/components/monogram/monogram';
import { Icon } from '../../shared/components/icon/icon';
import { ProgramMenu } from '../program-menu/program-menu';
import { ACTS, screenByPath, screensOfAct } from '../../core/navigation/program';

@Component({
  selector: 'hq-site-header',
  imports: [RouterLink, Monogram, Icon, ProgramMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './site-header.html',
  styleUrl: './site-header.scss',
})
export class SiteHeader {
  protected readonly acts = ACTS.map((a) => ({ ...a, first: screensOfAct(a.number)[0] }));
  /** Acto de la ruta actual (0 = portada o sistema de diseño). */
  protected readonly currentAct = signal(0);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('programa');

  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((e) => {
        if (e instanceof NavigationStart) this.close();
        if (e instanceof NavigationEnd) this.currentAct.set(screenByPath(e.urlAfterRedirects)?.act ?? 0);
      });
  }

  open(): void {
    this.dialog().nativeElement.showModal();
  }

  close(): void {
    const d = this.dialog().nativeElement;
    if (d.open) d.close();
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }
}
