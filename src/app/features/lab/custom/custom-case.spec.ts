import { RespuestaMotor } from '../../../core/interfaces/seating-engine.port';
import { traceFromEngine, TraceMismatchError } from '../model/engine-trace';
import {
  addConflict,
  addUnion,
  caseIssues,
  CUSTOM_CASE_KEY,
  DEFAULT_CASE,
  loadCase,
  moveGuest,
  removeGuest,
  removeTable,
  saveCase,
  scenarioFor,
  setCapacity,
  toConfig,
  toggleNeighbor,
} from './custom-case.model';
import { BASICO_REAL, BASICO_TRUNCADO_REAL, OPTIMIZADO_REAL } from './fixtures/respuestas-reales';

const tableIds = DEFAULT_CASE.tables.map((t) => t.id);
const traceOf = (r: RespuestaMotor, est: 'BASICO' | 'OPTIMIZADO') => traceFromEngine(scenarioFor(DEFAULT_CASE, r, 'prueba'), r, est, tableIds);

describe('Crea tu propio caso · traza real del motor', () => {
  it('BASICO: los contadores del último paso coinciden con las métricas de Java', () => {
    const t = traceOf(BASICO_REAL, 'BASICO');
    const last = t.steps[t.steps.length - 1].counters;
    const m = BASICO_REAL.metricas!;
    expect(last.llamadas).toBe(m.llamadasRecursivas);
    expect(last.asignaciones).toBe(m.asignaciones);
    expect(last.podas).toBe(m.podasSinClasificar);
    expect(last.retrocesos).toBe(m.retrocesos);
    expect(last.soluciones).toBe(1);
    expect(t.truncated).toBe(false);
    // Un paso por evento, más la «elección válida» que precede a cada asignación.
    expect(t.steps.length).toBe(BASICO_REAL.eventos!.length + m.asignaciones);
  });

  it('BASICO: la solución reproducida es la distribución que devolvió Java', () => {
    const sc = scenarioFor(DEFAULT_CASE, BASICO_REAL, 'prueba');
    const t = traceFromEngine(sc, BASICO_REAL, 'BASICO', tableIds);
    const sol = t.steps.find((s) => s.kind === 'solucion')!.sol;
    sc.guests.forEach((g, pos) => expect(tableIds[sol[pos]]).toBe(BASICO_REAL.distribucion![String(g.guestId)]));
    expect(t.tree.find((n) => n.outcome === 'solucion')).toBeDefined();
  });

  it('distingue la llamada agotada (RETROCESO) de la restauración (DESHACER_ASIGNACION)', () => {
    const t = traceOf(BASICO_REAL, 'BASICO');
    const agotada = t.steps.filter((s) => s.kind === 'sin-opciones');
    const deshecha = t.steps.filter((s) => s.kind === 'retroceso');
    expect(agotada.every((s) => s.javaEvent === 'RETROCESO')).toBe(true);
    expect(deshecha.every((s) => s.javaEvent === 'DESHACER_ASIGNACION')).toBe(true);
    expect(agotada.length).toBe(1);
    expect(deshecha.length).toBe(1);
    // Patricia (pos 2) se queda sin mesa y se deshace la decisión de Fernando (pos 1).
    expect(agotada[0].pos).toBe(2);
    expect(deshecha[0].pos).toBe(1);
    expect(deshecha[0].sol[1]).toBe(-1);
  });

  it('cada poda trae la restricción que nombró Java', () => {
    const t = traceOf(BASICO_REAL, 'BASICO');
    const podas = t.steps.filter((s) => s.kind === 'poda');
    expect(podas.length).toBe(7);
    for (const p of podas) expect(p.failed?.detail.length).toBeGreaterThan(0);
    expect(new Set(podas.map((p) => p.failed!.rule))).toEqual(new Set(['incompatibilidad', 'distancia', 'union', 'capacidad']));
  });

  it('OPTIMIZADO: usa el orden heurístico real y sus métricas coinciden', () => {
    const sc = scenarioFor(DEFAULT_CASE, OPTIMIZADO_REAL, 'prueba');
    expect(sc.guests.map((g) => g.guestId)).toEqual(OPTIMIZADO_REAL.ordenBusqueda);
    const t = traceFromEngine(sc, OPTIMIZADO_REAL, 'OPTIMIZADO', tableIds);
    const last = t.steps[t.steps.length - 1].counters;
    const m = OPTIMIZADO_REAL.metricas!;
    expect(last.llamadas).toBe(m.llamadasRecursivas);
    expect(last.asignaciones).toBe(m.asignaciones);
    expect(last.retrocesos).toBe(m.retrocesos);
    expect(t.steps.filter((s) => s.kind === 'evaluar').length).toBe(m.opcionesEvaluadas);
  });

  it('una traza truncada se informa y no se completa con eventos inventados', () => {
    const t = traceOf(BASICO_TRUNCADO_REAL, 'BASICO');
    expect(t.truncated).toBe(true);
    expect(t.shownEvents).toBe(12);
    expect(t.totalEvents).toBe(30);
    const last = t.steps[t.steps.length - 1];
    expect(last.text).toContain('Traza truncada');
    expect(last.counters.llamadas).toBeLessThan(BASICO_TRUNCADO_REAL.metricas!.llamadasRecursivas);
    expect(t.steps.some((s) => s.kind === 'solucion')).toBe(false);
  });

  it('si sol[] del evento no coincide con la reproducción, se rechaza la traza', () => {
    const eventos = BASICO_REAL.eventos!.map((e) => (e.tipo === 'ASIGNACION_VALIDA' && e.pos === 0 ? { ...e, sol: [99, -1, -1, -1, -1] } : e));
    expect(() => traceOf({ ...BASICO_REAL, eventos }, 'BASICO')).toThrow(TraceMismatchError);
  });
});

