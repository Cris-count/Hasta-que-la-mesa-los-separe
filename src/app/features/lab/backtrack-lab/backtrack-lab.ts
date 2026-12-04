import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Icon } from '../../../shared/components/icon/icon';
import { CallStack } from '../call-stack/call-stack';
import { CodePanel } from '../code-panel/code-panel';
import { DecisionTree } from '../decision-tree/decision-tree';
import { DeskCheck } from '../desk-check/desk-check';
import { GuestsPanel } from '../guests-panel/guests-panel';
import { KIND_META } from '../lab-view';
import { LabScene } from '../lab-scene/lab-scene';
import { CodeTemplate, linesFor } from '../model/code-templates';
import { EduScenario } from '../model/edu-types';
import { LabHighlight } from '../model/lab-highlight';
import { LabPlayer } from '../model/lab-player';
import { LabProgress } from '../model/progress';
import { Trace } from '../model/trace-builder';
import { PlayerControls } from '../player-controls/player-controls';
import { Prediction } from '../prediction/prediction';
import { SolArray } from '../sol-array/sol-array';
import { LabTimeline } from '../timeline/timeline';

type TabId = 'arbol' | 'pila' | 'escritorio' | 'invitados' | 'historial';

const TABS: readonly { id: TabId; label: string }[] = [
  { id: 'arbol', label: 'Árbol de decisiones' },
  { id: 'pila', label: 'Pila de llamadas' },
  { id: 'escritorio', label: 'Prueba de escritorio' },
  { id: 'invitados', label: 'Invitados y restricciones' },
  { id: 'historial', label: 'Historial' },
];

/** Árboles más grandes no se dibujan (serían ilegibles); se indica y se usa la prueba de escritorio. */
export const MAX_TREE_NODES = 900;

/** Laboratorios visibles: los atajos de teclado van al que más ocupa la pantalla. */
const visibles = new Map<BacktrackLab, number>();

function activo(): BacktrackLab | null {
  let best: BacktrackLab | null = null;
  let ratio = 0;
  for (const [lab, r] of visibles) if (r > ratio) [best, ratio] = [lab, r];
  return best;
}

/**
 * ¿La tecla tiene un uso nativo en el elemento enfocado? Entonces no se intercepta:
 *  - escribir en campos (input, textarea, select, contenteditable): ninguna tecla;
 *  - Espacio en botones y enlaces (los activa);
 *  - flechas, Inicio y Fin en pestañas y deslizadores (los recorren).
 */
