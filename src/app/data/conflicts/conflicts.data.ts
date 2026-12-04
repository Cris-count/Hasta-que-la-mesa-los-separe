import { Conflict, ConflictSeverity, pairKey } from '../../core/models';

/**
 * Incompatibilidades del caso inicial (relaciones simétricas, sin duplicados).
 * El caso inicial con estas gravedades tiene una solución validada por el motor Java.
 */
const c = (a: number, b: number, reason: string, severity: ConflictSeverity = 'normal'): Conflict => ({
  id: `conf-${pairKey(a, b)}`,
  a: Math.min(a, b),
  b: Math.max(a, b),
  severity,
  reason,
});

export const CONFLICTS: readonly Conflict[] = [
  c(0, 1, 'Divorcio conflictivo', 'grave'),
  c(1, 2, 'Traición entre amigas'),
  c(0, 3, 'Rivalidad personal'),
  c(4, 11, 'Ruptura amorosa'),
  c(4, 10, 'Relación con su exnovio'),
  c(5, 8, 'Deuda pendiente'),
  c(8, 9, 'Divorcio'),
  c(7, 12, 'Disputa por una herencia'),
  c(10, 13, 'Secretos familiares'),
  c(15, 16, 'Divorcio conflictivo', 'grave'),
  c(16, 17, 'Conflicto sentimental'),
  c(15, 18, 'Rivalidad'),
  c(19, 25, 'Negocio fallido'),
  c(20, 23, 'Rumores familiares'),
  c(21, 6, 'Discusión entre abuelas', 'grave'),
  c(5, 26, 'Ruptura amorosa'),
  c(5, 27, 'Rivalidad'),
  c(30, 34, 'Rivalidad por Sebastián', 'grave'),
  c(30, 31, 'Amenaza de revelar secretos'),
  c(30, 35, 'Juntas intentan acercarse al novio'),
  c(31, 32, 'Compartieron pareja'),
  c(31, 36, 'Infidelidad'),
  c(32, 36, 'Infidelidad'),
  c(33, 31, 'Discusiones durante las fiestas'),
  c(39, 10, 'Rivalidad por Andrés'),
  c(39, 11, 'Relación secreta'),
];
