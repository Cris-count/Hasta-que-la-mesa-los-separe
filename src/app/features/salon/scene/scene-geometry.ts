import { HallLayout } from '../model/hall-layout';
import { TILE_H, TILE_W, Z_SCALE } from '../model/iso';

/** Altura de las paredes del fondo (m). */
export const WALL_H = 3.2;
const MARGIN_X = 70;
const MARGIN_TOP = 40;
const MARGIN_BOTTOM = 70;

/** Origen (en píxeles del lienzo) donde se proyecta el punto lógico (0, 0). */
export interface SceneFrame {
  readonly ox: number;
  readonly oy: number;
  readonly width: number;
  readonly height: number;
}

export function sceneFrame(layout: HallLayout): SceneFrame {
  const s = layout.size;
  const ox = (s * TILE_W) / 2 + MARGIN_X;
  const oy = WALL_H * Z_SCALE + MARGIN_TOP;
  return { ox, oy, width: s * TILE_W + 2 * MARGIN_X, height: oy + s * TILE_H + MARGIN_BOTTOM };
}

/** Pseudoaleatorio determinista (vetas del mármol, pliegues). */
export function seeded(seed: number): () => number {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}
