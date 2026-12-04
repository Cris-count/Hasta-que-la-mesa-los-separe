/**
 * Restricciones del universo de la boda.
 * Las relaciones entre dos invitados son simétricas: se almacenan una sola
 * vez con `a < b` (ver `pairKey`).
 */

/** normal: no comparten mesa. grave: tampoco ocupan mesas vecinas. */
export type ConflictSeverity = 'normal' | 'grave';

export interface Conflict {
  readonly id: string;
  readonly a: number;
  readonly b: number;
  readonly severity: ConflictSeverity;
  readonly reason: string;
}

export type UnionKind = 'pareja' | 'menor' | 'familia';

/** Unión obligatoria: deben compartir mesa. */
export interface MandatoryUnion {
  readonly id: string;
  readonly a: number;
  readonly b: number;
  readonly kind: UnionKind;
  readonly reason: string;
}

export type ZoneId = 'cerca-novios' | 'centro' | 'fondo';

/** Ubicación especial: un invitado debe estar (o no) en una zona. */
export interface PlacementRule {
  readonly id: string;
  readonly guestId: number;
  readonly mode: 'evitar' | 'preferir';
  readonly zone: ZoneId;
  readonly reason: string;
}

/** Normaliza un par simétrico a una clave única "menor-mayor". */
export function pairKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export type KinshipKind = 'progenitor' | 'hermanos' | 'primos';

/** Parentesco informativo: no es una restricción del algoritmo. */
export interface Kinship {
  readonly id: string;
  readonly a: number;
  readonly b: number;
  readonly kind: KinshipKind;
  /** Lectura «a … b», por ejemplo «madre de». */
  readonly label: string;
}
