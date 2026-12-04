import { DataProvenance } from '../../../core/models';
import { HallLayout } from './hall-layout';

/**
 * Estado visual del salón, separado en tres capas que NO se mezclan:
 *  A. `search`    — estado lógico de una búsqueda en curso (provisional).
 *  B. reproducción — índice dentro de una lista de eventos (ver ScenePlayback).
 *  C. `confirmed` — distribución confirmada de la boda (mueve a los personajes).
 * Una asignación provisional de la búsqueda NUNCA mueve a un invitado.
 */
export interface SearchState {
  readonly evaluating: { readonly guestId: number; readonly tableIndex: number } | null;
  readonly restriction: { readonly guestId: number; readonly tableIndex: number; readonly restrictionId: string; readonly ok: boolean } | null;
  /** guestId → mesa provisional. */
  readonly provisional: ReadonlyMap<number, number>;
  readonly pruned: { readonly guestId: number; readonly tableIndex: number; readonly restrictionId: string } | null;
  readonly backtracked: number | null;
  readonly solutionFound: boolean;
}

export interface SceneState {
  readonly provenance: DataProvenance;
  /** guestId → índice de mesa confirmado (equivale a sol[]). */
  readonly confirmed: ReadonlyMap<number, number>;
  /** Invitados presentes en la escena sin mesa confirmada. */
  readonly pending: readonly number[];
  readonly relocated: readonly number[];
  readonly search: SearchState;
}

/** Eventos equivalentes a los que podrá emitir el motor Java (o una demostración). */
export type SceneEvent =
  | { readonly type: 'distribucion-inicial'; readonly assignment: ReadonlyArray<readonly [number, number]> }
  | { readonly type: 'invitado-nuevo'; readonly guestId: number }
  | { readonly type: 'sin-asignar'; readonly guestIds: readonly number[] }
  | { readonly type: 'mesa-evaluada'; readonly guestId: number; readonly tableIndex: number }
  | { readonly type: 'restriccion-evaluada'; readonly guestId: number; readonly tableIndex: number; readonly restrictionId: string; readonly ok: boolean }
  | { readonly type: 'asignacion-provisional'; readonly guestId: number; readonly tableIndex: number }
  | { readonly type: 'poda'; readonly guestId: number; readonly tableIndex: number; readonly restrictionId: string }
  | { readonly type: 'retroceso'; readonly guestId: number }
  | { readonly type: 'restaurar' }
  | { readonly type: 'solucion' }
  | { readonly type: 'nueva-distribucion'; readonly assignment: ReadonlyArray<readonly [number, number]> }
  | { readonly type: 'reubicados'; readonly guestIds: readonly number[] };

export const EMPTY_SEARCH: SearchState = {
  evaluating: null,
  restriction: null,
  provisional: new Map(),
  pruned: null,
  backtracked: null,
  solutionFound: false,
};

export function emptyScene(provenance: DataProvenance = 'demostracion'): SceneState {
  return { provenance, confirmed: new Map(), pending: [], relocated: [], search: EMPTY_SEARCH };
}

const without = (list: readonly number[], ids: readonly number[]) => list.filter((x) => !ids.includes(x));

/** Reductor puro: aplica un evento y devuelve un estado nuevo. */
export function applySceneEvent(state: SceneState, e: SceneEvent): SceneState {
  const s = state.search;
  switch (e.type) {
    case 'distribucion-inicial': {
      const confirmed = new Map(e.assignment);
      return { ...state, confirmed, pending: without(state.pending, [...confirmed.keys()]), relocated: [], search: EMPTY_SEARCH };
    }
    case 'invitado-nuevo':
      return state.pending.includes(e.guestId) ? state : { ...state, pending: [...state.pending, e.guestId] };
    case 'sin-asignar': {
      const confirmed = new Map(state.confirmed);
      for (const id of e.guestIds) confirmed.delete(id);
      return { ...state, confirmed, pending: [...without(state.pending, e.guestIds), ...e.guestIds] };
    }
    case 'mesa-evaluada':
      return { ...state, search: { ...s, evaluating: { guestId: e.guestId, tableIndex: e.tableIndex }, restriction: null, pruned: null, backtracked: null } };
    case 'restriccion-evaluada':
      return { ...state, search: { ...s, restriction: { guestId: e.guestId, tableIndex: e.tableIndex, restrictionId: e.restrictionId, ok: e.ok } } };
    case 'asignacion-provisional': {
      const provisional = new Map(s.provisional);
      provisional.set(e.guestId, e.tableIndex);
      return { ...state, search: { ...s, provisional, evaluating: null, pruned: null } };
    }
    case 'poda':
      return { ...state, search: { ...s, pruned: { guestId: e.guestId, tableIndex: e.tableIndex, restrictionId: e.restrictionId } } };
    case 'retroceso': {
      const provisional = new Map(s.provisional);
      provisional.delete(e.guestId);
      return { ...state, search: { ...s, provisional, backtracked: e.guestId, evaluating: null, pruned: null } };
    }
    case 'restaurar':
      return { ...state, search: EMPTY_SEARCH };
    case 'solucion':
      return { ...state, search: { ...s, solutionFound: true, evaluating: null, pruned: null } };
    case 'nueva-distribucion': {
      const confirmed = new Map(e.assignment);
      const relocated = [...confirmed].filter(([id, t]) => state.confirmed.has(id) && state.confirmed.get(id) !== t).map(([id]) => id);
      return { ...state, confirmed, pending: without(state.pending, [...confirmed.keys()]), relocated, search: EMPTY_SEARCH };
    }
    case 'reubicados':
      return { ...state, relocated: [...e.guestIds] };
  }
}

