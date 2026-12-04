import {
  CodeAnchor,
  Counters,
  EduScenario,
  RuleCheck,
  StackFrame,
  StepKind,
  TraceStep,
  TreeNode,
} from './edu-types';
import { evaluate, firstFailure } from './validator';

export interface Trace {
  readonly steps: readonly TraceStep[];
  readonly tree: readonly TreeNode[];
}

export class ScriptError extends Error {}

interface MutableFrame {
  pos: number;
  mesa: number | null;
  lastTried: number;
}

/**
 * Reproduce el guion de un escenario y produce una fotografía por paso.
 *
 * Es la única fuente de verdad del laboratorio: árbol, salón, arreglo,
 * pila, código y prueba de escritorio se derivan de estos pasos.
 * Cada operación del guion se verifica; si el guion no es coherente con las
 * reglas (por ejemplo, una poda sin motivo o una mesa saltada en el for),
 * se lanza `ScriptError`. Así no se pueden mostrar resultados falsos.
 */
export function buildTrace(sc: EduScenario): Trace {
  const n = sc.guests.length;
  const m = sc.tables.length;
  const sol: number[] = Array(n).fill(-1);
  const ocupacion: number[] = Array(m).fill(0);
  const stack: MutableFrame[] = [];
  const solutions: number[][] = [];
  const counters = { llamadas: 0, podas: 0, asignaciones: 0, retrocesos: 0, soluciones: 0 };
  const steps: TraceStep[] = [];
  const tree = new Map<string, TreeNode>();

  const nameAt = (pos: number) => sc.guests[pos]?.name ?? '';
  const pathOf = (pos: number) => sol.slice(0, pos).join('.');
  const child = (prefix: string, mesa: number) => (prefix ? `${prefix}.${mesa}` : `${mesa}`);
  const fail = (msg: string): never => {
    throw new ScriptError(`[${sc.id}] paso ${steps.length}: ${msg}`);
  };

  const emit = (
    kind: StepKind,
    anchor: CodeAnchor,
    text: string,
    extra: { pos?: number; mesa?: number | null; node?: string; checks?: RuleCheck[]; failed?: RuleCheck } = {},
  ) => {
    const top = stack[stack.length - 1];
    const pos = extra.pos ?? top?.pos ?? 0;
    steps.push({
      index: steps.length,
      kind,
      anchor,
      text,
      pos,
      mesa: extra.mesa ?? null,
      depth: Math.max(0, stack.length - 1),
      sol: [...sol],
      ocupacion: [...ocupacion],
      stack: stack.map<StackFrame>((f) => ({ pos: f.pos, mesa: f.mesa })),
      checks: extra.checks ?? [],
      failed: extra.failed,
      node: extra.node ?? pathOf(pos),
      counters: { ...counters } as Counters,
      solutions: solutions.map((s) => [...s]),
    });
  };

  const addNode = (id: string, parent: string | null, depth: number, mesa: number | null) =>
    tree.set(id, { id, parent, depth, mesa, bornAt: steps.length, closedAt: null, outcome: null });
  const closeNode = (id: string, outcome: TreeNode['outcome'], failed?: RuleCheck) => {
    const node = tree.get(id) ?? fail(`nodo inexistente ${id}`);
    tree.set(id, { ...node, closedAt: steps.length, outcome, failed });
  };

  const call = (pos: number) => {
    stack.push({ pos, mesa: null, lastTried: -1 });
    counters.llamadas++;
    emit('llamada', 'firma', `Entra backtracking(${pos})${pos < n ? `: se busca mesa para ${nameAt(pos)}` : ''}.`, { pos });
  };

  addNode('', null, 0, null);
  emit('inicio', 'firma', `Inicio: sol[] tiene ${n} casillas en -1 (sin asignar) y todas las mesas están vacías.`, { pos: 0 });
  call(0);

  for (const op of sc.script) {
    const top = stack[stack.length - 1] ?? fail('no hay llamadas activas');
    switch (op.t) {
      case 'poda':
      case 'asignar': {
        if (top.pos >= n) fail('no se puede elegir mesa en el caso base');
        if (op.mesa !== top.lastTried + 1) fail(`el for debía probar la mesa ${top.lastTried + 1}, no la ${op.mesa}`);
        if (op.mesa >= m) fail(`la mesa ${op.mesa} no existe`);
        top.lastTried = op.mesa;
        top.mesa = op.mesa;
        const checks = evaluate(sc, sol, ocupacion, top.pos, op.mesa);
        const failed = firstFailure(checks);
        const prefix = pathOf(top.pos);
        const id = child(prefix, op.mesa);
        addNode(id, prefix, top.pos + 1, op.mesa);
        const who = nameAt(top.pos);
        if (op.t === 'poda') {
          const why = failed ?? fail(`poda sin motivo: ${who} sí cabe en la mesa ${op.mesa + 1}`);
          if (why.rule !== op.regla) fail(`la regla que falla es ${why.rule}, no ${op.regla}`);
          if (op.con && why.against !== op.con) fail(`el conflicto es con ${why.against}, no con ${op.con}`);
          counters.podas++;
          closeNode(id, 'podado', why);
          emit('poda', 'es-valida', `Mesa ${op.mesa + 1} descartada para ${who}: ${why.detail}. No se hace la llamada recursiva.`, {
            mesa: op.mesa,
            node: id,
            checks,
            failed: why,
          });
        } else {
          if (failed) fail(`asignación inválida: ${failed.detail}`);
          emit('eleccion', 'es-valida', `esValida(${top.pos}, ${op.mesa}) es verdadero: la mesa ${op.mesa + 1} es válida para ${who}.`, {
            mesa: op.mesa,
            node: id,
            checks,
          });
          sol[top.pos] = op.mesa;
          ocupacion[op.mesa]++;
          if (ocupacion[op.mesa] > sc.tables[op.mesa].capacity) fail('capacidad superada');
          counters.asignaciones++;
          emit('asignacion', 'asignar-sol', `sol[${top.pos}] = ${op.mesa}; ocupacion[${op.mesa}]++ → ${who} se sienta en la mesa ${op.mesa + 1}.`, {
            mesa: op.mesa,
            node: id,
          });
          call(top.pos + 1);
        }
        break;
      }
      case 'base': {
        if (top.pos !== n) fail(`caso base con pos = ${top.pos}, se esperaba ${n}`);
        solutions.push([...sol]);
        counters.soluciones++;
        const id = pathOf(n);
        closeNode(id, 'solucion');
        if (sc.template === 'todas') {
          emit('solucion', 'imprimir', `pos == sol.length (${n}): solución completa {${sol.join(', ')}}. Se imprime.`, { node: id });
          stack.pop();
          emit('retorno', 'retorno-base', `return: termina backtracking(${n}) y se vuelve a la llamada anterior.`, { pos: n - 1, node: id });
        } else {
          emit('solucion', 'caso-base', `pos == sol.length (${n}): ¡todos tienen mesa! Distribución {${sol.join(', ')}}.`, { node: id });
          while (stack.length) {
            const f = stack.pop()!;
            emit('retorno-exito', f.pos === n ? 'caso-base' : 'exito', `backtracking(${f.pos}) devuelve true: se conserva la solución.`, {
              pos: f.pos,
              node: id,
            });
          }
          emit('fin', 'exito', 'La búsqueda termina con una distribución válida.', { pos: n, node: id });
        }
        break;
      }
      case 'fin': {
        if (top.lastTried !== m - 1) fail(`el for terminó sin probar todas las mesas (última: ${top.lastTried})`);
        const id = pathOf(top.pos);
        stack.pop();
        if (sc.template === 'primera') {
          closeNode(id, 'agotado');
          emit('sin-opciones', 'fin-for', `Ninguna mesa sirve para ${nameAt(top.pos)}: backtracking(${top.pos}) devuelve false.`, {
            pos: top.pos,
            node: id,
          });
          if (!stack.length) emit('fin', 'fin-for', 'No existe ninguna distribución válida.', { pos: 0, node: '' });
        } else {
          emit('retorno', 'fin-for', `El for de backtracking(${top.pos}) terminó: se vuelve a la llamada anterior.`, {
            pos: top.pos,
            node: id,
          });
          if (!stack.length) emit('fin', 'fin-for', `Recorrido completo: ${counters.soluciones} soluciones encontradas.`, { pos: 0, node: '' });
        }
        break;
      }
      case 'deshacer': {
        const mesa = top.mesa ?? fail('no hay asignación que deshacer');
        if (sol[top.pos] !== mesa) fail('la casilla no coincide con la mesa del for');
        sol[top.pos] = -1;
        ocupacion[mesa]--;
        if (ocupacion[mesa] < 0) fail('ocupación negativa');
        const who = nameAt(top.pos);
        if (sc.template === 'primera') {
          counters.retrocesos++;
          emit('retroceso', 'deshacer', `Retroceso: la llamada siguiente falló. ocupacion[${mesa}]--; sol[${top.pos}] = -1 → ${who} deja libre la mesa ${mesa + 1}.`, {
            mesa,
            node: pathOf(top.pos),
          });
        } else {
          emit('deshacer', 'deshacer', `Se deshace sol[${top.pos}] = ${mesa} para probar la siguiente mesa de ${who}.`, {
            mesa,
            node: pathOf(top.pos),
          });
        }
        break;
      }
    }
  }
  if (stack.length) fail('el guion terminó con llamadas pendientes');
  return { steps, tree: [...tree.values()] };
}

/** Estado de un nodo del árbol en un paso dado (derivado, no almacenado). */
export function nodeStateAt(node: TreeNode, step: TraceStep): 'oculto' | 'visitado' | 'actual' | 'podado' | 'solucion' | 'agotado' {
  if (node.bornAt > step.index) return 'oculto';
  if (node.closedAt !== null && node.closedAt <= step.index) return node.outcome!;
  if (step.node === node.id || step.node.startsWith(node.id ? `${node.id}.` : '')) {
    return step.node === node.id ? 'actual' : 'visitado';
  }
  return 'visitado';
}
