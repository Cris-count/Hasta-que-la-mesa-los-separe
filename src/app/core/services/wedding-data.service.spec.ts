import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { NewGuestInput, STORAGE_KEY, WeddingDataService } from './wedding-data.service';
import { toEngineError } from './http-seating-engine';
import { GUESTS } from '../../data/guests/guests.data';

function nuevo(over: Partial<NewGuestInput> = {}): NewGuestInput {
  return {
    name: 'Inventada',
    relation: 'Conocida de la profesora',
    family: 'externo',
    story: 'Llegó con el profesor.',
    isMinor: false,
    mood: 'tranquilo',
    appearance: GUESTS[0].appearance,
    conflicts: [],
    unions: [],
    rules: [],
    responsibleAdult: null,
    ...over,
  };
}

describe('WeddingDataService (datos editables de la boda)', () => {
  let s: WeddingDataService;

  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
    TestBed.resetTestingModule();
    s = TestBed.inject(WeddingDataService);
  });

  it('parte del caso del enunciado: 40 invitados y 8 mesas', () => {
    expect(s.guests().length).toBe(40);
    expect(s.tables.length).toBe(8);
    expect(s.modified()).toBe(false);
  });

  it('agrega un invitado con id nuevo y estable, y nunca reutiliza ids', () => {
    const r = s.addGuest(nuevo());
    expect(r.ok).toBe(true);
    expect(r.id).toBe(40);
    s.removeGuest(40);
    expect(s.addGuest(nuevo({ name: 'Otra' })).id).toBe(41);
  });

  it('registra los conflictos del formulario de forma simétrica (a < b)', () => {
    const r = s.addGuest(nuevo({ conflicts: [{ with: 3, severity: 'grave', reason: 'Celos' }] }));
    const c = s.conflict(3, r.id as number);
    expect(c?.a).toBe(3);
    expect(c?.b).toBe(r.id);
    expect(s.conflict(r.id as number, 3)).toBe(c);
  });

  it('rechaza conflictos duplicados, consigo mismo y contradicciones directas con una unión', () => {
    const r = s.addGuest(nuevo({ unions: [{ with: 5, kind: 'familia', reason: 'x' }] }));
    const id = r.id as number;
    expect(s.addConflict(id, id, 'normal', '').ok).toBe(false);
    expect(s.addConflict(id, 5, 'normal', '').errors[0]).toContain('Contradicción');
    expect(s.addConflict(id, 6, 'normal', '').ok).toBe(true);
    expect(s.addConflict(6, id, 'grave', '').errors[0]).toContain('Ya existe');
  });

  it('el formulario rechaza conflicto y unión con la misma persona', () => {
    const r = s.addGuest(nuevo({ conflicts: [{ with: 2, severity: 'normal', reason: '' }], unions: [{ with: 2, kind: 'familia', reason: '' }] }));
    expect(r.ok).toBe(false);
    expect(r.errors.join(' ')).toContain('Contradicción');
  });

  it('un menor exige un adulto responsable, que se registra como unión «menor»', () => {
    expect(s.addGuest(nuevo({ isMinor: true })).ok).toBe(false);
    const r = s.addGuest(nuevo({ isMinor: true, responsibleAdult: 0 }));
    expect(r.ok).toBe(true);
    expect(s.union(0, r.id as number)?.kind).toBe('menor');
  });

  it('advierte contradicciones indirectas (cadena de uniones entre dos personas en conflicto)', () => {
    const a = s.addGuest(nuevo({ name: 'A' })).id as number;
    const b = s.addGuest(nuevo({ name: 'B' })).id as number;
    const c = s.addGuest(nuevo({ name: 'C' })).id as number;
    s.addUnion(a, b, 'familia', '');
    s.addUnion(b, c, 'familia', '');
    const r = s.addConflict(a, c, 'normal', '');
    expect(r.ok).toBe(true);
    expect(r.warnings.some((w) => w.includes('Contradicción indirecta'))).toBe(true);
  });

  it('retirar a un invitado elimina también sus restricciones', () => {
    const before = s.conflicts().length;
    expect(s.conflictsOf(0).length).toBeGreaterThan(0);
    s.removeGuest(0);
    expect(s.conflictsOf(0).length).toBe(0);
    expect(s.conflicts().length).toBeLessThan(before);
    expect(s.guest(0)).toBeUndefined();
  });

  it('avisa cuando la capacidad total no alcanza', () => {
    // 48 sillas; con una mesa de 2 aún quedan 44 ≥ 40: sin aviso.
    expect(s.setTableCapacity(0, 2).warnings).toEqual([]);
    s.setTableCapacity(1, 2);
    s.setTableCapacity(2, 2);
    // Cuatro mesas de 2 y cuatro de 6: 32 sillas para 40 invitados.
    expect(s.setTableCapacity(3, 2).warnings[0]).toContain('32 sillas para 40 invitados');
    expect(s.setTableCapacity(0, 13).ok).toBe(false);
  });

  it('la vecindad es simétrica', () => {
    s.setNeighbors(0, 5, true);
    expect(s.tables.find((t) => t.index === 0)?.neighbors).toContain(5);
    expect(s.tables.find((t) => t.index === 5)?.neighbors).toContain(0);
  });

  it('agrega una mesa intercalada en el anillo y la quita restaurando la vecindad', () => {
    const a = 3;
    const b = s.tables.find((t) => t.index === a)!.neighbors[0];
    const r = s.addTable(6, 'fondo', [a, b]);
    expect(r.ok).toBe(true);
    const nueva = r.id as number;
    expect(nueva).toBe(8);
    expect(s.tableNumber(nueva)).toBe(9);
    expect(s.tables.find((t) => t.index === a)!.neighbors).toContain(nueva);
    expect(s.tables.find((t) => t.index === a)!.neighbors).not.toContain(b);
    expect(s.stats().seats).toBe(54);
    s.removeTable(nueva);
    expect(s.tables.length).toBe(8);
    expect(s.tables.find((t) => t.index === a)!.neighbors).toContain(b);
  });

  it('los números de mesa se buscan por índice, no por posición', () => {
    s.removeTable(0);
    expect(s.tableNumber(1)).toBe(2);
  });

  it('exporta la configuración para Java (preferir se envía como SOLO)', () => {
    const id = s.addGuest(nuevo({ rules: [{ mode: 'preferir', zone: 'fondo', reason: '' }] })).id as number;
    const cfg = s.toConfiguracion();
    expect(cfg.invitados.length).toBe(41);
    expect(cfg.reglasUbicacion.find((r) => r.invitado === id)?.modo).toBe('SOLO');
  });

  it('persiste en este navegador y se restaura con reset()', () => {
    s.addGuest(nuevo());
    expect(localStorage.getItem(STORAGE_KEY)).toContain('Inventada');
    s.reset();
    expect(s.guests().length).toBe(40);
    expect(s.modified()).toBe(false);
  });

  it('precarga a Cristina con los datos del enunciado', () => {
    const p = s.surpriseInput('cristina')!;
    expect(p.name).toBe('Cristina');
    expect(p.conflicts.map((c) => c.with).sort()).toEqual([0, 1, 2]);
    expect(p.unions.map((u) => u.with)).toEqual([35]);
    expect(p.rules[0].zone).toBe('cerca-novios');
  });
});

describe('toEngineError (mensajes por tipo de fallo)', () => {
  it('sin conexión o proxy sin backend → BACKEND_CAIDO', () => {
    for (const status of [0, 502, 503, 504]) {
      expect(toEngineError(new HttpErrorResponse({ status })).kind).toBe('BACKEND_CAIDO');
    }
  });

  it('400 → ENTRADA_INVALIDA con el mensaje de la API', () => {
    const e = toEngineError(new HttpErrorResponse({ status: 400, error: { estado: 'ENTRADA_INVALIDA', mensaje: 'JSON mal formado' } }));
    expect(e.kind).toBe('ENTRADA_INVALIDA');
    expect(e.message).toBe('JSON mal formado');
  });

  it('500 → ERROR_INTERNO', () => {
    expect(toEngineError(new HttpErrorResponse({ status: 500 })).kind).toBe('ERROR_INTERNO');
  });
});
