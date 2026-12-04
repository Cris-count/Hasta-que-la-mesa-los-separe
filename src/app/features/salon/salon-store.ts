import { DestroyRef, Injectable, computed, inject, signal, untracked } from '@angular/core';
import { Expression, GuestAppearance } from '../../core/models';
import { WeddingDataService } from '../../core/services/wedding-data.service';
import { SURPRISE_GUESTS } from '../../data/demonstration-scenarios/surprise-guests.data';
import { addTable, addTestGuest, configGuestIds, removeGuest, removeTable, setCapacity } from './model/config-edit';
import { CRISTINA_SCENE_ID, DEMO_STATE_EVENTS, illustrativeAssignment } from './model/demo-data';
import { ChairPlacement, HallLayout, buildHallLayout } from './model/hall-layout';
import { LAYER_BIAS, WorldPoint, project, zIndexOf } from './model/iso';
import {
  WALK_SPEED,
  approachPoint,
  pathLength,
  pointAt,
  receptionSpots,
  routeBetweenChairs,
  routeFromEntrance,
  routeFromFloor,
  routeToWaiting,
  waitingSpots,
} from './model/motion';
import { DEFAULT_CONFIG, SceneConfig, TEST_CONFIG } from './model/scene-config';
import {
  SceneEvent,
  SceneState,
  applySceneEvent,
  emptyScene,
  placePendingIllustrative,
  reconcileScene,
  seatGuests,
} from './model/scene-state';

export type PersonKind = 'caso' | 'prueba' | 'sorpresa';

export interface ScenePerson {
  readonly id: number;
  readonly name: string;
  readonly relation: string;
  readonly appearance: GuestAppearance;
  readonly mood: Expression;
  readonly kind: PersonKind;
}

export type Pose = 'sentado' | 'de-pie';
export type ActorStatus = 'mesa' | 'recepcion' | 'pendiente' | 'demostracion';

export interface ActorView {
  readonly person: ScenePerson;
  readonly world: WorldPoint;
  readonly pose: Pose;
  readonly flip: boolean;
  readonly chairId: string | null;
  readonly tableIndex: number | null;
  readonly status: ActorStatus;
  readonly expression: Expression;
  readonly z: number;
}

interface PoseOverride {
  readonly world: WorldPoint;
  readonly pose: Pose;
  readonly flip: boolean;
  readonly chairId?: string;
}

export type Selection = { readonly kind: 'mesa'; readonly index: number } | { readonly kind: 'invitado'; readonly id: number } | null;

export type CristinaPhase = 'ausente' | 'llegando' | 'presente';

const CRISTINA = SURPRISE_GUESTS.find((s) => s.key === 'cristina')!;

/**
 * Estado de la página del salón. Mantiene separadas las tres capas:
 *  A. `view().search`     — estado lógico de búsqueda (solo eventos).
 *  B. `playback`          — índice de reproducción de una secuencia de eventos.
 *  C. `base().confirmed`  — distribución confirmada; lo ÚNICO que sienta a
 *                           los personajes en sus sillas.
 * Además hay una capa puramente visual (`overrides`) para animaciones de
 * demostración, que nunca modifica A, B ni C.
 */
@Injectable()
export class SalonStore {
  private readonly data = inject(WeddingDataService);
  private readonly reduced =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Configuración y geometría ----
  readonly config = signal<SceneConfig>(DEFAULT_CONFIG);
  readonly layout = computed<HallLayout>(() => buildHallLayout(this.config().tables));

  // ---- Capa C (y pendientes) ----
  readonly base = signal<SceneState>(emptyScene());
  /** Asignaciones nuevas de la última ubicación ilustrativa de pendientes. */
  readonly newlyPlaced = signal<readonly number[]>([]);

  // ---- Capa B: reproducción de la secuencia de estados (demostración) ----
  readonly playback = signal<{ readonly events: readonly SceneEvent[]; readonly captions: readonly string[]; readonly index: number } | null>(null);
  /** Origen de la secuencia reproducida: escrita a mano o traza real de Java. */
  readonly playbackSource = signal<'demostracion' | 'motor-java'>('demostracion');