export function replay(events: readonly SceneEvent[], upTo = events.length, provenance: DataProvenance = 'demostracion'): SceneState {
  return events.slice(0, upTo).reduce(applySceneEvent, emptyScene(provenance));
}

export type TableVisualState =
  | 'disponible'
  | 'parcial'
  | 'completa'
  | 'seleccionada'
  | 'evaluacion'
  | 'conflicto'
  | 'valida'
  | 'reorganizada';

export const TABLE_STATE_LABEL: Record<TableVisualState, string> = {
  disponible: 'Disponible',
  parcial: 'Parcialmente ocupada',
  completa: 'Completa',
  seleccionada: 'Seleccionada',
  evaluacion: 'En evaluación',
  conflicto: 'Conflicto (poda)',
  valida: 'Asignación válida',
  reorganizada: 'Reorganizada',
};

export function occupancyOf(state: SceneState, tableIndex: number): number {
  let n = 0;
  for (const t of state.confirmed.values()) if (t === tableIndex) n++;
  return n;
}

/**
 * Estado visual de una mesa. Prioridad: selección (interfaz) > búsqueda
 * (evaluación, poda, provisional) > reorganización > ocupación confirmada.
 */
export function tableVisualState(state: SceneState, tableIndex: number, capacity: number, selected: boolean): TableVisualState {
  if (selected) return 'seleccionada';
  const s = state.search;
  if (s.pruned?.tableIndex === tableIndex) return 'conflicto';
  if (s.evaluating?.tableIndex === tableIndex) return 'evaluacion';
  if ([...s.provisional.values()].includes(tableIndex)) return 'valida';
  if (state.relocated.some((id) => state.confirmed.get(id) === tableIndex)) return 'reorganizada';
  const occ = occupancyOf(state, tableIndex);
  return occ === 0 ? 'disponible' : occ >= capacity ? 'completa' : 'parcial';
}

/**
 * Traduce la distribución confirmada (invitado → mesa) a sillas concretas.
 * Es una decisión puramente visual: el motor solo decide la mesa. Quien ya
 * tenía silla en esa mesa la conserva; el resto ocupa las libres en orden.
 */
export function seatGuests(
  layout: HallLayout,
  confirmed: ReadonlyMap<number, number>,
  previous: ReadonlyMap<number, string> = new Map(),
): { seats: Map<number, string>; overflow: number[] } {
  const seats = new Map<number, string>();
  const taken = new Set<string>();
  const chairsOf = new Map(layout.tables.map((t) => [t.index, t.chairs]));
  const overflow: number[] = [];
  const ids = [...confirmed.keys()].sort((a, b) => a - b);
  for (const id of ids) {
    const prev = previous.get(id);
    const table = confirmed.get(id)!;
    if (prev && chairsOf.get(table)?.some((c) => c.id === prev)) {
      seats.set(id, prev);
      taken.add(prev);
    }
  }
  for (const id of ids) {
    if (seats.has(id)) continue;
    const free = chairsOf.get(confirmed.get(id)!)?.find((c) => !taken.has(c.id));
    if (free) {
      seats.set(id, free.id);
      taken.add(free.id);
    } else overflow.push(id);
  }
  return { seats, overflow };
}

/**
 * Ajusta la capa C a una configuración nueva: se descartan asignaciones a
 * mesas inexistentes o de personas que ya no están, y quien no cabe en su
 * mesa (por ejemplo, porque bajó la capacidad) queda pendiente. No reubica.
 */
export function reconcileScene(state: SceneState, layout: HallLayout, presentIds: readonly number[]): SceneState {
  const present = new Set(presentIds);
  const tables = new Set(layout.tables.map((t) => t.index));
  const confirmed = new Map([...state.confirmed].filter(([id, t]) => present.has(id) && tables.has(t)));
  const dropped = [...state.confirmed.keys()].filter((id) => present.has(id) && !confirmed.has(id));
  const { overflow } = seatGuests(layout, confirmed);
  for (const id of overflow) confirmed.delete(id);
  const pending = [...state.pending.filter((id) => present.has(id) || id >= 100), ...dropped, ...overflow];
  return { ...state, confirmed, pending: [...new Set(pending)], relocated: state.relocated.filter((id) => confirmed.has(id)), search: EMPTY_SEARCH };
}

/**
 * Ubicación ILUSTRATIVA de pendientes en puestos libres (primer hueco).
 * No revisa restricciones; la interfaz lo advierte. Excluye a quien se indique
 * (por ejemplo, a Cristina, que espera al motor Java).
 */
export function placePendingIllustrative(state: SceneState, layout: HallLayout, exclude: readonly number[] = []): { state: SceneState; placed: number[] } {
  const free = new Map(layout.tables.map((t) => [t.index, t.capacity - occupancyOf(state, t.index)]));
  const confirmed = new Map(state.confirmed);
  const placed: number[] = [];
  for (const id of state.pending) {
    if (exclude.includes(id)) continue;
    const table = layout.tables.find((t) => (free.get(t.index) ?? 0) > 0);
    if (!table) break;
    confirmed.set(id, table.index);
    free.set(table.index, free.get(table.index)! - 1);
    placed.push(id);
  }
  return { state: { ...state, confirmed, pending: state.pending.filter((id) => !placed.includes(id)) }, placed };
}
