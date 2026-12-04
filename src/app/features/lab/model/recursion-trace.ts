import { RecursionAnchor } from './code-templates';

/** Paso del nivel 1: recursividad sin backtracking. */
export interface RecursionStep {
  readonly index: number;
  readonly anchor: RecursionAnchor;
  readonly kind: 'llamada' | 'comparacion' | 'caso-base' | 'imprimir' | 'retorno';
  readonly text: string;
  /** Pila: valor de n en cada llamada, de la más antigua a la activa. */
  readonly stack: readonly number[];
  readonly output: readonly string[];
}

/**
 * Traza de `cuenta(n)`. Es una simulación línea por línea del método de
 * ejemplo (que no tiene ninguna decisión que tomar), no un algoritmo de
 * asignación de mesas.
 */
export function buildRecursionTrace(start: number): RecursionStep[] {
  const steps: RecursionStep[] = [];
  const stack: number[] = [];
  const output: string[] = [];
  const emit = (anchor: RecursionAnchor, kind: RecursionStep['kind'], text: string) =>
    steps.push({ index: steps.length, anchor, kind, text, stack: [...stack], output: [...output] });

  const run = (n: number) => {
    stack.push(n);
    emit('r-firma', 'llamada', `Se llama cuenta(${n}). Se apila un marco nuevo con su propia variable n = ${n}.`);
    if (n === 0) {
      emit('r-if', 'caso-base', `n == 0 es verdadero: es el caso base.`);
      emit('r-return', 'retorno', `return: cuenta(0) termina sin hacer nada más y se desapila.`);
      stack.pop();
      return;
    }
    emit('r-if', 'comparacion', `n == 0 es falso (n vale ${n}): se sigue.`);
    output.push(String(n));
    emit('r-print', 'imprimir', `Se imprime ${n}.`);
    emit('r-call', 'llamada', `cuenta(${n}) llama a cuenta(${n - 1}) y queda esperando en esta línea.`);
    run(n - 1);
    emit('r-end', 'retorno', `Se retoma cuenta(${n}) justo después de la llamada; no queda nada por hacer y se desapila.`);
    stack.pop();
  };

  run(start);
  emit('r-end', 'retorno', 'La pila está vacía: el programa principal continúa.');
  return steps;
}
