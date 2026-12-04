import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ZONE_LABEL } from '../../../../core/services/wedding-data.service';
import { Icon } from '../../../../shared/components/icon/icon';
import { IconName } from '../../../../shared/components/icon/icons';
import { CRISTINA_SCENE_ID } from '../../model/demo-data';
import { LAYER_BIAS, WorldPoint, project, zIndexOf } from '../../model/iso';
import { TABLE_STATE_LABEL, TableVisualState, occupancyOf, tableVisualState } from '../../model/scene-state';
import { SalonStore } from '../../salon-store';
import { CameraState, centerOn, fitCamera, zoomAt } from '../camera';
import { FloorLink, FloorRing, HallFloor } from '../hall-floor/hall-floor';
import { HallDecor } from '../hall-decor/hall-decor';
import { SceneChair } from '../scene-chair/scene-chair';
import { SceneFigure } from '../scene-figure/scene-figure';
import { sceneFrame } from '../scene-geometry';
import { SceneTable } from '../scene-table/scene-table';

const STATE_ICON: Partial<Record<TableVisualState, IconName>> = {
  seleccionada: 'mesa',
  evaluacion: 'eleccion',
  conflicto: 'poda',
  valida: 'valido',
  reorganizada: 'reubicacion',
};

/** Estados que solo pueden venir de una secuencia de búsqueda (aquí, demostración). */
const SEARCH_STATES: readonly TableVisualState[] = ['evaluacion', 'conflicto', 'valida'];

/**
 * Escena isométrica del salón con su cámara. Composición por capas:
 * suelo/arquitectura (SVG) → objetos con profundidad (mesas, sillas,
 * personajes, decoración; z-index desde el punto de apoyo) → etiquetas.
 */
