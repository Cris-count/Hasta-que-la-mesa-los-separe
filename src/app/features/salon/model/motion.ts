import { ChairPlacement, HallLayout } from './hall-layout';
import { WorldPoint, distance } from './iso';

/**
 * Rutas visuales sencillas (no es pathfinding ni tiene relación con el
 * backtracking). Los personajes circulan por dos pasillos circulares —uno
 * entre la pista y las mesas, otro entre las mesas y las paredes— y entran o
 * salen por los huecos entre mesas, así no atraviesan el mobiliario.
 */

const polar = (layout: HallLayout, r: number, a: number): WorldPoint => ({
  x: layout.center.x + r * Math.cos(a),
  y: layout.center.y + r * Math.sin(a),
});

const angleOf = (layout: HallLayout, p: WorldPoint) => Math.atan2(p.y - layout.center.y, p.x - layout.center.x);
const radiusOf = (layout: HallLayout, p: WorldPoint) => distance(p, layout.center);

/** Normaliza a (−π, π]. */
function wrap(a: number): number {
  while (a <= -Math.PI) a += 2 * Math.PI;
  while (a > Math.PI) a -= 2 * Math.PI;
  return a;
}

/** Arco por el pasillo de radio r, del ángulo a0 al a1 por el camino más corto. */
function arc(layout: HallLayout, r: number, a0: number, a1: number): WorldPoint[] {
  const d = wrap(a1 - a0);
  const n = Math.max(1, Math.ceil(Math.abs(d) / (Math.PI / 12)));
  return Array.from({ length: n }, (_, i) => polar(layout, r, a0 + (d * (i + 1)) / n));
}

/** Hueco (entre dos mesas) por el lado en que está la silla. */
function gapFor(layout: HallLayout, chair: ChairPlacement): number {
  const table = layout.tables.find((t) => t.index === chair.tableIndex)!;
  const half = Math.PI / layout.tables.length;
  const offset = wrap(angleOf(layout, chair.world) - table.ringAngle);
  return table.ringAngle + (offset >= 0 ? half : -half);
}

/** Punto detrás de la silla (de pie, antes de sentarse). */
export function approachPoint(layout: HallLayout, chair: ChairPlacement): WorldPoint {
  const table = layout.tables.find((t) => t.index === chair.tableIndex)!;
  const dx = chair.world.x - table.world.x;
  const dy = chair.world.y - table.world.y;
  const len = Math.hypot(dx, dy);
  return { x: chair.world.x + (dx / len) * 0.45, y: chair.world.y + (dy / len) * 0.45 };
}

/** Ruta desde el pasillo interior hasta quedar de pie junto a la silla. */
function fromAisleToChair(layout: HallLayout, chair: ChairPlacement, fromAngle: number): WorldPoint[] {
  const gap = gapFor(layout, chair);
  const appr = approachPoint(layout, chair);
  const r = radiusOf(layout, appr);
  return [
    ...arc(layout, layout.innerAisle, fromAngle, gap),
    polar(layout, r, gap),
    ...arc(layout, r, gap, angleOf(layout, appr)).slice(0, -1),
    appr,
  ];
}

/** Desde la puerta principal hasta la silla indicada. */
export function routeFromEntrance(layout: HallLayout, chair: ChairPlacement): WorldPoint[] {
  const { entrance, entranceInside } = layout.landmarks;
  const a = angleOf(layout, entranceInside);
  return [entrance, entranceInside, polar(layout, layout.outerAisle, a), polar(layout, layout.innerAisle, a), ...fromAisleToChair(layout, chair, a)];
}

/** De una silla a otra: se levanta, vuelve al pasillo por su hueco y sigue. */
export function routeBetweenChairs(layout: HallLayout, from: ChairPlacement, to: ChairPlacement): WorldPoint[] {
  const gap = gapFor(layout, from);
  const appr = approachPoint(layout, from);
  const r = radiusOf(layout, appr);
  return [appr, ...arc(layout, r, angleOf(layout, appr), gap), polar(layout, layout.innerAisle, gap), ...fromAisleToChair(layout, to, gap)];
}

/** Desde la puerta hasta un punto de espera dentro del salón (invitado pendiente). */
export function routeToWaiting(layout: HallLayout): WorldPoint[] {
  const { entrance, entranceInside } = layout.landmarks;
  return [entrance, entranceInside, { x: entranceInside.x + 1.4, y: entranceInside.y + 0.4 }];
}

export function pathLength(path: readonly WorldPoint[]): number {
  let d = 0;
  for (let i = 1; i < path.length; i++) d += distance(path[i - 1], path[i]);
  return d;
}

/** Posición a una distancia recorrida, y si avanza hacia la izquierda de la pantalla. */
export function pointAt(path: readonly WorldPoint[], dist: number): { p: WorldPoint; left: boolean } {
  let left = false;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const seg = distance(a, b);
    // En pantalla, x crece con (x − y): avanza a la izquierda si (dx − dy) < 0.
    left = b.x - a.x - (b.y - a.y) < 0;
    if (dist <= seg || i === path.length - 1) {
      const t = seg === 0 ? 1 : Math.min(1, Math.max(0, dist / seg));
      return { p: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, left };
    }
    dist -= seg;
  }
  return { p: path[path.length - 1], left };
}

/** Velocidad de paseo en metros por segundo. */
export const WALK_SPEED = 1.5;

/** Desde un punto de la pista (recepción) hasta la silla. */
export function routeFromFloor(layout: HallLayout, p: WorldPoint, chair: ChairPlacement): WorldPoint[] {
  const a = angleOf(layout, p);
  return [p, polar(layout, layout.innerAisle, a), ...fromAisleToChair(layout, chair, a)];
}

/**
 * Puntos de recepción sobre la pista para quien aún no tiene mesa, en una
 * cuadrícula centrada (orden estable por id).
 */
export function receptionSpots(layout: HallLayout, n: number): WorldPoint[] {
  if (n === 0) return [];
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const span = 2 * layout.danceHalf * 0.82;
  const step = Math.min(0.85, span / Math.max(cols, rows));
  const ox = layout.center.x - ((cols - 1) * step) / 2;
  const oy = layout.center.y - ((rows - 1) * step) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: ox + (i % cols) * step, y: oy + Math.floor(i / cols) * step }));
}

/** Puntos de espera junto a la entrada para invitados pendientes. */
export function waitingSpots(layout: HallLayout, n: number): WorldPoint[] {
  const { entranceInside } = layout.landmarks;
  // Junto a la pared izquierda, del lado de la entrada opuesto a la barra de servicio.
  return Array.from({ length: n }, (_, i) => ({
    x: entranceInside.x - 0.3 + (i % 2) * 0.7,
    y: entranceInside.y - 1.3 - Math.floor(i / 2) * 0.7,
  }));
}
