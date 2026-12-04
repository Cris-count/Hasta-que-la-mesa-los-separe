/**
 * Contratos del futuro motor de backtracking (Java puro tras API REST).
 * Estos tipos describen lo que el frontend espera recibir; en esta fase
 * NINGÚN componente produce estos datos calculándolos en TypeScript.
 */

export type AlgorithmEventType =
  | 'eleccion' // Borgoña: se elige una mesa candidata
  | 'asignacion' // Verde: asignación válida
  | 'poda' // Rojo: una restricción descarta la rama
  | 'retroceso' // Ámbar: se deshace una asignación
  | 'reubicacion'; // Azul: el invitado termina en otra mesa

export interface AlgorithmEvent {
  readonly step: number;
  readonly type: AlgorithmEventType;
  /** Valor de `pos` (invitado que se está decidiendo). */
  readonly pos: number;
  readonly guestId: number;
  readonly tableIndex: number | null;
  readonly depth: number;
  /** Restricción que provocó la poda, si aplica. */
  readonly restrictionId?: string;
  /** Línea del fragmento Java que se resalta. */
  readonly codeLine?: number;
  readonly message: string;
}

export interface AlgorithmMetrics {
  readonly recursiveCalls: number;
  readonly decisions: number;
  readonly prunes: number;
  readonly backtracks: number;
  readonly elapsedMs: number;
}

/** Procedencia del dato: evita presentar demostraciones como cálculos reales. */
export type DataProvenance = 'demostracion' | 'motor-java';
