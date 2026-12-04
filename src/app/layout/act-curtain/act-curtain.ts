import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { ACTS, Act, screenByPath } from '../../core/navigation/program';
import { Ornament } from '../../shared/components/ornament/ornament';

/**
 * Telón entre actos: al pasar de un acto a otro aparece brevemente una
 * cartela con el número y el título del acto. No bloquea la interacción.
 */
@Component({
  selector: 'hq-act-curtain',
  imports: [Ornament],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (act(); as a) {
      <div class="telon" role="status" aria-live="polite">
        <div class="cartela">
          <p class="numeral">Acto {{ a.numeral }}</p>
          <hq-ornament variant="divisor" />
          <p class="titulo">{{ a.title }}</p>
        </div>
      </div>
    }
  `,
  styles: `
    .telon {
      position: fixed;
      inset: 0;
      z-index: var(--z-telon);
      display: grid;
      place-items: center;
      pointer-events: none;
      background: color-mix(in oklab, var(--c-borgona-hondo) 94%, transparent);
      animation: telon 1500ms var(--ease-elegante) forwards;
    }
    .cartela {
      text-align: center;
      display: grid;
      gap: var(--sp-3);
      color: var(--c-marfil);
      animation: cartela 1500ms var(--ease-elegante) forwards;
    }
    .numeral {
      font-family: var(--font-display);
      font-style: italic;
      font-size: var(--fs-lg);
      color: var(--c-dorado);
    }
    .titulo {
      font-family: var(--font-display);
      font-size: var(--fs-3xl);
      font-weight: 600;
      line-height: 1.1;
    }
    @keyframes telon {
      0% { clip-path: inset(0 0 100% 0); }
      22% { clip-path: inset(0 0 0 0); }
      74% { clip-path: inset(0 0 0 0); }
      100% { clip-path: inset(100% 0 0 0); }
    }
    @keyframes cartela {
      0%, 15% { opacity: 0; transform: translateY(12px); }
      32%, 70% { opacity: 1; transform: none; }
      100% { opacity: 0; transform: translateY(-8px); }
    }
    @media (prefers-reduced-motion: reduce) {
      .telon, .cartela { animation: none; display: none; }
    }
  `,
})
export class ActCurtain {
  protected readonly act = signal<Act | null>(null);
  private lastAct: number | null = null;
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    const router = inject(Router);
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        const screen = screenByPath(e.urlAfterRedirects);
        const actNumber = screen?.act ?? 0;
        const previous = this.lastAct;
        this.lastAct = actNumber;
        // No se muestra en la primera carga ni al volver a la portada.
        if (previous === null || actNumber === 0 || actNumber === previous) return;
        this.show(ACTS.find((a) => a.number === actNumber) ?? null);
      });
  }

  private show(act: Act | null): void {
    clearTimeout(this.timer);
    this.act.set(null);
    queueMicrotask(() => this.act.set(act));
    this.timer = setTimeout(() => this.act.set(null), 1550);
  }
}
