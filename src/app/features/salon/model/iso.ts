/**
 * Proyección del salón: ÚNICO lugar donde se convierte el plano lógico
 * (metros, x/y sobre el suelo, z hacia arriba) en píxeles de la escena.
 *
 * Dimétrica 2:1 (la habitual en juegos isométricos):
 *   pantallaX = (x − y) · TILE_W / 2
 *   pantallaY = (x + y) · TILE_H / 2 − z · Z_SCALE
 *
 * El motor Java nunca ve estas coordenadas: trabaja con índices de mesa.
 */
export interface WorldPoint {
  readonly x: number;
  readonly y: number;
  /** Altura sobre el suelo, en metros (0 = suelo). */
  readonly z?: number;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

/** Píxeles por metro a lo largo de la diagonal horizontal del rombo. */
export const TILE_W = 80;
export const TILE_H = 40;
/** Píxeles por metro de altura (dirección artística: algo menos que la diagonal). */
export const Z_SCALE = 52;

export function project(p: WorldPoint): ScreenPoint {
  return {
    x: ((p.x - p.y) * TILE_W) / 2,
    y: ((p.x + p.y) * TILE_H) / 2 - (p.z ?? 0) * Z_SCALE,
  };
}

/** Inversa sobre un plano de altura z (por defecto, el suelo). */
export function unproject(s: ScreenPoint, z = 0): WorldPoint {
  const a = s.x / (TILE_W / 2);
  const b = (s.y + z * Z_SCALE) / (TILE_H / 2);
  return { x: (a + b) / 2, y: (b - a) / 2, z };
}

/**
 * Profundidad de dibujo: mayor = más cerca de la cámara. Se mide SIEMPRE en el
 * punto de apoyo sobre el suelo (pies, patas, centro de la mesa), nunca en la
 * parte superior del objeto.
 */
export function depthOf(p: WorldPoint): number {
  return p.x + p.y;
}

/** Semiejes en pantalla de un círculo de radio r (m) sobre el suelo. */
export function circleRadii(r: number): { rx: number; ry: number } {
  return { rx: (r * TILE_W) / Math.SQRT2, ry: (r * TILE_H) / Math.SQRT2 };
}

export function distance(a: WorldPoint, b: WorldPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Orden de capas dentro de la misma profundidad (desempate estable). */
export const LAYER_BIAS = {
  suelo: 0,
  mueble: 1,
  silla: 2,
  personaje: 3,
} as const;

/** z-index entero a partir de la profundidad (resolución de 1 cm). */
export function zIndexOf(p: WorldPoint, bias: number = LAYER_BIAS.mueble): number {
  return Math.round(depthOf(p) * 100) * 4 + bias + 10;
}
