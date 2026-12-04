import { EduScenario, TraceStep } from './edu-types';
import { NIVEL_2, NIVEL_3, NIVEL_4, NIVEL_5 } from './scenarios.data';

export type LevelNumber = 1 | 2 | 3 | 4 | 5;

export interface LabLevel {
  readonly n: LevelNumber;
  readonly title: string;
  readonly goal: string;
  /** Escenario de mesas (el nivel 1 usa la traza de recursividad). */
  readonly scenario: EduScenario | null;
  /** Primer paso que se muestra (el nivel 5 empieza donde terminó el 4). */
  readonly startAt: (steps: readonly TraceStep[]) => number;
}

const fromStart = () => 0;

export const LEVELS: readonly LabLevel[] = [
  {
    n: 1,
    title: 'Recursividad desde cero',
    goal: 'Ver cómo un método se llama a sí mismo, qué detiene la recursividad y cómo crece y se vacía la pila.',
    scenario: null,
    startAt: fromStart,
  },
  {
    n: 2,
    title: 'Elegir entre varias opciones',
    goal: 'Recorrer el árbol completo de decisiones con tres invitados y dos mesas, sin ninguna regla.',
    scenario: NIVEL_2,
    startAt: fromStart,
  },
  {
    n: 3,
    title: 'Restricciones y poda',
    goal: 'Descartar una mesa ANTES de hacer la llamada recursiva cuando incumple la capacidad o una incompatibilidad.',
    scenario: NIVEL_3,
    startAt: fromStart,
  },
  {
    n: 4,
    title: 'Retroceso y deshacer',
    goal: 'Ver una elección válida que más tarde deja a alguien sin opciones, y cómo el algoritmo la deshace para probar otra.',
    scenario: NIVEL_4,
    startAt: fromStart,
  },
  {
    n: 5,
    title: 'El invitado inesperado',
    goal: 'Con la distribución del nivel 4 ya hecha llega Cristina. No cabe sin mover a nadie: hay que reconsiderar decisiones anteriores.',
    scenario: NIVEL_5,
    // Se parte del momento en que todos los del nivel 4 ya tienen mesa y se busca mesa para Cristina.
    startAt: (steps) => steps.findIndex((s) => s.kind === 'llamada' && s.pos === NIVEL_5.guests.length - 1),
  },
];

/** Las cuatro preguntas del profesor, respondidas para cada escenario. */
export function professorQuestions(sc: EduScenario): { q: string; a: string }[] {
  return [
    {
      q: '¿Qué va en cada casilla del arreglo de solución?',
      a: `sol[pos] guarda el índice (desde 0) de la mesa del invitado que ocupa la posición pos en el orden de búsqueda. Hay ${sc.guests.length} casillas; -1 significa «sin mesa».`,
    },
    { q: '¿Cuándo está completa la solución?', a: `Cuando pos == sol.length, es decir, pos == ${sc.guests.length}: todos tienen mesa.` },
    { q: '¿Qué opciones se prueban?', a: `Las mesas 0 a ${sc.tables.length - 1} (en pantalla, mesas 1 a ${sc.tables.length}), en ese orden.` },
    {
      q: '¿Qué restricciones se deben cumplir?',
      a: sc.rules.length ? `Antes de la llamada recursiva: ${sc.rules.join(', ')}.` : 'Ninguna en este nivel: toda mesa es válida.',
    },
  ];
}
