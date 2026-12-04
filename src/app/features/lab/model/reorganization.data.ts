/**
 * Reorganización con el menor número de movimientos (nivel 5, avanzado).
 *
 * Valores PRECALCULADOS y comprobados por `scenarios.spec.ts`, que enumera las
 * 3^7 = 2187 asignaciones posibles del escenario del nivel 5 y verifica que
 * solo estas dos son válidas. Por eso, y solo en este caso pequeño, se puede
 * afirmar que 2 movimientos es el mínimo.
 */
export interface Candidate {
  readonly sol: readonly number[];
  /** Invitados ANTERIORES que cambian de mesa (Cristina no cuenta: es nueva). */
  readonly moved: readonly string[];
}

export const REORGANIZACION = {
  scenario: 'nivel-5',
  /** Distribución válida del nivel 4 (posiciones 0 a 5) antes de que llegue Cristina. */
  original: [0, 0, 2, 2, 0, 1] as readonly number[],
  totalAsignaciones: 2187,
  candidates: [
    { sol: [0, 0, 2, 2, 1, 0, 1], moved: ['alejandra', 'juliana'] },
    { sol: [2, 2, 0, 0, 1, 0, 1], moved: ['roberto', 'marcela', 'fernando', 'patricia', 'alejandra', 'juliana'] },
  ] as readonly Candidate[],
  /** La distribución que encuentra la búsqueda en profundidad del nivel 5. */
  found: [0, 0, 2, 2, 1, 0, 1] as readonly number[],
} as const;

export function movedCount(original: readonly number[], candidate: readonly number[]): number {
  return original.reduce((n, mesa, pos) => n + (candidate[pos] !== mesa ? 1 : 0), 0);
}
