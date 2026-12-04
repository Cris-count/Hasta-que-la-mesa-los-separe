import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BacktrackLab } from './backtrack-lab/backtrack-lab';
import { CustomCaseLab } from './custom/custom-case';
import { TEMPLATES } from './model/code-templates';
import { RULE_LABEL } from './model/edu-types';
import { LEVELS, LabLevel, professorQuestions } from './model/levels';
import { LabProgress } from './model/progress';
import { buildTrace } from './model/trace-builder';
import { RecursionLab } from './recursion-lab/recursion-lab';
import { Complexity } from './sections/complexity';
import { EsValidaExplainer } from './sections/es-valida-explainer';
import { Practice } from './sections/practice';
import { Reorganization } from './sections/reorganization';

export const LAB_SECTIONS = [
  { id: 'laboratorio', label: 'Laboratorio' },
  { id: 'tu-caso', label: 'Tu propio caso' },
  { id: 'esvalida', label: 'esValida' },
  { id: 'practica', label: 'Práctica' },
  { id: 'complejidad', label: 'Complejidad' },
] as const;

/**
 * Fase 04 · «El algoritmo al rescate».
 * El nivel se refleja en la URL (?nivel=3) para poder enlazarlo directamente.
 */
@Component({
  selector: 'hq-lab-page',
  imports: [RecursionLab, BacktrackLab, CustomCaseLab, EsValidaExplainer, Complexity, Reorganization, Practice],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lab-page.html',
  styleUrl: './lab-page.scss',
})
export class LabPage {
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly progress = inject(LabProgress);
  /** Parámetro de consulta `nivel` (enlazado por el router). */
  readonly nivel = input<string | undefined>();

  protected readonly levels = LEVELS;
  protected readonly sections = LAB_SECTIONS;
  protected readonly activeSection = signal<string>('laboratorio');
  protected readonly level = computed<LabLevel>(() => {
    const n = Number(this.nivel());
    return LEVELS.find((l) => l.n === n) ?? LEVELS[0];
  });
  protected readonly nextLevel = computed(() => LEVELS.find((l) => l.n === this.level().n + 1) ?? null);
  protected readonly trace = computed(() => (this.level().scenario ? buildTrace(this.level().scenario!) : null));
  protected readonly template = computed(() => TEMPLATES[this.level().scenario?.template ?? 'primera']);
  protected readonly start = computed(() => {
    const t = this.trace();
    return t ? Math.max(0, this.level().startAt(t.steps)) : 0;
  });
  protected readonly startNotice = computed(() =>
    this.level().n === 5 && this.start() > 0
      ? `La demostración empieza en el paso ${this.start() + 1}: los seis invitados del nivel 4 ya tienen mesa y llega Cristina. ` +
        'Los pasos anteriores (los mismos del nivel 4) se pueden revisar en la prueba de escritorio con «Mostrar la secuencia completa».'
      : null,
  );
  protected readonly doneCount = computed(() => this.progress.done().size);
  protected readonly questions = computed(() => {
    const sc = this.level().scenario;
    if (!sc) return [];
    return professorQuestions(sc).map((q, i) =>
      i === 3 && sc.rules.length ? { ...q, a: `Antes de la llamada recursiva se revisa: ${sc.rules.map((r) => RULE_LABEL[r].toLowerCase()).join(', ')}.` } : q,
    );
  });

  constructor() {
    const destroy = inject(DestroyRef);
    // Resalta en la barra la sección visible.
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) if (e.isIntersecting) this.activeSection.set(e.target.id);
        },
        { rootMargin: '-35% 0px -55% 0px' },
      );
      for (const s of LAB_SECTIONS) {
        const el = (this.host.nativeElement as HTMLElement).querySelector(`#${s.id}`);
        if (el) io.observe(el);
      }
      destroy.onDestroy(() => io.disconnect());
    });
  }

  protected select(n: number): void {
    this.router.navigate([], { queryParams: { nivel: n }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected goSection(e: Event, id: string): void {
    e.preventDefault();
    const el = (this.host.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!el) return;
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
    this.activeSection.set(id);
  }

  protected onLevelKey(e: KeyboardEvent, i: number): void {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (i + delta + LEVELS.length) % LEVELS.length;
    this.select(LEVELS[next].n);
    (e.currentTarget as HTMLElement).parentElement?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  }
}
