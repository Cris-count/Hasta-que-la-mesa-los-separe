import { WorldPoint, project } from './iso';

/**
 * Formas isométricas en coordenadas LOCALES de pantalla: relativas a la
 * proyección del punto de apoyo (`anchor`). Así un objeto se dibuja en su
 * propio <svg> y se coloca en el salón por su punto de apoyo.
 */
export function localPoints(anchor: WorldPoint, pts: readonly WorldPoint[]): string {
  const a = project({ x: anchor.x, y: anchor.y });
  return pts
    .map((p) => {
      const s = project(p);
      return `${(s.x - a.x).toFixed(1)},${(s.y - a.y).toFixed(1)}`;
    })
    .join(' ');
}

export interface BoxFaces {
  /** Cara superior. */
  readonly top: string;
  /** Cara que mira hacia +x (abajo a la derecha en pantalla). */
  readonly right: string;
  /** Cara que mira hacia +y (abajo a la izquierda en pantalla). */
  readonly left: string;
}

/**
 * Prisma recto apoyado en el suelo, de base rectangular alineada con los ejes
 * lógicos, centrado en `c` (mitades hx, hy) y de altura h (m), con base en z0.
 */
export function boxFaces(c: WorldPoint, hx: number, hy: number, h: number, z0 = 0): BoxFaces {
  const p = (x: number, y: number, z: number) => ({ x: c.x + x, y: c.y + y, z });
  const zt = z0 + h;
  return {
    top: localPoints(c, [p(-hx, -hy, zt), p(hx, -hy, zt), p(hx, hy, zt), p(-hx, hy, zt)]),
    right: localPoints(c, [p(hx, -hy, zt), p(hx, hy, zt), p(hx, hy, z0), p(hx, -hy, z0)]),
    left: localPoints(c, [p(-hx, hy, zt), p(hx, hy, zt), p(hx, hy, z0), p(-hx, hy, z0)]),
  };
}

/** Prisma orientado en la diagonal de la cámara (u = (1,−1)/√2, v = (1,1)/√2). */
export function diagonalBoxFaces(c: WorldPoint, halfU: number, halfV: number, h: number, z0 = 0): BoxFaces & { readonly front: string } {
  const k = Math.SQRT1_2;
  const p = (u: number, v: number, z: number) => ({ x: c.x + (u + v) * k, y: c.y + (v - u) * k, z });
  const zt = z0 + h;
  return {
    top: localPoints(c, [p(-halfU, -halfV, zt), p(halfU, -halfV, zt), p(halfU, halfV, zt), p(-halfU, halfV, zt)]),
    // La cara frontal mira hacia la cámara (+v).
    front: localPoints(c, [p(-halfU, halfV, zt), p(halfU, halfV, zt), p(halfU, halfV, z0), p(-halfU, halfV, z0)]),
    right: '',
    left: '',
  };
}
