import { Estrategia, EventoDto, RespuestaMotor, RestriccionDto } from '../../../core/interfaces/seating-engine.port';
import { CodeAnchor, Counters, EduScenario, RuleCheck, RuleId, StepKind, TraceStep, TreeNode } from './edu-types';
import { Trace } from './trace-builder';

/**
 * Convierte la traza REAL del motor Java (eventos de la API) en la misma
 * secuencia de fotografías que usa el laboratorio (TraceStep[] y TreeNode[]).
 *
 * No inventa eventos: cada paso sale de un evento del motor. Las únicas
 * fotografías derivadas son:
 *  - «Elección válida» justo antes de ASIGNACION_VALIDA (el motor solo asigna
 *    cuando esValida aceptó la mesa), y
 *  - la llamada inicial backtracking(0) de OPTIMIZADO, que el motor cuenta en
 *    llamadasRecursivas pero no emite como evento.
 * Si sol[] reconstruido no coincide con la copia que trae un evento, se lanza
 * TraceMismatchError: es preferible no mostrar nada a mostrar algo falso.
 */

export class TraceMismatchError extends Error {}

export interface EngineTrace extends Trace {
  readonly truncated: boolean;
  readonly shownEvents: number;
  readonly totalEvents: number;
}

const RULE_OF: Record<RestriccionDto, RuleId> = {
  CAPACIDAD: 'capacidad',
  INCOMPATIBILIDAD: 'incompatibilidad',
  VECINDAD: 'distancia',
  UNION: 'union',
  UBICACION: 'zona',
  COSTO: 'costo',
};