  /** Estado mostrado = capa C + eventos reproducidos hasta el índice actual. */
  readonly view = computed<SceneState>(() => {
    const pb = this.playback();
    const b = this.base();
    return pb ? pb.events.slice(0, pb.index).reduce(applySceneEvent, b) : b;
  });

  // ---- Interfaz ----
  readonly selection = signal<Selection>(null);
  readonly neighborMode = signal(false);
  readonly cristina = signal<CristinaPhase>('ausente');
  readonly announcement = signal('');
  readonly busy = signal<string | null>(null);
  readonly bubble = signal<{ readonly id: number; readonly text: string } | null>(null);
  private readonly overrides = signal<ReadonlyMap<number, PoseOverride>>(new Map());
  private readonly reactions = signal<ReadonlyMap<number, Expression>>(new Map());
  private hidden = signal<ReadonlySet<number>>(new Set());
  private token = 0;
  private raf = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopAll());
  }

  readonly hasDistribution = computed(() => this.base().confirmed.size > 0);

  /** Personas presentes: las de la configuración más Cristina si llegó. */
  readonly people = computed<ScenePerson[]>(() => {
    const cfg = this.config();
    const list: ScenePerson[] = [];
    for (const id of cfg.guestIds) {
      const g = this.data.guest(id);
      if (g) list.push({ id, name: g.name, relation: g.relation, appearance: g.appearance, mood: g.mood, kind: g.origin === 'agregado' ? 'sorpresa' : 'caso' });
    }
    for (const g of cfg.extraGuests) list.push({ id: g.id, name: g.name, relation: g.relation, appearance: g.appearance, mood: 'tranquilo', kind: 'prueba' });
    if (this.cristina() !== 'ausente') {
      list.push({ id: CRISTINA_SCENE_ID, name: CRISTINA.name, relation: 'Invitada inesperada', appearance: CRISTINA.appearance, mood: 'preocupacion', kind: 'sorpresa' });
    }
    return list;
  });

  readonly personById = computed(() => new Map(this.people().map((p) => [p.id, p])));

  private previousSeats = new Map<number, string>();
  /** Silla de cada persona con mesa confirmada (decisión visual estable). */
  readonly seating = computed(() => {
    const r = seatGuests(this.layout(), this.base().confirmed, untracked(() => this.previousSeats));
    this.previousSeats = r.seats;
    return r;
  });

  readonly chairById = computed(() => new Map(this.layout().chairs.map((c) => [c.id, c])));

  /** Sillas ocupadas visualmente en este momento (confirmadas o de demostración). */
  readonly occupiedChairs = computed(() => {
    const set = new Set(this.seating().seats.values());
    for (const o of this.overrides().values()) if (o.chairId && o.pose === 'sentado') set.add(o.chairId);
    return set;
  });

  readonly unassigned = computed(() => {
    const v = this.base();
    return this.people().filter((p) => !v.confirmed.has(p.id) && !v.pending.includes(p.id));
  });

  readonly pending = computed(() => this.base().pending.map((id) => this.personById().get(id)).filter((p): p is ScenePerson => !!p));

  readonly actors = computed<ActorView[]>(() => {
    const layout = this.layout();
    const seats = this.seating().seats;
    const chairs = this.chairById();
    const base = this.base();
    const over = this.overrides();
    const hidden = this.hidden();
    const reactions = this.reactions();
    const reception = new Map(this.unassigned().map((p, i, all) => [p.id, receptionSpots(layout, all.length)[i]]));
    const waitIds = base.pending.filter((id) => id !== CRISTINA_SCENE_ID);
    const waiting = new Map(waitIds.map((id, i) => [id, waitingSpots(layout, waitIds.length)[i]]));
    const cristinaSpot = routeToWaiting(layout).at(-1)!;
    const out: ActorView[] = [];
    for (const person of this.people()) {
      if (hidden.has(person.id)) continue;
      const o = over.get(person.id);
      const chairId = o ? (o.chairId ?? null) : (seats.get(person.id) ?? null);
      const chair = chairId ? chairs.get(chairId) : undefined;
      let world: WorldPoint;
      let pose: Pose = 'de-pie';
      let status: ActorStatus;
      if (o) {
        world = o.world;
        pose = o.pose;
        status = 'demostracion';
      } else if (chair) {
        world = chair.world;
        pose = 'sentado';
        status = 'mesa';
      } else if (person.id === CRISTINA_SCENE_ID) {
        world = cristinaSpot;
        status = 'pendiente';
      } else if (waiting.has(person.id)) {
        world = waiting.get(person.id)!;
        status = 'pendiente';
      } else {
        world = reception.get(person.id) ?? layout.center;
        status = 'recepcion';
      }
      out.push({
        person,
        world,
        pose,
        flip: o?.flip ?? false,
        chairId: pose === 'sentado' ? chairId : null,
        tableIndex: base.confirmed.get(person.id) ?? null,
        status,
        expression: reactions.get(person.id) ?? person.mood,
        z: zIndexOf(world, LAYER_BIAS.personaje),
      });
    }
    return out;
  });

  readonly actorById = computed(() => new Map(this.actors().map((a) => [a.person.id, a])));

  /** Personas con mesa confirmada, por mesa. */
  readonly guestsByTable = computed(() => {
    const m = new Map<number, ScenePerson[]>();
    for (const [id, t] of this.base().confirmed) {
      const p = this.personById().get(id);
      if (!p) continue;
      m.set(t, [...(m.get(t) ?? []), p]);
    }
    return m;
  });

  // ================= Acciones =================

  select(sel: Selection): void {
    this.selection.set(sel);
  }

  /** Cambia la configuración y ajusta la capa C sin reubicar a nadie. */
  setConfig(next: SceneConfig): void {
    if (next === this.config()) return;
    this.stopAll();
    this.config.set(next);
    const ids = [...configGuestIds(next), ...(this.cristina() !== 'ausente' ? [CRISTINA_SCENE_ID] : [])];
    this.base.update((s) => reconcileScene(s, this.layout(), ids));
    const sel = this.selection();
    if (sel?.kind === 'mesa' && !next.tables.some((t) => t.index === sel.index)) this.selection.set(null);
    if (sel?.kind === 'invitado' && !ids.includes(sel.id)) this.selection.set(null);
    this.announce(`Configuración aplicada: ${next.tables.length} mesas, ${this.layout().chairs.length} puestos y ${configGuestIds(next).length} invitados.`);
  }

  usePreset(id: 'boda' | 'prueba-9-mesas'): void {
    this.setConfig(id === 'boda' ? DEFAULT_CONFIG : TEST_CONFIG);
  }
  addTable(capacity: number): void {
    this.setConfig(addTable(this.config(), capacity));
  }
  removeTable(index: number): void {
    this.setConfig(removeTable(this.config(), index));
  }
  setCapacity(index: number, capacity: number): void {
    this.setConfig(setCapacity(this.config(), index, capacity));
  }
  addGuest(): void {
    const before = configGuestIds(this.config());
    this.setConfig(addTestGuest(this.config()));
    const added = configGuestIds(this.config()).filter((id) => !before.includes(id));
    // Si ya hay distribución, la persona nueva queda pendiente; si no, va a la recepción.
    if (this.hasDistribution()) for (const id of added) this.base.update((s) => applySceneEvent(s, { type: 'invitado-nuevo', guestId: id }));
  }
  removeGuest(id: number): void {
    this.setConfig(removeGuest(this.config(), id));
  }

  /** Distribución ILUSTRATIVA (no calculada). Los personajes caminan a sus sillas. */
  async showIllustrative(on: boolean): Promise<void> {
    this.stopAll();
    const layout = this.layout();
    const before = new Map(this.actors().map((a) => [a.person.id, a.world]));
    if (on) {
      const ids = this.people().filter((p) => p.kind !== 'sorpresa').map((p) => p.id);
      const assignment = illustrativeAssignment(layout, ids);
      this.base.update((s) => applySceneEvent(s, { type: 'distribucion-inicial', assignment }));
      this.announce('Distribución ilustrativa aplicada. No es un resultado del algoritmo: puede sentar juntas a personas en conflicto.');
    } else {
      const ids = [...this.base().confirmed.keys()];
      this.base.update((s) => ({ ...applySceneEvent(s, { type: 'sin-asignar', guestIds: ids }), pending: s.pending.filter((id) => id === CRISTINA_SCENE_ID) }));
      this.newlyPlaced.set([]);
      this.announce('Distribución retirada: los invitados vuelven a la recepción.');
    }
    if (this.reduced) return;
    // Animación: cada persona camina desde donde estaba hasta su nuevo lugar.
    const token = ++this.token;
    const walks: Promise<void>[] = [];
    for (const a of this.actors()) {
      const from = before.get(a.person.id);
      if (!from) continue;
      const chair = a.chairId ? this.chairById().get(a.chairId) : undefined;
      let path: WorldPoint[];
      if (on && chair) path = routeFromFloor(layout, from, chair);
      else if (!on && from && a.status === 'recepcion') {
        const prevChair = [...this.chairById().values()].find((c) => c.world.x === from.x && c.world.y === from.y);
        path = prevChair ? [...routeFromFloor(layout, a.world, prevChair)].reverse() : [from, a.world];
      } else continue;
      walks.push(this.walk(a.person.id, path, token, true, (a.person.id % 8) * 120));
    }
    this.busy.set('Los invitados se desplazan…');
    await Promise.all(walks);
    if (token === this.token) this.busy.set(null);
  }

  /** Ubica pendientes en puestos libres (ilustrativo). Cristina queda fuera. */
  placePending(): void {
    const { state, placed } = placePendingIllustrative(this.base(), this.layout(), [CRISTINA_SCENE_ID]);
    this.base.set(state);
    this.newlyPlaced.set(placed);
    this.announce(placed.length ? `Ubicación ilustrativa: ${placed.length} persona(s) ocupan puestos libres.` : 'No hay puestos libres o no hay pendientes para ubicar.');
  }

  /** Demostración de movimiento con una persona: entra, se sienta, cambia de mesa. */
  async movementDemo(personId: number): Promise<void> {
    this.stopAll();
    const layout = this.layout();
    const occupied = this.occupiedChairs();
    const freeByTable = layout.tables
      .map((t) => t.chairs.find((c) => !occupied.has(c.id)))
      .filter((c): c is ChairPlacement => !!c);
    if (freeByTable.length < 2) {
      this.announce('La demostración necesita puestos libres en dos mesas distintas.');
      return;
    }
    const a = freeByTable.find((c) => c.tableIndex === 6) ?? freeByTable[freeByTable.length - 2];
    const b = freeByTable.find((c) => c.tableIndex !== a.tableIndex && c.tableIndex === 7) ?? freeByTable.find((c) => c.tableIndex !== a.tableIndex)!;
    const name = this.personById().get(personId)?.name ?? 'Invitado';
    const token = ++this.token;
    const tableNo = (c: ChairPlacement) => layout.tables.find((t) => t.index === c.tableIndex)!.number;
    this.busy.set(`Demostración de movimiento: ${name}`);
    this.select({ kind: 'invitado', id: personId });
    this.announce(`${name} entra por la puerta principal.`);
    await this.walk(personId, routeFromEntrance(layout, a), token, false, 0);
    if (token !== this.token) return;
    this.announce(`${name} se sienta en la mesa ${tableNo(a)}.`);
    this.setOverride(personId, { world: a.world, pose: 'sentado', flip: false, chairId: a.id });
    if (!(await this.pause(1400, token))) return;
    this.announce(`${name} se levanta y cambia a la mesa ${tableNo(b)}.`);
    this.setOverride(personId, { world: approachPoint(layout, a), pose: 'de-pie', flip: false });
    if (!(await this.pause(500, token))) return;
    await this.walk(personId, routeBetweenChairs(layout, a, b), token, false, 0);
    if (token !== this.token) return;
    this.setOverride(personId, { world: b.world, pose: 'sentado', flip: false, chairId: b.id });
    if (!(await this.pause(1800, token))) return;
    this.clearOverride(personId);
    this.busy.set(null);
    this.announce(`Fin de la demostración: ${name} vuelve a su lugar. La distribución confirmada no cambió.`);
  }

  /** Llegada de Cristina: luz en la puerta, entra, espera. No se reorganiza nada. */
  async cristinaArrives(): Promise<void> {
    if (this.cristina() !== 'ausente') return;
    this.stopAll();
    const token = ++this.token;
    this.cristina.set('llegando');
    this.hidden.set(new Set([CRISTINA_SCENE_ID]));
    this.busy.set('Llega una invitada inesperada…');
    this.announce('Se encienden las luces de la entrada.');
    if (!(await this.pause(this.reduced ? 0 : 900, token))) return;
    this.hidden.set(new Set());
    const layout = this.layout();
    await this.walk(CRISTINA_SCENE_ID, routeToWaiting(layout), token, true, 0);
    if (token !== this.token) return;
    this.base.update((s) => applySceneEvent(s, { type: 'invitado-nuevo', guestId: CRISTINA_SCENE_ID }));
    this.cristina.set('presente');
    this.bubble.set({ id: CRISTINA_SCENE_ID, text: 'Tenemos un pequeño problema...' });
    this.reactions.set(new Map<number, Expression>([[0, 'sorpresa'], [1, 'enojo'], [2, 'celos']]));
    this.select({ kind: 'invitado', id: CRISTINA_SCENE_ID });
    this.busy.set(null);
    this.announce('Cristina llegó y queda pendiente de ubicación. El motor Java no está conectado: no se reorganiza a nadie.');
  }

  // ================= Motor Java =================

  /** Configuración real de la boda a partir de los datos editables. */
  weddingConfig(): SceneConfig {
    const tables = this.data.tables.map((t) => ({ index: t.index, number: t.number, capacity: t.capacity, zone: t.zone, neighbors: [...t.neighbors] }));
    const guestIds = this.data.guests().map((g) => g.id);
    return {
      id: 'boda',
      label: `Salón de la boda: ${tables.length} mesas y ${guestIds.length} invitados`,
      isTest: false,
      tables,
      guestIds,
      extraGuests: [],
    };
  }

  /** Vuelve a la boda real (datos editables) si la escena mostraba otra configuración. */
  syncWedding(): void {
    const next = this.weddingConfig();
    const cur = this.config();
    if (cur.isTest || JSON.stringify(cur.tables) !== JSON.stringify(next.tables) || cur.guestIds.join() !== next.guestIds.join()) {
      this.setConfig(next);
    }
  }

  /**
   * Aplica la distribución CONFIRMADA por el motor Java (capa C). Solo caminan
   * quienes cambian de mesa o son nuevos; el resto aparece en su silla.
   */
  async applyEngineDistribution(assignment: ReadonlyMap<number, number>, kind: 'inicial' | 'reorganizacion', moving: readonly number[]): Promise<void> {
    this.stopAll();
    this.playback.set(null);
    if (this.cristina() !== 'ausente') {
      this.cristina.set('ausente');
      this.bubble.set(null);
      this.reactions.set(new Map());
    }
    this.syncWedding();
    const layout = this.layout();
    const before = new Map(this.actors().map((a) => [a.person.id, a.world]));
    const pairs = [...assignment].filter(([id]) => this.personById().has(id));
    const event: SceneEvent = kind === 'inicial' || !this.hasDistribution()
      ? { type: 'distribucion-inicial', assignment: pairs }
      : { type: 'nueva-distribucion', assignment: pairs };
    this.base.update((s) => ({ ...applySceneEvent(s, event), provenance: 'motor-java' }));
    if (kind === 'reorganizacion') this.base.update((s) => applySceneEvent(s, { type: 'reubicados', guestIds: moving.filter((id) => s.confirmed.has(id)) }));
    this.newlyPlaced.set([]);
    const sinMesa = this.people().filter((p) => !assignment.has(p.id)).length;
    this.announce(
      `Distribución del motor Java aplicada: ${pairs.length} invitados sentados` +
        (kind === 'reorganizacion' ? `, ${moving.length} se desplazan.` : '.') +
        (sinMesa ? ` ${sinMesa} persona(s) sin mesa en esta distribución.` : ''),
    );
    if (this.reduced || !moving.length) return;
    const token = ++this.token;
    const walks: Promise<void>[] = [];
    const animate = new Set(kind === 'inicial' ? pairs.map(([id]) => id) : moving);
    for (const a of this.actors()) {
      if (!animate.has(a.person.id)) continue;
      const from = before.get(a.person.id);
      const chair = a.chairId ? this.chairById().get(a.chairId) : undefined;
      if (!from || !chair) continue;
      walks.push(this.walk(a.person.id, routeFromFloor(layout, from, chair), token, true, (walks.length % 10) * 140));
    }
    this.busy.set('Los invitados reubicados se desplazan…');
    await Promise.all(walks);
    if (token === this.token) this.busy.set(null);
  }

  /** Capa B con eventos REALES del motor (traza de la última búsqueda). */
  startEngineTrace(events: readonly SceneEvent[], captions: readonly string[]): void {
    this.stopAll();
    this.playbackSource.set('motor-java');
    this.playback.set({ events, captions, index: 0 });
  }

  /** Capa B: secuencia de estados de mesa escrita a mano. */
  startStateDemo(): void {
    this.playbackSource.set('demostracion');
    this.playback.set({ events: DEMO_STATE_EVENTS.map((d) => d.event), captions: DEMO_STATE_EVENTS.map((d) => d.caption), index: 0 });
  }
  stepStateDemo(delta: number): void {
    this.playback.update((p) => (p ? { ...p, index: Math.min(p.events.length, Math.max(0, p.index + delta)) } : p));
  }
  stopStateDemo(): void {
    this.playback.set(null);
  }

  /** Restaura la escena inicial de la configuración actual. */
  resetScene(): void {
    this.stopAll();
    this.base.set(emptyScene());
    this.playback.set(null);
    this.cristina.set('ausente');
    this.bubble.set(null);
    this.reactions.set(new Map());
    this.newlyPlaced.set([]);
    this.selection.set(null);
    this.previousSeats = new Map();
    this.announce('Escena restaurada.');
  }

  /** Detiene animaciones en curso y devuelve a cada persona a su lugar lógico. */
  stopAll(): void {
    this.token++;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const w of this.walking.values()) w.done();
    this.walking.clear();
    this.overrides.set(new Map());
    this.hidden.set(new Set());
    this.busy.set(null);
  }

  // ================= Animación =================

  private readonly walking = new Map<number, { path: WorldPoint[]; total: number; start: number; delay: number; release: boolean; done: () => void }>();

  /**
   * Hace caminar a una persona por la ruta. Con `release`, al llegar se
   * retira la capa visual y la persona queda donde dicta la capa C.
   * Con movimiento reducido, salta directamente al final.
   */
  private walk(id: number, path: WorldPoint[], token: number, release: boolean, delay: number): Promise<void> {
    if (this.reduced || path.length < 2) {
      if (release) this.clearOverride(id);
      else this.setOverride(id, { world: path.at(-1)!, pose: 'de-pie', flip: false });
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      if (token !== this.token) return resolve();
      this.walking.set(id, { path, total: pathLength(path), start: performance.now(), delay, release, done: resolve });
      this.setOverride(id, { world: path[0], pose: 'de-pie', flip: false });
      if (!this.raf) this.raf = requestAnimationFrame((t) => this.frame(t));
    });
  }

  private frame(now: number): void {
    const next = new Map(this.overrides());
    for (const [id, w] of this.walking) {
      const dist = Math.max(0, ((now - w.start - w.delay) / 1000) * WALK_SPEED);
      const { p, left } = pointAt(w.path, dist);
      if (dist >= w.total) {
        this.walking.delete(id);
        if (w.release) next.delete(id);
        else next.set(id, { world: p, pose: 'de-pie', flip: left });
        w.done();
      } else next.set(id, { world: p, pose: 'de-pie', flip: left });
    }
    this.overrides.set(next);
    this.raf = this.walking.size ? requestAnimationFrame((t) => this.frame(t)) : 0;
  }

  private pause(ms: number, token: number): Promise<boolean> {
    return new Promise((r) => setTimeout(() => r(token === this.token), ms));
  }

  private setOverride(id: number, o: PoseOverride): void {
    this.overrides.update((m) => new Map(m).set(id, o));
  }

  private clearOverride(id: number): void {
    this.overrides.update((m) => {
      const n = new Map(m);
      n.delete(id);
      return n;
    });
  }

  private announce(text: string): void {
    this.announcement.set(text);
  }
}

/** Posición en pantalla (relativa al origen del salón) para colocar un objeto. */
export function screenOf(p: WorldPoint): { x: number; y: number } {
  return project(p);
}
