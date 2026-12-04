import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { WeddingDataService } from '../../core/services/wedding-data.service';
import { Character } from '../../shared/components/character/character';
import { Icon } from '../../shared/components/icon/icon';
import { IconName } from '../../shared/components/icon/icons';
import { LayoutLink, buildLayout, curve } from './map-layout';
import { RelationshipPanel } from './relationship-panel/relationship-panel';

export type EdgeType = 'union' | 'conflicto' | 'grave' | 'parentesco';

interface MapEdge {
  readonly id: string;
  readonly a: number;
  readonly b: number;
  readonly type: EdgeType;
  readonly d: string;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

/**
 * Pantalla 4 · Mapa de relaciones.
 * Grafo navegable: nodos = invitados; aristas = uniones, conflictos,
 * conflictos graves y parentescos. Zoom, desplazamiento y foco.
 */
@Component({
  selector: 'hq-relationship-map',
  imports: [RouterLink, Character, Icon, RelationshipPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './relationship-map.html',
  styleUrl: './relationship-map.scss',
  host: { '(document:keydown.escape)': 'selected.set(null)' },
})
export class RelationshipMap {
  private readonly data = inject(WeddingDataService);
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');

  /** Distribución derivada de los datos: se recalcula si cambian invitados o relaciones. */
  protected readonly layout = computed(() => {
    const links: LayoutLink[] = [
      ...this.data.kinship.map((k) => ({ a: k.a, b: k.b, kind: k.kind })),
      ...this.data.unions().filter((u) => u.kind === 'pareja').map((u) => ({ a: u.a, b: u.b, kind: 'pareja' as const })),
    ];
    return buildLayout(this.data.guests(), links);
  });
  protected readonly width = computed(() => this.layout().width);
  protected readonly height = computed(() => this.layout().height);
  /** Separadores verticales entre zonas. */
  protected readonly dividers = computed(() =>
    this.layout().zones.slice(1).map((z, i) => (this.layout().zones[i].x1 + z.x0) / 2),
  );
  protected readonly ctrlHint = signal(false);
  private hintTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly nodes = computed(() =>
    this.data.guests().map((g) => ({
      guest: g,
      ...this.layout().positions.get(g.id)!,
      external: this.layout().zoneById.get(g.id) === 'externo',
      grave: this.data.conflictsOf(g.id).some((c) => c.severity === 'grave'),
    })),
  );

  private readonly edges = computed<MapEdge[]>(() => {
    const pos = this.layout().positions;
    const p = (id: number) => pos.get(id)!;
    const list: MapEdge[] = [];
    for (const k of this.data.kinship) {
      list.push({ id: k.id, a: k.a, b: k.b, type: 'parentesco', d: curve(p(k.a), p(k.b), 0.04) });
    }
    for (const u of this.data.unions()) {
      list.push({ id: u.id, a: u.a, b: u.b, type: 'union', d: curve(p(u.a), p(u.b), -0.12) });
    }
    for (const c of this.data.conflicts()) {
      const type: EdgeType = c.severity === 'grave' ? 'grave' : 'conflicto';
      list.push({ id: c.id, a: c.a, b: c.b, type, d: curve(p(c.a), p(c.b), 0.16) });
    }
    return list;
  });

  protected readonly legend: readonly { type: EdgeType; label: string; icon: IconName }[] = [
    { type: 'union', label: 'Deben compartir mesa', icon: 'union' },
    { type: 'conflicto', label: 'Conflicto: mesas distintas', icon: 'conflicto' },
    { type: 'grave', label: 'Conflicto grave: ni mesas vecinas', icon: 'grave' },
    { type: 'parentesco', label: 'Parentesco', icon: 'invitados' },
  ];

  protected readonly shown = signal<Record<EdgeType, boolean>>({
    union: true,
    conflicto: true,
    grave: true,
    parentesco: true,
  });

  protected readonly counts = computed(() => {
    const out: Record<EdgeType, number> = { union: 0, conflicto: 0, grave: 0, parentesco: 0 };
    for (const e of this.edges()) out[e.type]++;
    return out;
  });

  /** Parámetro de consulta `invitado`: permite enlazar el mapa centrado en una persona. */
  readonly invitado = input<string | undefined>();

  protected readonly selected = signal<number | null>(null);

  /** Invitados conectados con el seleccionado (por las aristas visibles). */
  private readonly related = computed(() => {
    const id = this.selected();
    if (id === null) return null;
    const set = new Set<number>([id]);
    for (const e of this.visibleEdges()) {
      if (e.a === id) set.add(e.b);
      if (e.b === id) set.add(e.a);
    }
    return set;
  });

  private readonly visibleEdges = computed(() => this.edges().filter((e) => this.shown()[e.type]));

  /** Aristas a dibujar; las del seleccionado se marcan y van al final (encima). */
  protected readonly drawnEdges = computed(() => {
    const id = this.selected();
    const list = this.visibleEdges().map((e) => ({ ...e, active: id !== null && (e.a === id || e.b === id) }));
    // Orden de pintura: parentesco debajo, luego uniones, conflictos y activas.
    const rank: Record<EdgeType, number> = { parentesco: 0, union: 1, conflicto: 2, grave: 3 };
    return list.sort((x, y) => Number(x.active) - Number(y.active) || rank[x.type] - rank[y.type]);
  });

  protected isDim(id: number): boolean {
    const r = this.related();
    return r !== null && !r.has(id);
  }

  protected toggle(type: EdgeType): void {
    this.shown.update((s) => ({ ...s, [type]: !s[type] }));
  }

  protected select(id: number): void {
    this.selected.update((cur) => (cur === id ? null : id));
  }

  protected focusGuest(id: number): void {
    this.selected.set(id);
    // Centra el nodo si el mapa está ampliado.
    if (this.zoom() > 1) {
      const p = this.layout().positions.get(id)!;
      const s = this.scale();
      const vp = this.viewport().nativeElement;
      this.pan.set({ x: vp.clientWidth / 2 - p.x * s, y: vp.clientHeight / 2 - p.y * s });
    }
    queueMicrotask(() => this.viewport().nativeElement.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus({ preventScroll: true }));
  }

  // ── Zoom y desplazamiento ───────────────────────────────────────────
  private readonly viewportWidth = signal(0);
  /** Escala que ajusta todo el mapa al ancho disponible. */
  private readonly fit = computed(() => (this.viewportWidth() ? this.viewportWidth() / this.width() : 1));
  protected readonly zoom = signal(MIN_ZOOM);
  protected readonly pan = signal({ x: 0, y: 0 });
  private readonly scale = computed(() => this.fit() * this.zoom());
  protected readonly transform = computed(() => {
    const { x, y } = this.pan();
    return `translate(${x}px, ${y}px) scale(${this.scale()})`;
  });
  protected readonly zoomLabel = computed(() => `${Math.round(this.zoom() * 100)} %`);
  protected readonly canZoomIn = computed(() => this.zoom() < MAX_ZOOM);
  protected readonly canZoomOut = computed(() => this.zoom() > MIN_ZOOM);

  private drag: { x: number; y: number; px: number; py: number; moved: boolean } | null = null;

  constructor() {
    effect(() => {
      const raw = this.invitado();
      const id = raw === undefined ? NaN : Number(raw);
      if (Number.isInteger(id) && this.data.guest(id)) this.selected.set(id);
    });
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.viewport().nativeElement;
      const ro = new ResizeObserver(() => {
        this.viewportWidth.set(el.clientWidth);
        this.clampPan();
      });
      ro.observe(el);
      destroyRef.onDestroy(() => ro.disconnect());
    });
  }