export function traceFromEngine(sc: EduScenario, resp: RespuestaMotor, estrategia: Estrategia, tableIds: readonly number[]): EngineTrace {
  const n = sc.guests.length;
  const m = sc.tables.length;
  const idx = new Map(tableIds.map((id, i) => [id, i]));
  const tableIndex = (id: number) => {
    const i = idx.get(id);
    if (i === undefined) throw new TraceMismatchError(`La mesa con id ${id} no existe en el caso.`);
    return i;
  };
  const sol: number[] = Array(n).fill(-1);
  const ocupacion: number[] = Array(m).fill(0);
  const stack: { pos: number; mesa: number | null }[] = [];
  const solutions: number[][] = [];
  const counters = { llamadas: 0, podas: 0, asignaciones: 0, retrocesos: 0, soluciones: 0 };
  const steps: TraceStep[] = [];
  const tree = new Map<string, TreeNode>();
  const events = resp.eventos ?? [];
  const optimized = estrategia === 'OPTIMIZADO';

  const nameAt = (pos: number) => sc.guests[pos]?.name ?? '';
  const pathOf = (pos: number) => sol.slice(0, pos).join('.');
  const child = (prefix: string, mesa: number) => (prefix ? `${prefix}.${mesa}` : `${mesa}`);
  const top = () => stack[stack.length - 1];

  const addNode = (id: string, parent: string | null, depth: number, mesa: number | null) => {
    if (!tree.has(id)) tree.set(id, { id, parent, depth, mesa, bornAt: steps.length, closedAt: null, outcome: null });
  };
  const closeNode = (id: string, outcome: TreeNode['outcome'], failed?: RuleCheck) => {
    const node = tree.get(id);
    if (node) tree.set(id, { ...node, closedAt: steps.length, outcome, failed });
  };

  const emit = (kind: StepKind, anchor: CodeAnchor, text: string, e: EventoDto | null, extra: { pos?: number; mesa?: number | null; node?: string; failed?: RuleCheck } = {}) => {
    const pos = extra.pos ?? top()?.pos ?? 0;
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
      stack: stack.map((f) => ({ ...f })),
      checks: extra.failed ? [extra.failed] : [],
      failed: extra.failed,
      node: extra.node ?? pathOf(Math.min(pos, n)),
      counters: { ...counters } as Counters,
      solutions: solutions.map((s) => [...s]),
      javaEvent: e?.tipo,
      javaStep: e?.paso,
    });
  };

  /** Comprueba la fotografía de sol[] que trae el evento (ids de mesa por posición). */
  const check = (e: EventoDto) => {
    if (!e.sol) return;
    const mine = sol.map((t) => (t < 0 ? -1 : tableIds[t]));
    if (e.sol.length !== mine.length || e.sol.some((v, i) => v !== mine[i]))
      throw new TraceMismatchError(`Paso ${e.paso} (${e.tipo}): sol[] del motor {${e.sol.join(', ')}} no coincide con la reproducción {${mine.join(', ')}}.`);
  };

  const pushCall = (pos: number) => {
    stack.push({ pos, mesa: null });
    counters.llamadas++;
  };

  addNode('', null, 0, null);

  for (const e of events) {
    switch (e.tipo) {
      case 'SEARCH_STARTED': {
        emit('inicio', 'firma', `Inicio. ${e.motivo} sol[] tiene ${n} casillas en -1 y todas las mesas están vacías.`, e, { pos: 0, node: '' });
        if (optimized) {
          pushCall(0);
          emit('llamada', 'firma', `Entra backtracking(0): se busca mesa para ${nameAt(0)}.`, null, { pos: 0, node: '' });
        }
        break;
      }
      case 'LLAMADA_RECURSIVA': {
        pushCall(e.pos);
        const who = e.pos < n ? `se busca mesa para ${nameAt(e.pos)}` : 'pos == sol.length';
        emit('llamada', optimized ? 'llamada' : 'firma', `Entra backtracking(${e.pos}): ${who}.`, e, { pos: e.pos });
        break;
      }
      case 'INVITADO_SELECCIONADO':
        break; // En OPTIMIZADO equivale a la entrada de la llamada, ya mostrada.
      case 'MESA_EVALUADA': {
        const mesa = tableIndex(e.mesaId);
        const f = top();
        if (f) f.mesa = mesa;
        emit('evaluar', 'evaluar', `${nameAt(e.pos)} intenta sentarse en la mesa ${mesa + 1}.`, e, { pos: e.pos, mesa });
        break;
      }
      case 'PODA': {
        const rule = RULE_OF[e.restriccion ?? 'CAPACIDAD'];
        if (e.mesaId < 0) {
          // Poda por costo de un nodo completo (solo al reorganizar).
          const id = pathOf(e.pos);
          const failed: RuleCheck = { rule, status: 'incumple', detail: e.motivo };
          counters.podas++;
          closeNode(id, 'podado', failed);
          emit('poda', 'poda', `Rama descartada por costo: ${e.motivo}`, e, { pos: e.pos, node: id, failed });
          stack.pop();
          break;
        }
        const mesa = tableIndex(e.mesaId);
        const f = top();
        if (f) f.mesa = mesa;
        const failed: RuleCheck = { rule, status: 'incumple', detail: e.motivo };
        const id = child(pathOf(e.pos), mesa);
        addNode(id, pathOf(e.pos), e.pos + 1, mesa);
        counters.podas++;
        closeNode(id, 'podado', failed);
        emit('poda', 'poda', `${nameAt(e.pos)} no puede sentarse en la mesa ${mesa + 1}: ${e.motivo}. Se descarta sin hacer la llamada recursiva.`, e, {
          pos: e.pos,
          mesa,
          node: id,
          failed,
        });
        break;
      }
      case 'ASIGNACION_VALIDA': {
        const mesa = tableIndex(e.mesaId);
        const f = top();
        if (f) f.mesa = mesa;
        const id = child(pathOf(e.pos), mesa);
        addNode(id, pathOf(e.pos), e.pos + 1, mesa);
        emit('eleccion', 'es-valida', `La mesa ${mesa + 1} cumple todas las restricciones para ${nameAt(e.pos)}.`, null, { pos: e.pos, mesa, node: id });
        sol[e.pos] = mesa;
        ocupacion[mesa]++;
        counters.asignaciones++;
        check(e);
        emit('asignacion', 'asignar-sol', `${nameAt(e.pos)} se sienta en la mesa ${mesa + 1}: sol[${e.pos}] = ${mesa}; ocupacion[${mesa}]++.`, e, {
          pos: e.pos,
          mesa,
          node: id,
        });
        break;
      }
      case 'RETORNO': {
        emit('retorno-exito', 'exito', `backtracking(${e.pos + 1}) devolvió true: se conserva la decisión de ${nameAt(e.pos)}.`, e, { pos: e.pos });
        stack.pop();
        break;
      }
      case 'SOLUCION_ENCONTRADA':
      case 'MEJOR_SOLUCION_ENCONTRADA': {
        check(e);
        solutions.push([...sol]);
        counters.soluciones++;
        const id = pathOf(n);
        closeNode(id, 'solucion');
        emit('solucion', 'caso-base', `Caso base: pos == sol.length (${n}). ¡Todos tienen mesa! sol = {${sol.join(', ')}}.`, e, { pos: n, node: id });
        stack.pop();
        break;
      }
      case 'DESHACER_ASIGNACION': {
        const mesa = tableIndex(e.mesaId);
        if (sol[e.pos] !== mesa) throw new TraceMismatchError(`Paso ${e.paso}: se deshace la mesa ${mesa + 1} pero sol[${e.pos}] = ${sol[e.pos]}.`);
        sol[e.pos] = -1;
        ocupacion[mesa]--;
        counters.retrocesos++;
        check(e);
        emit('retroceso', 'deshacer', `Se deshace la decisión: ${nameAt(e.pos)} se levanta de la mesa ${mesa + 1}. ocupacion[${mesa}]--; sol[${e.pos}] = -1.`, e, {
          pos: e.pos,
          mesa,
          node: pathOf(e.pos),
        });
        break;
      }
      case 'RETROCESO': {
        const id = pathOf(e.pos);
        closeNode(id, 'agotado');
        const back = e.pos > 0 ? ` Hay que regresar a la decisión de ${nameAt(e.pos - 1)}.` : ' No quedan decisiones anteriores.';
        emit('sin-opciones', 'fin-for', `${nameAt(e.pos)} no encuentra ninguna mesa válida: backtracking(${e.pos}) devuelve false.${back}`, e, { pos: e.pos, node: id });
        stack.pop();
        break;
      }
      case 'LIMIT_REACHED':
      case 'SEARCH_CANCELLED':
        emit('fin', 'fin-for', e.motivo, e, { pos: Math.min(top()?.pos ?? 0, n), node: '' });
        break;
      case 'SEARCH_FINISHED':
        emit('fin', counters.soluciones ? 'exito' : 'fin-for', e.motivo, e, { pos: counters.soluciones ? n : 0, node: counters.soluciones ? pathOf(n) : '' });
        break;
    }
  }

  const truncated = resp.trazaTruncada;
  if (truncated) {
    emit(
      'fin',
      'firma',
      `Traza truncada: se muestran ${events.length} de ${resp.eventosTotales} eventos. Los eventos siguientes no se reproducen; las métricas globales sí son exactas.`,
      null,
      { pos: Math.min(top()?.pos ?? 0, n) },
    );
  }
  return { steps, tree: [...tree.values()], truncated, shownEvents: events.length, totalEvents: resp.eventosTotales };
}
