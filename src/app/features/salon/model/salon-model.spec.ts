import { TABLES } from '../../../data/tables/tables.data';
import { illustrativeAssignment, DEMO_STATE_EVENTS } from './demo-data';
import { buildHallLayout, footprint, generateChairs, minChairDistance, ringOrder, tableRadius } from './hall-layout';
import { depthOf, distance, project, unproject, zIndexOf } from './iso';
import { pathLength, pointAt, routeBetweenChairs, routeFromEntrance } from './motion';
import { DEFAULT_CONFIG, TEST_CONFIG } from './scene-config';
import { applySceneEvent, emptyScene, occupancyOf, replay, seatGuests, tableVisualState } from './scene-state';

describe('Salón: proyección', () => {
  it('proyecta según la fórmula dimétrica y la inversa recupera el punto', () => {
    expect(project({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
    expect(project({ x: 1, y: 0 })).toEqual({ x: 40, y: 20 });
    expect(project({ x: 0, y: 1 })).toEqual({ x: -40, y: 20 });
    expect(project({ x: 1, y: 1, z: 1 }).y).toBe(40 - 52);
    for (const p of [{ x: 3.2, y: 7.9 }, { x: 12, y: 0.5 }]) {
      const back = unproject(project(p));
      expect(back.x).toBeCloseTo(p.x, 9);
      expect(back.y).toBeCloseTo(p.y, 9);
    }
  });

  it('la profundidad crece hacia la cámara y usa el punto de apoyo', () => {
    expect(depthOf({ x: 5, y: 5 })).toBeGreaterThan(depthOf({ x: 4, y: 5 }));
    // La altura no cambia la profundidad (las cabezas no reordenan las capas).
    expect(zIndexOf({ x: 5, y: 5, z: 2 })).toBe(zIndexOf({ x: 5, y: 5 }));
  });
});

describe('Salón: mesas y sillas', () => {
  const layout = buildHallLayout(DEFAULT_CONFIG.tables);

  it('genera 8 mesas y 48 sillas desde las capacidades, con ids estables y únicos', () => {
    expect(layout.tables.length).toBe(8);
    expect(layout.chairs.length).toBe(TABLES.reduce((s, t) => s + t.capacity, 0));
    expect(new Set(layout.chairs.map((c) => c.id)).size).toBe(48);
    expect(layout.chairs[0].id).toBe('m0-s0');
    expect(buildHallLayout(DEFAULT_CONFIG.tables).chairs.map((c) => c.id)).toEqual(layout.chairs.map((c) => c.id));
  });

  it('redistribuye las sillas si cambia la capacidad', () => {
    const six = generateChairs(0, { x: 0, y: 0 }, 6);
    const eight = generateChairs(0, { x: 0, y: 0 }, 8);
    expect(eight.length).toBe(8);
    expect(tableRadius(8)).toBeGreaterThan(tableRadius(6));
    for (const set of [six, eight]) {
      const r = set.map((c) => distance(c.world, { x: 0, y: 0 }));
      r.forEach((x) => expect(x).toBeCloseTo(r[0], 9));
      for (let i = 0; i < set.length; i++) {
        expect(distance(set[i].world, set[(i + 1) % set.length].world)).toBeGreaterThan(0.9);
      }
    }
    // Simetría respecto al eje de la cámara: hay sillas al frente y al fondo.
    expect(six.filter((c) => c.side === 'frente').length).toBe(2);
    expect(six.filter((c) => c.side === 'fondo').length).toBe(2);
  });

  it('ninguna silla ni mesa se solapa y todo queda dentro del salón', () => {
    expect(minChairDistance(layout)).toBeGreaterThan(0.9);
    for (const a of layout.tables)
      for (const b of layout.tables)
        if (a.index < b.index) expect(distance(a.world, b.world)).toBeGreaterThan(footprint(a.capacity) + footprint(b.capacity));
    for (const c of layout.chairs) {
      expect(c.world.x).toBeGreaterThan(0.5);
      expect(c.world.y).toBeGreaterThan(0.5);
      expect(c.world.x).toBeLessThan(layout.size - 0.5);
      expect(c.world.y).toBeLessThan(layout.size - 0.5);
    }
  });

  it('el anillo sigue la vecindad del modelo y no contradice ninguna restricción', () => {
    expect(ringOrder(DEFAULT_CONFIG.tables)).toEqual({ order: [0, 1, 4, 5, 7, 6, 3, 2], fromModel: true });
    expect(layout.audit.ringFromModel).toBe(true);
    expect(layout.audit.drawnNotNeighbors).toEqual([]);
    expect(layout.audit.neighborsNotDrawn).toEqual([]);
  });

  it('las mesas 1 y 2 quedan más cerca de los novios y las 7 y 8 más lejos', () => {
    const d = layout.tables.map((t) => distance(t.world, layout.headTable.world));
    const sorted = [...d].sort((a, b) => a - b);
    expect(d[0]).toBeLessThanOrEqual(sorted[1]);
    expect(d[1]).toBeLessThanOrEqual(sorted[1]);
    expect(d[6]).toBeGreaterThanOrEqual(sorted[6]);
    expect(d[7]).toBeGreaterThanOrEqual(sorted[6]);
    expect(layout.tables.filter((t) => t.zone === 'cerca-novios').map((t) => t.index)).toEqual([0, 1]);
  });

  it('si la vecindad no forma un anillo, lo informa en vez de inventarla', () => {
    const broken = DEFAULT_CONFIG.tables.map((t) => (t.index === 0 ? { ...t, neighbors: [1] } : t));
    const l = buildHallLayout(broken);
    expect(l.audit.ringFromModel).toBe(false);
    expect(l.audit.drawnNotNeighbors.length + l.audit.neighborsNotDrawn.length).toBeGreaterThan(0);
  });
});

describe('Salón: configuración alternativa', () => {
  const layout = buildHallLayout(TEST_CONFIG.tables);

  it('9 mesas (la novena de 8 puestos), 56 sillas y 41 invitados', () => {
    expect(layout.tables.length).toBe(9);
    expect(layout.chairs.length).toBe(56);
    expect(layout.tables[8].chairs.length).toBe(8);
    expect(TEST_CONFIG.guestIds.length + TEST_CONFIG.extraGuests.length).toBe(41);
    expect(layout.audit.drawnNotNeighbors).toEqual([]);
    expect(layout.size).toBeGreaterThan(buildHallLayout(DEFAULT_CONFIG.tables).size);
    expect(minChairDistance(layout)).toBeGreaterThan(0.9);
  });

  it('la configuración real no se modifica', () => {
    expect(DEFAULT_CONFIG.tables[6].neighbors).toEqual([3, 7]);
    expect(TEST_CONFIG.isTest).toBe(true);
  });
});

describe('Salón: rutas de movimiento', () => {
  const layout = buildHallLayout(DEFAULT_CONFIG.tables);

  const clearOfTables = (path: { x: number; y: number }[]) => {
    for (let d = 0; d <= pathLength(path); d += 0.05) {
      const { p } = pointAt(path, d);
      for (const t of layout.tables) expect(distance(p, t.world)).toBeGreaterThan(t.radius + 0.1);
    }
  };

  it('desde la entrada hasta cualquier silla sin atravesar mesas', () => {
    for (const chair of layout.chairs) clearOfTables(routeFromEntrance(layout, chair));
  });

  it('entre sillas de mesas distintas sin atravesar mesas', () => {
    clearOfTables(routeBetweenChairs(layout, layout.tables[7].chairs[0], layout.tables[6].chairs[3]));
    clearOfTables(routeBetweenChairs(layout, layout.tables[0].chairs[4], layout.tables[5].chairs[1]));
  });
});

describe('Salón: estado visual y eventos', () => {
  const layout = buildHallLayout(DEFAULT_CONFIG.tables);
  const initial = applySceneEvent(emptyScene(), { type: 'distribucion-inicial', assignment: illustrativeAssignment(layout, DEFAULT_CONFIG.guestIds) });

  it('la distribución ilustrativa ocupa 40 de 48 puestos y deja 8 libres', () => {
    expect(initial.confirmed.size).toBe(40);
    const occ = layout.tables.map((t) => occupancyOf(initial, t.index));
    expect(occ.reduce((a, b) => a + b, 0)).toBe(40);
    expect(48 - 40).toBe(8);
    expect(tableVisualState(initial, 0, 6, false)).toBe('completa');
    expect(tableVisualState(initial, 6, 6, false)).toBe('parcial');
    expect(tableVisualState(initial, 7, 6, false)).toBe('disponible');
    expect(tableVisualState(initial, 7, 6, true)).toBe('seleccionada');
  });

  it('asigna sillas concretas y conserva la silla de quien no cambia de mesa', () => {
    const { seats, overflow } = seatGuests(layout, initial.confirmed);
    expect(seats.size).toBe(40);
    expect(overflow).toEqual([]);
    expect(seats.get(0)).toBe('m0-s0');
    const moved = new Map(initial.confirmed);
    moved.set(5, 7);
    const again = seatGuests(layout, moved, seats);
    expect(again.seats.get(0)).toBe('m0-s0');
    expect(again.seats.get(5)!.startsWith('m7-')).toBe(true);
  });

  it('una asignación provisional no mueve a nadie; la nueva distribución sí, y marca reubicados', () => {
    let s = applySceneEvent(initial, { type: 'invitado-nuevo', guestId: 100 });
    s = applySceneEvent(s, { type: 'asignacion-provisional', guestId: 100, tableIndex: 7 });
    expect(s.confirmed).toBe(initial.confirmed);
    expect(s.pending).toEqual([100]);
    expect(tableVisualState(s, 7, 6, false)).toBe('valida');
    s = applySceneEvent(s, { type: 'retroceso', guestId: 100 });
    expect(s.search.provisional.size).toBe(0);
    const next = [...initial.confirmed].map(([id, t]) => [id, id === 35 ? 7 : t] as [number, number]);
    s = applySceneEvent(s, { type: 'nueva-distribucion', assignment: [...next, [100, 7]] });
    expect(s.relocated).toEqual([35]);
    expect(s.pending).toEqual([]);
    expect(tableVisualState(s, 7, 6, false)).toBe('reorganizada');
  });

  it('la poda y la evaluación tienen prioridad sobre la ocupación', () => {
    let s = applySceneEvent(initial, { type: 'mesa-evaluada', guestId: 100, tableIndex: 2 });
    expect(tableVisualState(s, 2, 6, false)).toBe('evaluacion');
    s = applySceneEvent(s, { type: 'poda', guestId: 100, tableIndex: 2, restrictionId: 'x' });
    expect(tableVisualState(s, 2, 6, false)).toBe('conflicto');
    s = applySceneEvent(s, { type: 'restaurar' });
    expect(tableVisualState(s, 2, 6, false)).toBe('completa');
  });

  it('la secuencia de demostración termina restaurada y sin tocar la distribución', () => {
    const base = [{ type: 'distribucion-inicial', assignment: illustrativeAssignment(layout, DEFAULT_CONFIG.guestIds) } as const];
    const end = replay([...base, ...DEMO_STATE_EVENTS.map((d) => d.event)]);
    expect(end.confirmed.size).toBe(40);
    expect(end.search.provisional.size).toBe(0);
    expect(end.pending).toEqual([100]);
    // Reproducir hasta un paso intermedio es determinista.
    expect(replay([...base, ...DEMO_STATE_EVENTS.map((d) => d.event)], 3).search.pruned).toBeNull();
    expect(replay([...base, ...DEMO_STATE_EVENTS.map((d) => d.event)], 4).search.pruned?.tableIndex).toBe(0);
  });

  it('sin-asignar devuelve invitados a pendientes', () => {
    const s = applySceneEvent(initial, { type: 'sin-asignar', guestIds: [3] });
    expect(s.confirmed.has(3)).toBe(false);
    expect(s.pending).toEqual([3]);
  });
});
