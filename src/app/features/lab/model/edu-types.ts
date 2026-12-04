/**
 * Contrato de los escenarios educativos y de sus trazas.
 * Ver docs/TRACE_EVENT_CONTRACT.md.
 *
 * Importante: esto NO es el motor de producción. Las secuencias son guiones
 * predefinidos y verificados por pruebas; la máquina de reproducción solo
 * deriva el estado de cada paso a partir del guion.
 */

export type RuleId = 'capacidad' | 'incompatibilidad' | 'distancia' | 'union' | 'zona' | 'costo';

export const RULE_LABEL: Record<RuleId, string> = {
  capacidad: 'Capacidad de la mesa',
  incompatibilidad: 'Incompatibilidad',
  distancia: 'Distancia por conflicto grave',
  union: 'Unión obligatoria',
  zona: 'Restricción especial de ubicación',
  costo: 'Costo (ramificación y poda)',
};

export interface EduGuest {
  /** Posición en el orden de búsqueda: índice de `sol[]`. */
  readonly pos: number;
  readonly key: string;
  readonly name: string;
  /** Identificador estable del universo de 40 invitados (null si es externo). */
  readonly guestId: number | null;
  /** Clave del invitado sorpresa, si lo es. */
  readonly surpriseKey?: string;
}

export interface EduTable {
  /** Índice interno, desde 0 (lo que guarda `sol[]`). */
  readonly index: number;
  readonly capacity: number;
  readonly neighbors: readonly number[];
  /** Mesas donde un invitado con restricción de zona no puede sentarse. */
  readonly nearCouple?: boolean;
}

export interface EduConflict {
  readonly a: string;
  readonly b: string;
  readonly severity: 'normal' | 'grave';
  readonly reason: string;
}

export interface EduUnion {
  readonly a: string;
  readonly b: string;
  readonly reason: string;
}

export interface EduZoneRule {
  readonly guest: string;
  readonly reason: string;
}

/** Plantilla de código: enumerar todas las soluciones o detenerse en la primera. */
export type TemplateId = 'todas' | 'primera';

/** Operaciones del guion. El constructor de la traza verifica cada una. */
export type ScriptOp =
  | { readonly t: 'poda'; readonly mesa: number; readonly regla: RuleId; readonly con?: string }
  | { readonly t: 'asignar'; readonly mesa: number }
  | { readonly t: 'base' }
  | { readonly t: 'fin' }
  | { readonly t: 'deshacer' };

export interface EduScenario {
  readonly id: string;
  readonly title: string;
  readonly template: TemplateId;
  readonly guests: readonly EduGuest[];
  readonly tables: readonly EduTable[];
  readonly conflicts: readonly EduConflict[];
  readonly unions: readonly EduUnion[];
  readonly zones: readonly EduZoneRule[];
  /** Reglas que `esValida` revisa en este escenario, en orden. */
  readonly rules: readonly RuleId[];
  /** Restricciones del universo completo que se usan aquí (declaración explícita). */
  readonly declared: readonly string[];
  readonly script: readonly ScriptOp[];
  /** 'guion': secuencia educativa verificada; 'motor': traza real devuelta por Java. */
  readonly source?: 'guion' | 'motor';
}

export type CheckStatus = 'cumple' | 'incumple' | 'pendiente';

export interface RuleCheck {
  readonly rule: RuleId;
  readonly status: CheckStatus;
  /** Texto legible: «Patricia no puede compartir mesa con Roberto». */
  readonly detail: string;
  /** Invitado que provoca el resultado, si lo hay. */
  readonly against?: string;
}

export type StepKind =
  | 'inicio'
  | 'evaluar'
  | 'llamada'
  | 'eleccion'
  | 'poda'
  | 'asignacion'
  | 'solucion'
  | 'retorno-exito'
  | 'retorno'
  | 'sin-opciones'
  | 'retroceso'
  | 'deshacer'
  | 'fin';

export type CodeAnchor =
  | 'firma'
  | 'evaluar'
  | 'poda'
  | 'caso-base'
  | 'imprimir'
  | 'retorno-base'
  | 'for'
  | 'es-valida'
  | 'asignar-sol'
  | 'llamada'
  | 'exito'
  | 'deshacer'
  | 'fin-for';

export interface StackFrame {
  readonly pos: number;
  /** Mesa que está probando la llamada (variable local del for), o null. */
  readonly mesa: number | null;
}

export interface Counters {
  readonly llamadas: number;
  readonly podas: number;
  readonly asignaciones: number;
  readonly retrocesos: number;
  readonly soluciones: number;
}

/** Fotografía completa de un paso: todo lo que se muestra deriva de aquí. */
export interface TraceStep {
  readonly index: number;
  readonly kind: StepKind;
  readonly anchor: CodeAnchor;
  readonly text: string;
  readonly pos: number;
  readonly mesa: number | null;
  readonly depth: number;
  readonly sol: readonly number[];
  readonly ocupacion: readonly number[];
  readonly stack: readonly StackFrame[];
  readonly checks: readonly RuleCheck[];
  /** Regla que provocó la poda, si la hubo. */
  readonly failed?: RuleCheck;
  /** Nodo del árbol activo: camino de mesas desde la raíz, p. ej. "0.2.1". */
  readonly node: string;
  readonly counters: Counters;
  readonly solutions: readonly (readonly number[])[];
  /** Tipo de evento Java que originó el paso (solo en trazas del motor). */
  readonly javaEvent?: string;
  /** Paso real del motor (campo `paso` del evento). */
  readonly javaStep?: number;
}

export type NodeState = 'visitado' | 'actual' | 'podado' | 'solucion' | 'agotado';

export interface TreeNode {
  readonly id: string;
  readonly parent: string | null;
  readonly depth: number;
  readonly mesa: number | null;
  /** Paso en que aparece el nodo. */
  readonly bornAt: number;
  /** Paso en que se poda, se agota o se marca como solución (si ocurre). */
  readonly closedAt: number | null;
  readonly outcome: 'podado' | 'solucion' | 'agotado' | null;
  readonly failed?: RuleCheck;
}
