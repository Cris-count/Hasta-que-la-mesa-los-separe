import { Directive, ElementRef, OnDestroy, afterNextRender, inject, input } from '@angular/core';

/**
 * Aparición progresiva al entrar en pantalla. Respeta prefers-reduced-motion
 * (los estilos de .hq-revelar se anulan globalmente en ese caso).
 */
@Directive({
  selector: '[hqReveal]',
  host: {
    class: 'hq-revelar',
    '[style.--retraso]': "delay() + 'ms'",
  },
})
export class RevealDirective implements OnDestroy {
  readonly delay = input(0, { alias: 'hqReveal', transform: (v: unknown) => Number(v) || 0 });
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer?: IntersectionObserver;

  constructor() {
    afterNextRender(() => {
      const node = this.el.nativeElement;
      if (typeof IntersectionObserver === 'undefined') {
        node.classList.add('hq-revelar--visible');
        return;
      }
      this.observer = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              node.classList.add('hq-revelar--visible');
              this.observer?.disconnect();
            }
          }
        },
        { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
      );
      this.observer.observe(node);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
