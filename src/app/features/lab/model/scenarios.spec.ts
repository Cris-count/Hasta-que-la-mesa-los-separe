import { EduScenario, ScriptOp } from './edu-types';
import { TEMPLATES, TEMPLATE_CUENTA, linesFor } from './code-templates';
import { LEVELS } from './levels';
import { buildRecursionTrace } from './recursion-trace';
import { REORGANIZACION, movedCount } from './reorganization.data';
import { NIVEL_2, NIVEL_3, NIVEL_4, NIVEL_5, SCENARIOS } from './scenarios.data';
import { ScriptError, buildTrace, nodeStateAt } from './trace-builder';
import { evaluate, firstFailure, isCompleteSolution } from './validator';

/**
 * ORÁCULO DE PRUEBA (solo vive en esta prueba): recorrido en profundidad que
 * sigue exactamente la plantilla Java mostrada. Sirve para comprobar que los
 * guiones predefinidos no inventan podas ni retrocesos.
 */
function oracle(sc: EduScenario): ScriptOp[] {
  const n = sc.guests.length;
  const sol = Array(n).fill(-1);
  const occ = sc.tables.map(() => 0);
  const ops: ScriptOp[] = [];
  const bt = (pos: number): boolean => {
    if (pos === n) {
      ops.push({ t: 'base' });
      return sc.template === 'primera';
    }
    for (let mesa = 0; mesa < sc.tables.length; mesa++) {
      const failed = firstFailure(evaluate(sc, sol, occ, pos, mesa));
      if (failed) {
        ops.push(failed.against ? { t: 'poda', mesa, regla: failed.rule, con: failed.against } : { t: 'poda', mesa, regla: failed.rule });
        continue;
      }
      ops.push({ t: 'asignar', mesa });
      sol[pos] = mesa;
      occ[mesa]++;
      if (bt(pos + 1)) return true;
      occ[mesa]--;
      sol[pos] = -1;
      ops.push({ t: 'deshacer' });
    }
    ops.push({ t: 'fin' });
    return false;
  };
  bt(0);
  return ops;
}

function allAssignments(sc: EduScenario): number[][] {
  const out: number[][] = [];
  const total = sc.tables.length ** sc.guests.length;
  for (let x = 0; x < total; x++) {
    const sol: number[] = [];
    let t = x;
    for (let i = 0; i < sc.guests.length; i++) {
      sol.push(t % sc.tables.length);
      t = Math.floor(t / sc.tables.length);
    }
    out.push(sol);
  }
  return out;
}