export function isNativeKey(t: EventTarget | null, key: string): boolean {
  const el = t as HTMLElement | null;
  if (!el || typeof el.closest !== 'function') return false;
  if (el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return true;
  if (key === ' ') return !!el.closest('button, a[href], summary, [role="button"], [role="tab"], [role="checkbox"]');
  return !!el.closest('[role="tab"], [role="tablist"], [role="slider"], [role="radiogroup"]');
}

/**
 * Visor del laboratorio. Muestra CUALQUIER traza con el mismo formato:
 * los guiones verificados de los niveles 2–5 o la traza real que devuelve el
 * motor Java en «Crea tu propio caso». Todo lo visible se deriva del paso
 * actual (una sola fuente de verdad: trace.steps + player.index()).
 */
@Component({
  selector: 'hq-backtrack-lab',
  imports: [Icon, PlayerControls, LabTimeline, Prediction, GuestsPanel, LabScene, CodePanel, SolArray, CallStack, DecisionTree, DeskCheck],
  providers: [LabHighlight],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './backtrack-lab.html',
  styleUrl: './backtrack-lab.scss',
  host: { '(document:keydown)': 'onKey($event)' },
})
export class BacktrackLab {
  readonly scenario = input.required<EduScenario>();
  readonly trace = input.required<Trace>();
  readonly template = input.required<CodeTemplate>();
  /** Primer paso que se muestra (el nivel 5 empieza donde terminó el 4). */
  readonly start = input(0);
  /** Nivel cuyo progreso se registra (null en los casos propios). */
  readonly progressLevel = input<number | null>(null);
  /** La traza llegó truncada (más eventos que maxEventos). */
  readonly truncated = input(false);
  /** Aviso sobre el inicio de la reproducción. */
  readonly startNotice = input<string | null>(null);

  protected readonly player = new LabPlayer();
  protected readonly highlight = inject(LabHighlight);
  private readonly progress = inject(LabProgress);
  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly tabs = TABS;
  protected readonly tab = signal<TabId>('arbol');
  protected readonly predict = signal(false);
  /** Los controles principales salieron de la vista: se muestra la barra flotante. */
  protected readonly floating = signal(false);
  private readonly controls = viewChild<ElementRef<HTMLElement>>('controles');

  protected readonly steps = computed(() => this.trace().steps);
  protected readonly step = computed(() => this.steps()[Math.min(this.player.index(), this.steps().length - 1)]);
  protected readonly previous = computed(() => {
    const i = this.player.index();
    return i > this.player.first() ? this.steps()[i - 1] : null;
  });
  protected readonly meta = computed(() => KIND_META[this.step().kind]);
  protected readonly lines = computed(() => linesFor(this.template(), this.step().anchor));
  protected readonly realCode = computed(() => !!this.template().file);
  protected readonly lineLabel = computed(() => {
    const l = this.lines();
    if (!l.length) return '';
    const base = (this.template().firstLine ?? 1) - 1;
    const a = l[0] + base;
    const b = l[l.length - 1] + base;
    return a === b ? `línea ${a}` : `líneas ${a}–${b}`;
  });
  protected readonly lineCode = computed(() => {
    const l = this.lines();
    return l.length ? this.template().lines[l[0] - 1].trim() : '';
  });
  protected readonly treeTooBig = computed(() => this.trace().tree.length > MAX_TREE_NODES);
  protected readonly fromEngine = computed(() => this.scenario().source === 'motor');

  protected readonly counters = computed(() => {
    const c = this.step().counters;
    return [
      { label: 'Llamadas', value: c.llamadas },
      { label: 'Podas', value: c.podas },
      { label: 'Asignaciones', value: c.asignaciones },
      { label: 'Retrocesos', value: c.retrocesos },
      { label: 'Soluciones', value: c.soluciones },
    ];
  });

  protected readonly history = computed(() =>
    this.steps()
      .slice(Math.max(this.player.first(), this.player.index() - 200), this.player.index() + 1)
      .map((s) => ({ index: s.index, text: s.text, meta: KIND_META[s.kind] }))
      .reverse(),
  );

  constructor() {
    effect(() => {
      const steps = this.steps();
      const start = this.start();
      untracked(() => {
        this.player.load(steps.length, start);
        this.highlight.clear();
      });
    });

    // Progreso: visto al avanzar un paso; completado al llegar al último.
    effect(() => {
      const n = this.progressLevel();
      const i = this.player.index();
      if (n === null || i <= this.player.first()) return;
      untracked(() => {
        this.progress.markSeen(n);
        if (this.player.atEnd()) this.progress.markDone(n);
      });
    });

    const destroy = inject(DestroyRef);
    destroy.onDestroy(() => visibles.delete(this));
    if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver(([e]) => visibles.set(this, e.isIntersecting ? e.intersectionRatio || 0.01 : 0), {
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      });
      io.observe(this.host.nativeElement);
      let barIo: IntersectionObserver | null = null;
      effect(() => {
        const el = this.controls()?.nativeElement;
        barIo?.disconnect();
        if (!el) return;
        barIo = new IntersectionObserver(([e]) => this.floating.set(!e.isIntersecting && (visibles.get(this) ?? 0) > 0), { threshold: 0 });
        barIo.observe(el);
      });
      destroy.onDestroy(() => {
        io.disconnect();
        barIo?.disconnect();
      });
    }
  }

  /** Atajos: Espacio, ← →, Inicio, Fin. No actúan mientras se escribe o sobre controles nativos. */
  protected onKey(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey || isNativeKey(e.target, e.key)) return;
    if (visibles.size && activo() !== this) return;
    const p = this.player;
    switch (e.key) {
      case ' ':
        p.toggle();
        break;
      case 'ArrowRight':
        p.next();
        break;
      case 'ArrowLeft':
        p.prev();
        break;
      case 'Home':
        p.toStart();
        break;
      case 'End':
        p.toEnd();
        break;
      default:
        return;
    }
    e.preventDefault();
  }

  protected jump(i: number): void {
    this.player.goTo(i);
  }

  protected scrollToControls(): void {
    this.controls()?.nativeElement.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  protected onTabKey(e: KeyboardEvent, i: number): void {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (i + delta + TABS.length) % TABS.length;
    this.tab.set(TABS[next].id);
    (e.currentTarget as HTMLElement).parentElement?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  }
}
