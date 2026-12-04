import { MandatoryUnion, PlacementRule, UnionKind, pairKey } from '../../core/models';

const u = (a: number, b: number, kind: UnionKind, reason: string): MandatoryUnion => ({
  id: `union-${pairKey(a, b)}`,
  a: Math.min(a, b),
  b: Math.max(a, b),
  kind,
  reason,
});

/** Uniones obligatorias: deben compartir mesa. */
export const MANDATORY_UNIONS: readonly MandatoryUnion[] = [
  u(0, 2, 'pareja', 'Roberto llega con su nueva esposa'),
  u(1, 3, 'pareja', 'Patricia y su esposo actual'),
  u(10, 11, 'pareja', 'Daniela y su pareja'),
  u(15, 17, 'pareja', 'Jorge llega con su nueva pareja'),
  u(16, 18, 'pareja', 'Beatriz y su esposo actual'),
  u(26, 27, 'pareja', 'Isabella y su pareja'),
  u(4, 14, 'menor', 'Sofía es menor y está a cargo de Camila'),
  u(20, 29, 'menor', 'Samuel es menor y está a cargo de Mariana'),
  u(6, 7, 'pareja', 'Los abuelos de la novia'),
  u(21, 22, 'pareja', 'Los abuelos del novio'),
];

/** Ubicaciones especiales del caso inicial. */
export const PLACEMENT_RULES: readonly PlacementRule[] = [
  { id: 'ubic-30', guestId: 30, mode: 'evitar', zone: 'cerca-novios', reason: 'Juliana está enamorada del novio' },
  { id: 'ubic-34', guestId: 34, mode: 'evitar', zone: 'cerca-novios', reason: 'Catalina es exnovia de Sebastián' },
];
