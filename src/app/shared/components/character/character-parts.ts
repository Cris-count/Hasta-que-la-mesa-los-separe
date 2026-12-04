import { Expression, HairStyle } from '../../../core/models';

/**
 * Geometría de los personajes provisionales (retícula de 120 px de ancho).
 * Cabeza centrada en (60, 50). Ojo izquierdo en x=47; el derecho se dibuja
 * reflejando el izquierdo respecto a x=60 salvo cuando se indica.
 */

export interface HairGeometry {
  back?: string;
  front?: string;
  curls?: readonly [number, number, number][];
  bun?: [number, number, number];
  tufts?: string;
}

export const HAIR: Record<HairStyle, HairGeometry> = {
  corto: {
    front: 'M28 50 C25 26 40 13 60 13 C81 13 96 26 92 50 C90 40 87 34 82 31 C72 35 52 35 40 30 C34 34 30 41 28 50 Z',
  },
  lado: {
    front: 'M27 52 C23 25 44 11 63 12 C84 13 97 28 93 52 C91 42 88 35 83 31 C72 30 60 29 50 24 C44 31 34 37 30 45 Z',
  },
  calvo: {
    tufts: 'M28 64 C24 53 26 43 32 37 L35 59 Z M92 64 C96 53 94 43 88 37 L85 59 Z',
  },
  rizado: {
    curls: [
      [32, 42, 8], [37, 29, 9.5], [48, 20, 10.5], [62, 17, 11], [76, 21, 10.5],
      [86, 31, 9.5], [90, 43, 8], [29, 53, 6], [91, 54, 6],
    ],
  },
  largo: {
    back: 'M24 50 C20 16 100 16 96 50 L100 108 C88 114 32 114 20 108 Z',
    front: 'M28 50 C26 24 46 13 62 14 C80 15 94 28 92 50 C86 36 72 28 58 27 C48 33 37 40 28 50 Z',
  },
  bob: {
    back: 'M24 52 C20 16 100 16 96 52 L97 82 C88 88 32 88 23 82 Z',
    front: 'M28 40 C27 17 93 17 92 40 C80 32 40 32 28 40 Z',
  },
  mono: {
    bun: [60, 13, 11],
    front: 'M27 50 C26 25 44 15 60 15 C78 15 95 25 93 50 C88 36 76 29 60 29 C46 29 33 36 27 50 Z',
  },
  coleta: {
    back: 'M86 32 C110 36 112 74 99 96 C97 76 94 56 85 44 Z',
    front: 'M27 50 C26 25 44 15 60 15 C78 15 95 25 93 50 C88 36 76 29 60 29 C46 29 33 36 27 50 Z',
  },
  ondas: {
    back: 'M22 54 C18 18 102 18 98 54 C103 70 96 84 101 98 C86 104 34 104 19 98 C24 84 17 70 22 54 Z',
    front: 'M28 50 C27 26 45 14 62 14 C79 14 94 26 92 50 C84 40 76 36 68 30 C62 36 46 38 28 50 Z',
  },
};

export interface FaceGeometry {
  /** Cejas en coordenadas del ojo izquierdo (la derecha se refleja). */
  browL: string;
  browR: string;
  /** Párpado (relleno de piel) + línea del párpado, coordenadas izquierdas. */
  lid?: string;
  lidLine?: string;
  eyes: 'abiertos' | 'felices' | 'grandes';
  /** Desplazamiento horizontal de las pupilas (mirada de reojo). */
  gaze: number;
  mouth: string;
  mouthKind: 'trazo' | 'abierta' | 'mueca' | 'o';
  teeth?: string;
}

export const FACES: Record<Expression, FaceGeometry> = {
  tranquilo: {
    browL: 'M40 43 Q47 39.5 54 42', browR: 'M40 43 Q47 39.5 54 42',
    eyes: 'abiertos', gaze: 0,
    mouth: 'M51 70 Q60 76.5 69 70', mouthKind: 'trazo',
  },
  feliz: {
    browL: 'M40 42 Q47 37.5 54 40.5', browR: 'M40 42 Q47 37.5 54 40.5',
    eyes: 'felices', gaze: 0,
    mouth: 'M49 68 Q60 82 71 68 Q60 70.5 49 68 Z', mouthKind: 'abierta',
    teeth: 'M51.6 68.9 Q60 71.2 68.4 68.9 L67.6 70.6 Q60 72.6 52.4 70.6 Z',
  },
  enojo: {
    browL: 'M39 40 L55 46.5', browR: 'M39 40 L55 46.5',
    lid: 'M39 43 L56 49.5 L56 42 Z', lidLine: 'M40.5 46.2 L54.5 51.2',
    eyes: 'abiertos', gaze: 0,
    mouth: 'M50 73 Q60 66.5 70 73 L69.5 76 Q60 71 50.5 76 Z', mouthKind: 'mueca',
  },
  celos: {
    browL: 'M40 45.5 Q47 44.5 54 45.5', browR: 'M40 41 Q47 34.5 54 39.5',
    lid: 'M39.5 44 H55 V51.6 H39.5 Z', lidLine: 'M40.5 51.6 H53.5',
    eyes: 'abiertos', gaze: 2.4,
    mouth: 'M52 72.5 Q58 73.5 68.5 68', mouthKind: 'trazo',
  },
  sorpresa: {
    browL: 'M40 37.5 Q47 31.5 54 36.5', browR: 'M40 37.5 Q47 31.5 54 36.5',
    eyes: 'grandes', gaze: 0,
    mouth: '', mouthKind: 'o',
  },
  preocupacion: {
    browL: 'M40 44.5 Q47 42.5 55 38', browR: 'M40 44.5 Q47 42.5 55 38',
    lid: 'M39.5 50.5 L55 44 L39.5 44 Z', lidLine: 'M40.5 50.6 L53.5 45.3',
    eyes: 'abiertos', gaze: -0.6,
    mouth: 'M50 73 Q55 69.5 60 72.5 Q65 75.5 70 71.5', mouthKind: 'trazo',
  },
};