describe('Escenarios educativos', () => {
  for (const sc of SCENARIOS) {
    describe(sc.id, () => {
      const trace = buildTrace(sc);

      it('el guion coincide exactamente con el recorrido de la plantilla Java', () => {
        expect(sc.script).toEqual(oracle(sc));
      });

      it('nunca deja ocupaciones negativas ni supera capacidades', () => {
        for (const s of trace.steps) {
          s.ocupacion.forEach((o, m) => {
            expect(o).toBeGreaterThanOrEqual(0);
            expect(o).toBeLessThanOrEqual(sc.tables[m].capacity);
          });
        }
      });

      it('mantiene sol[] y la ocupación en correspondencia', () => {
        for (const s of trace.steps) {
          const counted = sc.tables.map((t) => s.sol.filter((m) => m === t.index).length);
          expect(counted).toEqual([...s.ocupacion]);
          for (const m of s.sol) expect(m === -1 || (m >= 0 && m < sc.tables.length)).toBe(true);
        }
      });

      it('mantiene la pila coherente con la profundidad', () => {
        for (const s of trace.steps) {
          if (s.stack.length) {
            expect(s.depth).toBe(s.stack.length - 1);
            s.stack.forEach((f, i) => expect(f.pos).toBe(i));
            // Mientras se busca, las casillas posteriores a la pila siguen en -1.
            // Al propagar el éxito (retorno-exito) la solución se conserva completa.
            if (s.kind !== 'retorno-exito') {
              s.sol.forEach((m, pos) => {
                if (pos >= s.stack.length) expect(m).toBe(-1);
              });
            }
          }
        }
      });

      it('cada evento apunta a líneas reales del código mostrado', () => {
        const tpl = TEMPLATES[sc.template];
        for (const s of trace.steps) {
          const lines = linesFor(tpl, s.anchor);
          expect(lines.length).toBeGreaterThan(0);
          for (const l of lines) expect(l).toBeLessThanOrEqual(tpl.lines.length);
        }
      });

      it('el caso base solo ocurre con pos == sol.length', () => {
        for (const s of trace.steps.filter((x) => x.kind === 'solucion')) {
          expect(s.sol.every((m) => m >= 0)).toBe(true);
          expect(s.stack[s.stack.length - 1].pos).toBe(sc.guests.length);
          expect(isCompleteSolution(sc, s.sol)).toBe(true);
        }
      });

      it('cada poda indica invitado, mesa, regla y causa, y no hace llamada recursiva', () => {
        trace.steps.forEach((s, i) => {
          if (s.kind !== 'poda') return;
          expect(s.mesa).not.toBeNull();
          expect(s.failed?.status).toBe('incumple');
          expect(s.failed?.detail.length).toBeGreaterThan(10);
          const next = trace.steps[i + 1];
          expect(next.kind === 'llamada' && next.pos === s.pos + 1).toBe(false);
        });
      });

      it('el árbol refleja exactamente los pasos', () => {
        const decisions = trace.steps.filter((s) => s.kind === 'eleccion' || s.kind === 'poda').length;
        expect(trace.tree.length).toBe(decisions + 1);
        for (const s of trace.steps.filter((x) => x.kind === 'poda')) {
          const node = trace.tree.find((t) => t.id === s.node)!;
          expect(node.outcome).toBe('podado');
          expect(node.closedAt).toBe(s.index);
          expect(nodeStateAt(node, s)).toBe('podado');
          expect(nodeStateAt(node, trace.steps[s.index - 1])).toBe('oculto');
        }
      });

      it('es determinista: reconstruir la traza da los mismos estados (paso anterior = estado anterior)', () => {
        const again = buildTrace(sc);
        expect(again.steps).toEqual(trace.steps);
      });
    });
  }

  it('rechaza guiones falsos (poda sin motivo, mesa saltada, retroceso inventado)', () => {
    const fakePoda: EduScenario = { ...NIVEL_3, script: [{ t: 'poda', mesa: 0, regla: 'capacidad' }] };
    expect(() => buildTrace(fakePoda)).toThrow(ScriptError);
    const skip: EduScenario = { ...NIVEL_3, script: [{ t: 'asignar', mesa: 1 }] };
    expect(() => buildTrace(skip)).toThrow(ScriptError);
    const fakeBack: EduScenario = { ...NIVEL_3, script: [{ t: 'asignar', mesa: 0 }, { t: 'fin' }] };
    expect(() => buildTrace(fakeBack)).toThrow(ScriptError);
  });

  it('nivel 2: sin restricciones, enumera las 2^3 = 8 soluciones', () => {
    const t = buildTrace(NIVEL_2);
    expect(t.steps[t.steps.length - 1].solutions.length).toBe(8);
    expect(t.steps.some((s) => s.kind === 'poda')).toBe(false);
  });

  it('nivel 3: poda por capacidad y por incompatibilidad, sin retroceder', () => {
    const t = buildTrace(NIVEL_3);
    const rules = t.steps.filter((s) => s.kind === 'poda').map((s) => s.failed!.rule);
    expect(rules).toContain('capacidad');
    expect(rules).toContain('incompatibilidad');
    expect(t.steps.some((s) => s.kind === 'retroceso')).toBe(false);
    expect(t.steps.some((s) => s.kind === 'solucion')).toBe(true);
  });

  it('nivel 4: existe un retroceso real que deshace una asignación válida', () => {
    const t = buildTrace(NIVEL_4);
    const back = t.steps.find((s) => s.kind === 'retroceso')!;
    expect(back).toBeDefined();
    // La asignación deshecha había sido válida y se había hecho antes.
    const assigned = t.steps.find((s) => s.kind === 'asignacion' && s.pos === back.pos && s.mesa === back.mesa && s.index < back.index);
    expect(assigned).toBeDefined();
    // Antes del retroceso, el siguiente invitado se quedó sin opciones.
    expect(t.steps[back.index - 1].kind).toBe('sin-opciones');
    // Después se prueba otra mesa para el mismo invitado.
    const nextChoice = t.steps.find((s) => s.index > back.index && s.kind === 'eleccion' && s.pos === back.pos)!;
    expect(nextChoice.mesa!).toBeGreaterThan(back.mesa!);
    const final = t.steps.find((s) => s.kind === 'solucion')!;
    expect(isCompleteSolution(NIVEL_4, final.sol)).toBe(true);
    expect([...final.sol]).toEqual([...REORGANIZACION.original]);
  });

  it('nivel 5: la distribución inicial es válida y tiene un puesto libre', () => {
    const t = buildTrace(NIVEL_5);
    const start = t.steps[LEVELS[4].startAt(t.steps)];
    expect(start.pos).toBe(6);
    expect([...start.sol.slice(0, 6)]).toEqual([...REORGANIZACION.original]);
    const seats = NIVEL_5.tables.reduce((s, x) => s + x.capacity, 0);
    expect(seats - start.ocupacion.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(1);
  });

  it('nivel 5: Cristina no puede ubicarse sin mover a nadie', () => {
    const t = buildTrace(NIVEL_5);
    const start = t.steps[LEVELS[4].startAt(t.steps)];
    for (const table of NIVEL_5.tables) {
      expect(firstFailure(evaluate(NIVEL_5, start.sol, start.ocupacion, 6, table.index))).toBeDefined();
    }
  });

  it('nivel 5: la reorganización es válida y se compara con la original', () => {
    const t = buildTrace(NIVEL_5);
    const final = t.steps.find((s) => s.kind === 'solucion')!;
    expect(isCompleteSolution(NIVEL_5, final.sol)).toBe(true);
    expect([...final.sol]).toEqual([...REORGANIZACION.found]);
    expect(movedCount(REORGANIZACION.original, final.sol)).toBe(2);
    expect(t.steps.filter((s) => s.kind === 'retroceso' && s.index > LEVELS[4].startAt(t.steps)).length).toBeGreaterThan(0);
  });

  it('nivel 5: el mínimo de 2 movimientos está comprobado con todas las asignaciones', () => {
    const all = allAssignments(NIVEL_5);
    expect(all.length).toBe(REORGANIZACION.totalAsignaciones);
    const valid = all.filter((s) => isCompleteSolution(NIVEL_5, s));
    expect(valid.map((s) => s.join(''))).toEqual(expect.arrayContaining(REORGANIZACION.candidates.map((c) => c.sol.join(''))));
    expect(valid.length).toBe(REORGANIZACION.candidates.length);
    const best = Math.min(...valid.map((s) => movedCount(REORGANIZACION.original, s)));
    expect(best).toBe(2);
    for (const c of REORGANIZACION.candidates) {
      expect(movedCount(REORGANIZACION.original, c.sol)).toBe(c.moved.length);
    }
  });

  it('nivel 1: cuenta(3) apila cuatro llamadas, imprime 3, 2, 1 y vacía la pila', () => {
    const steps = buildRecursionTrace(3);
    expect(Math.max(...steps.map((s) => s.stack.length))).toBe(4);
    expect(steps[steps.length - 1].output).toEqual(['3', '2', '1']);
    expect(steps[steps.length - 1].stack.length).toBe(0);
    expect(steps.filter((s) => s.kind === 'caso-base').length).toBe(1);
    for (const s of steps) expect(linesFor(TEMPLATE_CUENTA, s.anchor).length).toBeGreaterThan(0);
  });
});
