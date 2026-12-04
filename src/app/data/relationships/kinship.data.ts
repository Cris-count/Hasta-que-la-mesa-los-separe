import { Kinship, KinshipKind, pairKey } from '../../core/models';

/**
 * Parentescos informativos (líneas doradas del mapa). No son restricciones:
 * solo explican cómo se conectan las familias. `a` es el mayor o el de
 * referencia cuando la relación es dirigida (madre/padre de…).
 */
const k = (a: number, b: number, kind: KinshipKind, label: string): Kinship => ({
  id: `kin-${pairKey(a, b)}`,
  a,
  b,
  kind,
  label,
});

export const KINSHIP: readonly Kinship[] = [
  // Familia de la novia
  k(0, 4, 'progenitor', 'padre de'),
  k(0, 5, 'progenitor', 'padre de'),
  k(1, 4, 'progenitor', 'madre de'),
  k(1, 5, 'progenitor', 'madre de'),
  k(6, 1, 'progenitor', 'madre de'),
  k(7, 1, 'progenitor', 'padre de'),
  k(6, 8, 'progenitor', 'madre de'),
  k(7, 12, 'hermanos', 'hermano de'),
  k(8, 10, 'progenitor', 'padre de'),
  k(9, 10, 'progenitor', 'madre de'),
  k(8, 31, 'progenitor', 'padre de'),
  k(4, 14, 'progenitor', 'madre de'),
  k(0, 37, 'hermanos', 'hermano de'),
  k(37, 13, 'progenitor', 'madre de'),
  k(37, 33, 'progenitor', 'madre de'),
  k(30, 35, 'primos', 'prima de'),
  // Familia del novio
  k(15, 19, 'progenitor', 'padre de'),
  k(15, 20, 'progenitor', 'padre de'),
  k(16, 19, 'progenitor', 'madre de'),
  k(16, 20, 'progenitor', 'madre de'),
  k(21, 16, 'progenitor', 'madre de'),
  k(22, 16, 'progenitor', 'padre de'),
  k(16, 23, 'hermanos', 'hermana de'),
  k(23, 28, 'hermanos', 'hermana de'),
  k(20, 29, 'progenitor', 'madre de'),
  k(15, 24, 'hermanos', 'hermano de'),
  k(15, 38, 'hermanos', 'hermano de'),
  k(24, 25, 'progenitor', 'padre de'),
  k(24, 39, 'progenitor', 'padre de'),
  k(23, 26, 'progenitor', 'madre de'),
  k(23, 32, 'progenitor', 'madre de'),
  k(38, 36, 'progenitor', 'padre de'),
];