export const ACCESSORY_PATHS = {
  bigote: 'M47 66.5 C51 61.5 57 62.5 60 65 C63 62.5 69 61.5 73 66.5 C68.5 68 64 67.8 60 66.6 C56 67.8 51.5 68 47 66.5 Z',
  barba: 'M28 54 C29 76 42 89 60 89 C78 89 91 76 92 54 C88 70 80 79 72 77 C66 75 54 75 48 77 C40 79 32 70 28 54 Z',
  gafasPuente: 'M55 51 Q60 47.5 65 51',
  arrugas: 'M35.5 56 l-3.2 1.6 M84.5 56 l3.2 1.6 M49 63.5 q-2.2 4 -.2 7.4 M71 63.5 q2.2 4 .2 7.4',
  corbata: 'M57.5 95 L62.5 95 L64.2 114 L60 119 L55.8 114 Z',
  pajarita: 'M60 95 L51.5 90.6 L51.5 99.4 Z M60 95 L68.5 90.6 L68.5 99.4 Z',
  vena: 'M83 27.5 q3.2 1.8 0 4.4 M88.2 26.4 q-1.8 3.2 .6 5.4',
} as const;

/** Proporciones de la cabeza: ancho superior, ancho de mandíbula, alto y ancho del mentón. */
export interface HeadGeometry {
  readonly top: number;
  readonly jaw: number;
  readonly ry: number;
  readonly chin: number;
}

export const HEADS: Record<import('../../../core/models').HeadShape, HeadGeometry> = {
  ovalada: { top: 31, jaw: 27, ry: 34, chin: 8 },
  redonda: { top: 33, jaw: 31, ry: 32.5, chin: 13 },
  alargada: { top: 28.5, jaw: 25, ry: 36.5, chin: 8 },
  cuadrada: { top: 31, jaw: 31.5, ry: 33, chin: 17 },
  corazon: { top: 33.5, jaw: 23, ry: 33.5, chin: 3 },
  pera: { top: 28, jaw: 33.5, ry: 33, chin: 15 },
};

/** Contorno simétrico de la cabeza centrado en (60, 50). */
export function headPath(h: HeadGeometry): string {
  const top = 50 - h.ry;
  const bottom = 50 + h.ry;
  const side = (s: 1 | -1) => {
    const x = (d: number) => (60 + s * d).toFixed(1);
    return [
      `C${x(h.top * 0.58)} ${top} ${x(h.top)} ${(top + h.ry * 0.38).toFixed(1)} ${x(h.top)} 48`,
      `C${x(h.top)} 58 ${x(h.jaw)} 62 ${x(h.jaw * 0.82)} ${(bottom - h.ry * 0.28).toFixed(1)}`,
      `C${x(h.jaw * 0.55)} ${(bottom - 2).toFixed(1)} ${x(h.chin)} ${bottom} 60 ${bottom}`,
    ];
  };
  const right = side(1);
  // Lado izquierdo: mismo contorno recorrido de abajo hacia arriba.
  const l = (d: number) => (60 - d).toFixed(1);
  const left = [
    `C${l(h.chin)} ${bottom} ${l(h.jaw * 0.55)} ${(bottom - 2).toFixed(1)} ${l(h.jaw * 0.82)} ${(bottom - h.ry * 0.28).toFixed(1)}`,
    `C${l(h.jaw)} 62 ${l(h.top)} 58 ${l(h.top)} 48`,
    `C${l(h.top)} ${(top + h.ry * 0.38).toFixed(1)} ${l(h.top * 0.58)} ${top} 60 ${top}`,
  ];
  return `M60 ${top} ${right.join(' ')} ${left.join(' ')} Z`;
}

/** Media distancia entre los ojos. */
export const EYE_SET: Record<import('../../../core/models').EyeSet, number> = {
  juntos: 10.5,
  normales: 13,
  separados: 15.5,
};

/** Narices caricaturescas: el rasgo que más cambia el carácter. */
export const NOSES: Record<import('../../../core/models').NoseShape, { d: string; fill: boolean }> = {
  recta: { d: 'M60 56 Q64 61.6 59.4 63.6', fill: false },
  boton: { d: 'M56.5 61.5 Q60 57.5 63.5 61.5 Q60 64.5 56.5 61.5 Z', fill: true },
  aguilena: { d: 'M59 51 Q66.5 57 64.5 63.5 Q61.5 66 57.6 63.2', fill: false },
  grande: { d: 'M60 52 C58 57 52.5 60 54.5 64.8 C57 67.6 63 67.6 65.5 64.8 C67.5 60 62 57 60 52 Z', fill: true },
  respingada: { d: 'M59 55 Q60.5 61.5 63.6 60.8 Q62.6 64 58.2 63.4', fill: false },
};
