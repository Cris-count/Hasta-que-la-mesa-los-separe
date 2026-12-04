/**
 * Cámara 2D del salón: traslación + escala sobre el lienzo. Funciones puras
 * para poder probarlas sin navegador.
 */
export interface CameraState {
  readonly scale: number;
  readonly tx: number;
  readonly ty: number;
}

export const MIN_SCALE = 0.2;
export const MAX_SCALE = 3;

export const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

/** Encaja el lienzo (w × h) en la vista (vw × vh) con un margen. */
export function fitCamera(w: number, h: number, vw: number, vh: number, margin = 0.96): CameraState {
  const scale = clampScale(Math.min(vw / w, vh / h) * margin);
  return { scale, tx: (vw - w * scale) / 2, ty: (vh - h * scale) / 2 };
}

/** Acerca o aleja manteniendo fijo el punto (cx, cy) de la vista. */
export function zoomAt(c: CameraState, factor: number, cx: number, cy: number): CameraState {
  const scale = clampScale(c.scale * factor);
  const k = scale / c.scale;
  return { scale, tx: cx - (cx - c.tx) * k, ty: cy - (cy - c.ty) * k };
}

/** Centra un punto del lienzo (px, py) en la vista, con la escala indicada. */
export function centerOn(px: number, py: number, vw: number, vh: number, scale: number): CameraState {
  const s = clampScale(scale);
  return { scale: s, tx: vw / 2 - px * s, ty: vh / 2 - py * s };
}