@Component({
  selector: 'hq-hall-scene',
  imports: [HallFloor, HallDecor, SceneTable, SceneChair, SceneFigure, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hall-scene.html',
  styleUrl: './hall-scene.scss',
})
export class HallScene {
  protected readonly store = inject(SalonStore);
  private readonly viewport = viewChild.required<ElementRef<HTMLDivElement>>('visor');

  protected readonly frame = computed(() => sceneFrame(this.store.layout()));
  protected readonly camera = signal<CameraState>({ scale: 0.5, tx: 0, ty: 0 });
  protected readonly smooth = signal(false);
  protected readonly wheelHint = signal(false);
  private readonly size = signal({ w: 800, h: 600 });
  private hintTimer = 0;

  protected readonly transform = computed(() => {
    const c = this.camera();
    return `translate(${c.tx}px, ${c.ty}px) scale(${c.scale})`;
  });
  /** Las etiquetas no bajan de un tamaño legible al alejar la cámara. */
  protected readonly labelScale = computed(() => Math.min(2.8, Math.max(1, 0.85 / this.camera().scale)));
  protected readonly zoomPercent = computed(() => Math.round(this.camera().scale * 100));

  protected readonly selectedTable = computed(() => {
    const sel = this.store.selection();
    if (sel?.kind === 'mesa') return sel.index;
    if (sel?.kind === 'invitado') return this.store.base().confirmed.get(sel.id) ?? null;
    return null;
  });

  protected readonly tables = computed(() => {
    const view = this.store.view();
    const sel = this.store.selection();
    const selTable = sel?.kind === 'mesa' ? sel.index : null;
    const ref = this.selectedTable();
    const nm = this.store.neighborMode();
    const refDef = ref === null ? null : this.store.layout().tables.find((t) => t.index === ref);
    const f = this.frame();
    return this.store.layout().tables.map((t) => {
      const state = tableVisualState(view, t.index, t.capacity, selTable === t.index);
      const label = project({ ...t.world, z: 1.6 });
      const neighbor: FloorRing['neighbor'] = !nm || !refDef ? null : t.index === ref ? 'seleccionada' : refDef.neighbors.includes(t.index) ? 'vecina' : 'no-vecina';
      return {
        t,
        state,
        z: zIndexOf(t.world, LAYER_BIAS.mueble),
        pos: project(t.world),
        lx: label.x + f.ox,
        ly: label.y + f.oy,
        occ: occupancyOf(view, t.index),
        icon: STATE_ICON[state] ?? null,
        stateLabel: TABLE_STATE_LABEL[state],
        isSearch: SEARCH_STATES.includes(state),
        neighbor,
        zone: ZONE_LABEL[t.zone],
      };
    });
  });

  protected readonly rings = computed<FloorRing[]>(() =>
    this.tables().map((x) => ({ index: x.t.index, world: x.t.world, radius: x.t.radius, state: x.state, neighbor: x.neighbor })),
  );

  protected readonly links = computed<FloorLink[]>(() => {
    if (!this.store.neighborMode()) return [];
    const ref = this.selectedTable();
    const byIndex = new Map(this.store.layout().tables.map((t) => [t.index, t]));
    const seen = new Set<string>();
    const out: FloorLink[] = [];
    for (const t of this.store.layout().tables)
      for (const n of t.neighbors) {
        const key = t.index < n ? `${t.index}-${n}` : `${n}-${t.index}`;
        const o = byIndex.get(n);
        if (seen.has(key) || !o) continue;
        seen.add(key);
        out.push({ a: t.world, b: o.world, active: ref !== null && (t.index === ref || n === ref) });
      }
    return out;
  });

  protected readonly chairs = computed(() => {
    const occ = this.store.occupiedChairs();
    return this.store.layout().chairs.map((c) => ({ c, pos: project(c.world), z: zIndexOf(c.world, LAYER_BIAS.silla), occupied: occ.has(c.id) }));
  });

  protected readonly figures = computed(() => {
    const sel = this.store.selection();
    return this.store.actors().map((a) => ({
      a,
      pos: project(a.world),
      selected: sel?.kind === 'invitado' && sel.id === a.person.id,
    }));
  });

  /** Nombres visibles: persona seleccionada, compañeros de la mesa seleccionada y pendientes. */
  protected readonly nameTags = computed(() => {
    const sel = this.store.selection();
    const table = this.selectedTable();
    const f = this.frame();
    return this.store
      .actors()
      .filter((a) => (sel?.kind === 'invitado' && sel.id === a.person.id) || (table !== null && a.tableIndex === table && a.status === 'mesa') || a.status === 'pendiente')
      .map((a) => {
        const head = project({ ...a.world, z: a.pose === 'sentado' ? 1.75 : 1.85 });
        return {
          id: a.person.id,
          name: a.person.name,
          x: head.x + f.ox,
          y: head.y + f.oy,
          pending: a.status === 'pendiente',
          selected: sel?.kind === 'invitado' && sel.id === a.person.id,
        };
      });
  });

  protected readonly bubble = computed(() => {
    const b = this.store.bubble();
    const a = b ? this.store.actorById().get(b.id) : undefined;
    if (!b || !a) return null;
    const p = project({ ...a.world, z: 2.35 });
    return { text: b.text, x: p.x + this.frame().ox, y: p.y + this.frame().oy };
  });

  protected readonly landmarks = computed(() => {
    const L = this.store.layout();
    const f = this.frame();
    const at = (w: WorldPoint, z: number) => {
      const p = project({ ...w, z });
      return { x: p.x + f.ox, y: p.y + f.oy };
    };
    return [
      { key: 'novios', label: 'Mesa de los novios', icon: 'anillos' as IconName, ...at(L.headTable.world, 2.6) },
      { key: 'pista', label: 'Pista de baile', icon: 'musica' as IconName, ...at(L.center, 0.15) },
      { key: 'entrada', label: 'Entrada principal', icon: 'entrada' as IconName, ...at(L.landmarks.entranceInside, 2.9) },
      { key: 'dj', label: 'DJ', icon: 'musica' as IconName, ...at(L.landmarks.dj, 2.2) },
      { key: 'pastel', label: 'Pastel', icon: 'corazon' as IconName, ...at(L.landmarks.cake, 2.4) },
      { key: 'servicio', label: 'Servicio', icon: 'copa' as IconName, ...at(L.landmarks.service, 1.9) },
    ];
  });

  protected readonly doorLit = computed(() => this.store.cristina() === 'llegando');

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.viewport().nativeElement;
      const ro = new ResizeObserver(() => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (w === this.size().w && h === this.size().h) return;
        this.size.set({ w, h });
        this.fit(false);
      });
      ro.observe(el);
      this.size.set({ w: el.clientWidth, h: el.clientHeight });
      this.fit(false);
      destroy.onDestroy(() => ro.disconnect());
    });
  }

  // ---------------- Cámara ----------------

  private move(next: CameraState, animate: boolean): void {
    this.smooth.set(animate && !matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.camera.set(next);
  }

  fit(animate = true): void {
    const f = this.frame();
    const s = this.size();
    this.move(fitCamera(f.width, f.height, s.w, s.h), animate);
  }

  zoom(factor: number): void {
    const s = this.size();
    this.move(zoomAt(this.camera(), factor, s.w / 2, s.h / 2), true);
  }

  /** Centra la cámara en un punto lógico del salón (mesa o invitado). */
  centerOnWorld(p: WorldPoint, minScale = 1.1): void {
    const sp = project(p);
    const f = this.frame();
    const s = this.size();
    this.move(centerOn(sp.x + f.ox, sp.y + f.oy, s.w, s.h, Math.max(minScale, this.camera().scale)), true);
  }

  centerOnTable(index: number): void {
    const t = this.store.layout().tables.find((x) => x.index === index);
    if (t) this.centerOnWorld({ x: t.world.x, y: t.world.y, z: 0.6 });
  }

  centerOnGuest(id: number): void {
    const a = this.store.actorById().get(id);
    if (a) this.centerOnWorld({ ...a.world, z: 0.8 }, 1.4);
  }

  // ---------------- Gestos ----------------

  private readonly pointers = new Map<number, { x: number; y: number }>();
  private dragStart: { x: number; y: number; cam: CameraState } | null = null;
  private pinch: { d: number; cam: CameraState; cx: number; cy: number } | null = null;
  private dragged = false;

  protected onPointerDown(e: PointerEvent): void {
    if ((e.target as Element).closest('.controles')) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.dragged = false;
    if (this.pointers.size === 1) this.dragStart = { x: e.clientX, y: e.clientY, cam: this.camera() };
    else if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const r = this.viewport().nativeElement.getBoundingClientRect();
      this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cam: this.camera(), cx: (a.x + b.x) / 2 - r.left, cy: (a.y + b.y) / 2 - r.top };
      this.dragStart = null;
    }
  }

  protected onPointerMove(e: PointerEvent): void {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pinch && this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      this.dragged = true;
      this.move(zoomAt(this.pinch.cam, d / this.pinch.d, this.pinch.cx, this.pinch.cy), false);
      return;
    }
    if (!this.dragStart) return;
    const dx = e.clientX - this.dragStart.x;
    const dy = e.clientY - this.dragStart.y;
    if (!this.dragged && Math.hypot(dx, dy) < 5) return;
    if (!this.dragged) this.viewport().nativeElement.setPointerCapture(e.pointerId);
    this.dragged = true;
    const c = this.dragStart.cam;
    this.move({ ...c, tx: c.tx + dx, ty: c.ty + dy }, false);
  }

  protected onPointerUp(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinch = null;
    if (this.pointers.size === 0) this.dragStart = null;
  }

  /** La rueda sola desplaza la página; Ctrl/⌘ + rueda (o el gesto de pellizco del trackpad) hace zoom. */
  protected onWheel(e: WheelEvent): void {
    if (!e.ctrlKey && !e.metaKey) {
      this.wheelHint.set(true);
      clearTimeout(this.hintTimer);
      this.hintTimer = window.setTimeout(() => this.wheelHint.set(false), 1600);
      return;
    }
    e.preventDefault();
    const r = this.viewport().nativeElement.getBoundingClientRect();
    this.move(zoomAt(this.camera(), Math.exp(-e.deltaY * 0.0022), e.clientX - r.left, e.clientY - r.top), false);
  }

  protected onKey(e: KeyboardEvent): void {
    const c = this.camera();
    const step = 70;
    const map: Record<string, () => void> = {
      ArrowLeft: () => this.move({ ...c, tx: c.tx + step }, true),
      ArrowRight: () => this.move({ ...c, tx: c.tx - step }, true),
      ArrowUp: () => this.move({ ...c, ty: c.ty + step }, true),
      ArrowDown: () => this.move({ ...c, ty: c.ty - step }, true),
      '+': () => this.zoom(1.25),
      '=': () => this.zoom(1.25),
      '-': () => this.zoom(0.8),
      '0': () => this.fit(),
    };
    const fn = map[e.key];
    if (fn) {
      e.preventDefault();
      fn();
    }
  }

  // ---------------- Selección ----------------

  protected pickTable(index: number): void {
    if (this.dragged) return;
    this.store.select({ kind: 'mesa', index });
  }

  protected pickGuest(id: number): void {
    if (this.dragged) return;
    this.store.select({ kind: 'invitado', id });
  }

  protected onBackground(e: MouseEvent): void {
    if (this.dragged) return;
    const t = e.target as Element;
    if (t === this.viewport().nativeElement || t.classList.contains('mundo') || t.closest('hq-hall-floor')) this.store.select(null);
  }

  protected readonly cristinaId = CRISTINA_SCENE_ID;
}