  protected zoomBy(factor: number, origin?: { x: number; y: number }): void {
    const vp = this.viewport().nativeElement;
    const o = origin ?? { x: vp.clientWidth / 2, y: vp.clientHeight / 2 };
    const before = this.scale();
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.zoom() * factor));
    this.zoom.set(next);
    const ratio = this.scale() / before;
    const { x, y } = this.pan();
    this.pan.set({ x: o.x - (o.x - x) * ratio, y: o.y - (o.y - y) * ratio });
    this.clampPan();
  }

  protected resetView(): void {
    this.zoom.set(MIN_ZOOM);
    this.pan.set({ x: 0, y: 0 });
  }

  /** Rueda normal: desplaza la página. Ctrl + rueda: zoom del mapa. */
  protected onWheel(event: WheelEvent): void {
    if (!event.ctrlKey && !event.metaKey) {
      this.ctrlHint.set(true);
      clearTimeout(this.hintTimer);
      this.hintTimer = setTimeout(() => this.ctrlHint.set(false), 1600);
      return;
    }
    event.preventDefault();
    this.ctrlHint.set(false);
    const rect = this.viewport().nativeElement.getBoundingClientRect();
    this.zoomBy(event.deltaY < 0 ? 1.15 : 1 / 1.15, { x: event.clientX - rect.left, y: event.clientY - rect.top });
  }

  protected onPointerDown(event: PointerEvent): void {
    if ((event.target as HTMLElement).closest('.nodo') || event.button !== 0) return;
    const { x, y } = this.pan();
    this.drag = { x: event.clientX, y: event.clientY, px: x, py: y, moved: false };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.drag) return;
    const dx = event.clientX - this.drag.x;
    const dy = event.clientY - this.drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) this.drag.moved = true;
    if (this.drag.moved && this.zoom() > MIN_ZOOM) {
      this.pan.set({ x: this.drag.px + dx, y: this.drag.py + dy });
      this.clampPan();
    }
  }

  protected onPointerUp(): void {
    if (this.drag && !this.drag.moved) this.selected.set(null);
    this.drag = null;
  }

  protected onKeyPan(event: KeyboardEvent): void {
    const step = 60;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    if (event.key === '+' || event.key === '=') return this.zoomBy(1.25);
    if (event.key === '-') return this.zoomBy(0.8);
    const m = moves[event.key];
    if (!m || this.zoom() === MIN_ZOOM) return;
    event.preventDefault();
    this.pan.update((p) => ({ x: p.x + m[0], y: p.y + m[1] }));
    this.clampPan();
  }

  /** Evita perder el mapa fuera de la vista. */
  private clampPan(): void {
    const vp = this.viewport().nativeElement;
    const w = this.width() * this.scale();
    const h = this.height() * this.scale();
    const minX = Math.min(0, vp.clientWidth - w);
    const minY = Math.min(0, vp.clientHeight - h);
    const { x, y } = this.pan();
    this.pan.set({ x: Math.min(0, Math.max(minX, x)), y: Math.min(0, Math.max(minY, y)) });
  }
}
