import { ZoneId } from '../../../core/models';
import { WorldPoint, distance } from './iso';
import { SceneTableDef } from './scene-config';

/** Lado de la silla respecto a la cámara (para el dibujo y la profundidad). */
export type ChairSide = 'frente' | 'lado' | 'fondo';

export interface ChairPlacement {
  /** Identificador estable: `m{índice de mesa}-s{asiento}`. */
  readonly id: string;
  readonly tableIndex: number;
  readonly seat: number;
  readonly world: WorldPoint;
  /** Ángulo (radianes, plano lógico) hacia el que mira la silla: el centro de su mesa. */
  readonly facing: number;
  readonly side: ChairSide;
}

export interface TablePlacement extends SceneTableDef {
  readonly world: WorldPoint;
  /** Radio del tablero en metros: crece con la capacidad. */
  readonly radius: number;
  /** Ángulo de la mesa alrededor de la pista (radianes). */
  readonly ringAngle: number;
  readonly chairs: readonly ChairPlacement[];
}

export interface LayoutAudit {
  /** true si la vecindad del modelo forma un único anillo y se pudo seguir. */
  readonly ringFromModel: boolean;
  /** Pares contiguos en el dibujo que el modelo NO considera vecinos. */
  readonly drawnNotNeighbors: readonly (readonly [number, number])[];
  /** Pares vecinos en el modelo que el dibujo NO pone contiguos. */
  readonly neighborsNotDrawn: readonly (readonly [number, number])[];
}

export interface HallLayout {
  /** Lado del salón cuadrado (m). */
  readonly size: number;
  readonly center: WorldPoint;
  readonly ringRadius: number;
  readonly innerAisle: number;
  readonly outerAisle: number;
  readonly danceHalf: number;
  readonly order: readonly number[];
  readonly tables: readonly TablePlacement[];
  readonly chairs: readonly ChairPlacement[];
  readonly headTable: { readonly world: WorldPoint; readonly length: number; readonly seats: readonly WorldPoint[] };
  readonly landmarks: {
    readonly arch: WorldPoint;
    readonly entrance: WorldPoint;
    /** Punto dentro del salón frente a la puerta. */
    readonly entranceInside: WorldPoint;
    readonly dj: WorldPoint;
    readonly cake: WorldPoint;
    readonly service: WorldPoint;
    readonly flowers: readonly WorldPoint[];
  };
  readonly audit: LayoutAudit;
}

const CHAIR_GAP = 0.62;
const CHAIR_DEPTH = 0.32;
const TABLE_AISLE = 1.6;

export function tableRadius(capacity: number): number {
  return 0.55 + 0.09 * capacity;
}

export function footprint(capacity: number): number {
  return tableRadius(capacity) + CHAIR_GAP + CHAIR_DEPTH;
}

/**
 * Sillas generadas a partir de la capacidad: repartidas en círculo alrededor
 * del tablero, simétricas respecto al eje de la cámara (diagonal x = y).
 */
export function generateChairs(tableIndex: number, center: WorldPoint, capacity: number): ChairPlacement[] {
  const r = tableRadius(capacity) + CHAIR_GAP;
  const step = (2 * Math.PI) / capacity;
  const base = Math.PI / 4 + step / 2;
  return Array.from({ length: capacity }, (_, seat) => {
    const a = base + seat * step;
    const world = { x: center.x + r * Math.cos(a), y: center.y + r * Math.sin(a) };
    const toCamera = Math.cos(a - Math.PI / 4);
    const side: ChairSide = toCamera > 0.35 ? 'frente' : toCamera < -0.35 ? 'fondo' : 'lado';
    return { id: `m${tableIndex}-s${seat}`, tableIndex, seat, world, facing: a + Math.PI, side };
  });
}

/**
 * Orden de las mesas alrededor de la pista siguiendo la VECINDAD DEL MODELO.
 * Si la vecindad no forma un único anillo, se usa el orden de índices y la
 * auditoría lo informa (no se cambian restricciones en silencio).
 */
export function ringOrder(tables: readonly SceneTableDef[]): { order: number[]; fromModel: boolean } {
  const byIndex = new Map(tables.map((t) => [t.index, t]));
  const sorted = [...tables].sort((a, b) => a.index - b.index);
  const isRing =
    tables.length >= 3 &&
    tables.every((t) => t.neighbors.length === 2 && t.neighbors.every((n) => byIndex.get(n)?.neighbors.includes(t.index)));
  if (isRing) {
    const start = sorted[0];
    // Se recorre hacia el vecino de menor índice para que la mesa 2 quede junto a la 1.
    let prev = start.index;
    let cur = Math.min(...start.neighbors);
    const order = [start.index];
    while (cur !== start.index && order.length <= tables.length) {
      order.push(cur);
      const next = byIndex.get(cur)!.neighbors.find((n) => n !== prev)!;
      prev = cur;
      cur = next;
    }
    if (order.length === tables.length) return { order, fromModel: true };
  }
  return { order: sorted.map((t) => t.index), fromModel: false };
}

