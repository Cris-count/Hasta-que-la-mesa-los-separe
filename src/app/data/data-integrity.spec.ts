import { GUESTS, COUPLE } from './guests/guests.data';
import { CONFLICTS } from './conflicts/conflicts.data';
import { MANDATORY_UNIONS, PLACEMENT_RULES } from './relationships/relationships.data';
import { TABLES } from './tables/tables.data';
import { SURPRISE_GUESTS } from './demonstration-scenarios/surprise-guests.data';
import { GUEST_STORIES } from './guests/guest-stories.data';
import { KINSHIP } from './relationships/kinship.data';
import { pairKey } from '../core/models';

/**
 * Integridad de los datos centralizados. No valida la existencia de una
 * solución (eso corresponde al motor Java), solo la coherencia estructural.
 */
describe('Datos centralizados del caso', () => {
  const ids = new Set(GUESTS.map((g) => g.id));

  it('tiene 40 invitados con identificadores únicos 0–39', () => {
    expect(GUESTS.length).toBe(40);
    expect(ids.size).toBe(40);
    for (let i = 0; i < 40; i++) expect(ids.has(i)).toBe(true);
  });

  it('reparte 20 invitados por familia y dos novios', () => {
    expect(GUESTS.filter((g) => g.family === 'novia').length).toBe(20);
    expect(GUESTS.filter((g) => g.family === 'novio').length).toBe(20);
    expect(COUPLE.length).toBe(2);
  });

  it('tiene 8 mesas de 6 puestos (48 en total) con vecindad simétrica', () => {
    expect(TABLES.length).toBe(8);
    expect(TABLES.reduce((s, t) => s + t.capacity, 0)).toBe(48);
    for (const t of TABLES) {
      for (const n of t.neighbors) expect(TABLES[n].neighbors).toContain(t.index);
    }
  });

  it('representa los conflictos como pares simétricos sin duplicados', () => {
    const keys = CONFLICTS.map((c) => pairKey(c.a, c.b));
    expect(new Set(keys).size).toBe(CONFLICTS.length);
    for (const c of CONFLICTS) {
      expect(c.a).toBeLessThan(c.b);
      expect(ids.has(c.a) && ids.has(c.b)).toBe(true);
    }
  });

  it('no contradice uniones obligatorias con conflictos', () => {
    const conflictKeys = new Set(CONFLICTS.map((c) => pairKey(c.a, c.b)));
    const unionKeys = MANDATORY_UNIONS.map((u) => pairKey(u.a, u.b));
    expect(new Set(unionKeys).size).toBe(unionKeys.length);
    for (const k of unionKeys) expect(conflictKeys.has(k)).toBe(false);
  });

  it('asigna un adulto responsable a cada menor', () => {
    for (const g of GUESTS.filter((x) => x.isMinor)) {
      const u = MANDATORY_UNIONS.find((m) => m.kind === 'menor' && (m.a === g.id || m.b === g.id));
      expect(u).toBeDefined();
    }
  });

  it('referencia invitados existentes en ubicaciones y escenarios sorpresa', () => {
    for (const r of PLACEMENT_RULES) expect(ids.has(r.guestId)).toBe(true);
    for (const s of SURPRISE_GUESTS) {
      for (const id of [...s.conflictsWith, ...s.mustSitWith]) expect(ids.has(id)).toBe(true);
    }
  });

  it('da una historia a cada invitado', () => {
    for (const g of GUESTS) expect(GUEST_STORIES[g.id]?.length ?? 0).toBeGreaterThan(20);
  });

  it('define parentescos entre invitados existentes de la misma familia, sin duplicados', () => {
    const familyOf = new Map(GUESTS.map((g) => [g.id, g.family]));
    const keys = KINSHIP.map((k) => pairKey(k.a, k.b));
    expect(new Set(keys).size).toBe(KINSHIP.length);
    expect(new Set(KINSHIP.map((k) => k.id)).size).toBe(KINSHIP.length);
    for (const k of KINSHIP) {
      expect(ids.has(k.a) && ids.has(k.b)).toBe(true);
      expect(familyOf.get(k.a)).toBe(familyOf.get(k.b));
    }
  });
});