describe('Crea tu propio caso · edición y aislamiento', () => {
  it('no permite conflictos consigo mismo ni duplicados', () => {
    expect(addConflict(DEFAULT_CASE, 0, 0, false)).toBeTypeOf('string');
    expect(addConflict(DEFAULT_CASE, 1, 0, false)).toBeTypeOf('string'); // ya existe 0–1
    expect(addUnion(DEFAULT_CASE, 2, 0, 'PAREJA')).toBeTypeOf('string');
    const ok = addConflict(DEFAULT_CASE, 3, 35, true);
    expect(typeof ok).toBe('object');
  });

  it('detecta la contradicción unión + conflicto en la misma pareja', () => {
    const c = addConflict(DEFAULT_CASE, 0, 2, false);
    expect(typeof c).toBe('object');
    expect(caseIssues(c as typeof DEFAULT_CASE).some((i) => i.text.includes('contradicción'))).toBe(true);
    expect(caseIssues(DEFAULT_CASE)).toEqual([]);
  });

  it('reordenar cambia el orden natural pero no los ids', () => {
    const c = moveGuest(DEFAULT_CASE, 1, -1);
    expect(c.guests.map((g) => g.id)).toEqual([0, 1, 3, 2, 35]);
    expect(toConfig(c).invitados.map((g) => g.id)).toEqual([0, 1, 3, 2, 35]);
    expect(new Set(c.guests.map((g) => g.id))).toEqual(new Set(DEFAULT_CASE.guests.map((g) => g.id)));
  });

  it('quitar un invitado elimina sus relaciones; quitar una mesa limpia la vecindad', () => {
    const c = removeGuest(DEFAULT_CASE, 1);
    expect(c.conflicts.some((k) => k.a === 1 || k.b === 1)).toBe(false);
    expect(c.unions.some((u) => u.a === 1 || u.b === 1)).toBe(false);
    const t = removeTable(DEFAULT_CASE, 2);
    expect(t.tables.flatMap((x) => x.neighbors)).not.toContain(2);
  });

  it('la vecindad es simétrica y la capacidad tiene límites', () => {
    const c = toggleNeighbor(DEFAULT_CASE, 1, 3);
    expect(c.tables.find((t) => t.id === 1)!.neighbors).toContain(3);
    expect(c.tables.find((t) => t.id === 3)!.neighbors).toContain(1);
    expect(toggleNeighbor(c, 3, 1).tables.find((t) => t.id === 1)!.neighbors).not.toContain(3);
    expect(setCapacity(DEFAULT_CASE, 1, 99).tables[0].capacity).toBe(6);
    expect(setCapacity(DEFAULT_CASE, 1, 0).tables[0].capacity).toBe(1);
  });

  it('se guarda en su propia clave, sin tocar la boda ni la distribución', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    saveCase(storage, moveGuest(DEFAULT_CASE, 3, 1));
    expect([...store.keys()]).toEqual([CUSTOM_CASE_KEY]);
    expect(loadCase(storage).guests[1].id).toBe(1);
    expect(loadCase({ getItem: () => '{roto' })).toBe(DEFAULT_CASE);
  });
});