export function auditNeighbors(tables: readonly SceneTableDef[], order: readonly number[]): LayoutAudit & { ringFromModel: boolean } {
  const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const drawn = new Set(order.map((t, i) => key(t, order[(i + 1) % order.length])));
  const model = new Set(tables.flatMap((t) => t.neighbors.map((n) => key(t.index, n))));
  const pairs = (s: Set<string>) => [...s].map((k) => k.split('-').map(Number) as unknown as readonly [number, number]);
  return {
    ringFromModel: false,
    drawnNotNeighbors: pairs(new Set([...drawn].filter((k) => !model.has(k)))),
    neighborsNotDrawn: pairs(new Set([...model].filter((k) => !drawn.has(k)))),
  };
}

const ZONE_RANK: Record<ZoneId, number> = { 'cerca-novios': 0, centro: 1, fondo: 2 };

/**
 * Calcula toda la geometría del salón a partir de las mesas del modelo.
 * Las mesas 1 y 2 (zona «cerca-novios») quedan junto a la mesa de los novios,
 * que está en el rincón del fondo; el anillo continúa según la vecindad.
 */
export function buildHallLayout(defs: readonly SceneTableDef[]): HallLayout {
  const { order, fromModel } = ringOrder(defs);
  const n = defs.length;
  const maxFoot = Math.max(...defs.map((t) => footprint(t.capacity)));
  const ringRadius = Math.max(7.5, (n * (2 * maxFoot + TABLE_AISLE)) / (2 * Math.PI));
  const c = ringRadius + maxFoot + 2.6;
  const center = { x: c, y: c };
  const step = (2 * Math.PI) / n;
  // El rincón de los novios está en la dirección (−1, −1): ángulo 225°.
  const towardCouple = (5 * Math.PI) / 4;
  const byIndex = new Map(defs.map((t) => [t.index, t]));

  // Las dos primeras del anillo quedan simétricas respecto a la mesa de los novios.
  const tables: TablePlacement[] = order.map((index, k) => {
    const def = byIndex.get(index)!;
    const ringAngle = towardCouple - step / 2 + k * step;
    const world = { x: c + ringRadius * Math.cos(ringAngle), y: c + ringRadius * Math.sin(ringAngle) };
    return { ...def, world, radius: tableRadius(def.capacity), ringAngle, chairs: generateChairs(index, world, def.capacity) };
  });
  tables.sort((a, b) => a.index - b.index);

  const audit = auditNeighbors(defs, order);
  const head = { x: 2.9, y: 2.9 };
  const diag = { x: Math.SQRT1_2, y: -Math.SQRT1_2 };
  const back = { x: -0.55 * Math.SQRT1_2, y: -0.55 * Math.SQRT1_2 };
  return {
    size: 2 * c,
    center,
    ringRadius,
    innerAisle: ringRadius - maxFoot - 0.75,
    outerAisle: ringRadius + maxFoot + 1.0,
    danceHalf: Math.max(2.2, (ringRadius - maxFoot - 1.5) / Math.SQRT2),
    order,
    tables,
    chairs: tables.flatMap((t) => t.chairs),
    headTable: {
      world: head,
      length: 2.4,
      seats: [-0.55, 0.55].map((d) => ({ x: head.x + back.x + d * diag.x, y: head.y + back.y + d * diag.y })),
    },
    landmarks: {
      arch: { x: 1.35, y: 1.35 },
      entrance: { x: 0.15, y: c },
      entranceInside: { x: 1.6, y: c },
      dj: { x: c + 4.2, y: 1.2 },
      cake: { x: c - 3.4, y: 1.1 },
      service: { x: 1.1, y: c + 4.6 },
      flowers: [
        { x: 0.6, y: 3.6 },
        { x: 3.6, y: 0.6 },
        { x: 0.6, y: c - 1.9 },
        { x: 0.6, y: c + 1.9 },
      ],
    },
    audit: { ...audit, ringFromModel: fromModel },
  };
}

/** Mesas ordenadas por zona para listas accesibles. */
export function tablesByZone(layout: HallLayout): TablePlacement[] {
  return [...layout.tables].sort((a, b) => ZONE_RANK[a.zone] - ZONE_RANK[b.zone] || a.index - b.index);
}

/** Distancia mínima entre dos sillas cualesquiera (para pruebas de solapamiento). */
export function minChairDistance(layout: HallLayout): number {
  let min = Infinity;
  const cs = layout.chairs;
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) min = Math.min(min, distance(cs[i].world, cs[j].world));
  return min;
}
