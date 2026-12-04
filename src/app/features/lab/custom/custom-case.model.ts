import { ConfiguracionDto, RespuestaMotor, ZonaDto } from '../../../core/interfaces/seating-engine.port';
import { GUESTS } from '../../../data/guests/guests.data';
import { EduScenario } from '../model/edu-types';

/**
 * «Crea tu propio caso de backtracking».
 *
 * Estado AISLADO del laboratorio: no toca los 40 invitados de la boda, sus
 * restricciones, la distribución vigente del simulador ni el salón. Se guarda
 * en su propia clave de localStorage. El orden de la lista ES el orden natural
 * que usa la estrategia BASICO (pos = índice en la lista); los ids no cambian
 * al reordenar.
 */

export const CUSTOM_CASE_KEY = 'hqlms.laboratorio.caso.v1';

export const LIMITS = { minGuests: 3, maxGuests: 6, minTables: 2, maxTables: 4, minCapacity: 1, maxCapacity: 6 } as const;

export type UnionTipo = 'PAREJA' | 'MENOR' | 'FAMILIA';

export interface CaseGuest {
  /** id estable: el mismo id del personaje en la boda (también define su apariencia). */
  readonly id: number;
  readonly name: string;
  readonly minor: boolean;
}

export interface CaseTable {
  /** id estable de la mesa (1, 2, 3…); el número visible es su posición + 1. */
  readonly id: number;
  readonly capacity: number;
  readonly zone: ZonaDto;
  /** ids de mesas vecinas (relación simétrica). */
  readonly neighbors: readonly number[];
}

export interface CaseConflict {
  readonly a: number;
  readonly b: number;
  readonly grave: boolean;
}

export interface CaseUnion {
  readonly a: number;
  readonly b: number;
  readonly tipo: UnionTipo;
}

export interface CaseRule {
  readonly guest: number;
  readonly modo: 'EVITAR' | 'SOLO';
  readonly zona: ZonaDto;
}

export interface CustomCase {
  readonly guests: readonly CaseGuest[];
  readonly tables: readonly CaseTable[];
  readonly conflicts: readonly CaseConflict[];
  readonly unions: readonly CaseUnion[];
  readonly rules: readonly CaseRule[];
}

const person = (id: number): CaseGuest => {
  const g = GUESTS.find((x) => x.id === id)!;
  return { id, name: g.name, minor: g.isMinor };
};

/**
 * Caso inicial: en este orden, Patricia se queda sin mesa válida y obliga a
 * deshacer la decisión de Fernando (un retroceso real, visible paso a paso).
 */
export const DEFAULT_CASE: CustomCase = {
  guests: [person(0), person(3), person(1), person(2), person(35)],
  tables: [
    { id: 1, capacity: 2, zone: 'CERCA_NOVIOS', neighbors: [2] },
    { id: 2, capacity: 2, zone: 'CENTRO', neighbors: [1, 3] },
    { id: 3, capacity: 2, zone: 'FONDO', neighbors: [2] },
  ],
  conflicts: [
    { a: 0, b: 1, grave: true },
    { a: 1, b: 2, grave: false },
    { a: 0, b: 3, grave: false },
  ],
  unions: [
    { a: 0, b: 2, tipo: 'PAREJA' },
    { a: 1, b: 3, tipo: 'PAREJA' },
  ],
  rules: [],
};

/** Personajes que se pueden elegir (los 40 de la boda, con su id real). */
export const CHARACTER_CHOICES: readonly CaseGuest[] = GUESTS.map((g) => ({ id: g.id, name: g.name, minor: g.isMinor }));

const samePair = (x: { a: number; b: number }, a: number, b: number) => (x.a === a && x.b === b) || (x.a === b && x.b === a);

export interface CaseIssue {
  readonly level: 'error' | 'aviso';
  readonly text: string;
}

/**
 * Contradicciones y errores EVIDENTES, antes de llamar al motor. Lo que no es
 * evidente (por ejemplo, que no exista distribución) lo decide Java.
 */
export function caseIssues(c: CustomCase): CaseIssue[] {
  const out: CaseIssue[] = [];
  const name = (id: number) => c.guests.find((g) => g.id === id)?.name ?? `#${id}`;
  if (c.guests.length < LIMITS.minGuests || c.guests.length > LIMITS.maxGuests)
    out.push({ level: 'error', text: `Debe haber entre ${LIMITS.minGuests} y ${LIMITS.maxGuests} invitados.` });
  if (c.tables.length < LIMITS.minTables || c.tables.length > LIMITS.maxTables)
    out.push({ level: 'error', text: `Debe haber entre ${LIMITS.minTables} y ${LIMITS.maxTables} mesas.` });
  const seats = c.tables.reduce((s, t) => s + t.capacity, 0);
  if (seats < c.guests.length)
    out.push({ level: 'aviso', text: `Hay ${c.guests.length} invitados y solo ${seats} puestos: el motor lo demostrará sin buscar.` });
  for (const x of [...c.conflicts, ...c.unions]) if (x.a === x.b) out.push({ level: 'error', text: `${name(x.a)} no puede tener una relación consigo mismo.` });
  for (const k of c.conflicts)
    if (c.unions.some((u) => samePair(u, k.a, k.b)))
      out.push({ level: 'aviso', text: `${name(k.a)} y ${name(k.b)} deben sentarse juntos y a la vez están en conflicto: contradicción.` });
  for (const g of c.guests)
    if (g.minor && !c.unions.some((u) => u.tipo === 'MENOR' && (u.a === g.id || u.b === g.id) && !c.guests.find((x) => x.id === (u.a === g.id ? u.b : u.a))?.minor))
      out.push({ level: 'aviso', text: `${g.name} es menor de edad: necesita una unión «Menor y responsable» con un adulto (si no, Java rechaza la entrada).` });
  const rulesBy = new Map<number, CaseRule[]>();
  for (const r of c.rules) rulesBy.set(r.guest, [...(rulesBy.get(r.guest) ?? []), r]);
  for (const [g, rs] of rulesBy) {
    const allowed = c.tables.filter((t) => rs.every((r) => (r.modo === 'EVITAR' ? t.zone !== r.zona : t.zone === r.zona)));
    if (!allowed.length) out.push({ level: 'aviso', text: `Ninguna mesa cumple las reglas de ubicación de ${name(g)}.` });
  }
  return out;
}

/** Configuración para la API (contrato existente). Los invitados van en el orden elegido. */
export function toConfig(c: CustomCase): ConfiguracionDto {
  return {
    invitados: c.guests.map((g) => ({ id: g.id, nombre: g.name, esMenor: g.minor })),
    mesas: c.tables.map((t, i) => ({ id: t.id, numero: i + 1, capacidad: t.capacity, zona: t.zone, vecinas: [...t.neighbors] })),
    conflictos: c.conflicts.map((k) => ({ a: k.a, b: k.b, gravedad: k.grave ? 'GRAVE' : 'NORMAL', motivo: 'Caso del laboratorio' })),
    uniones: c.unions.map((u) => ({ a: u.a, b: u.b, tipo: u.tipo, motivo: 'Caso del laboratorio' })),
    reglasUbicacion: c.rules.map((r) => ({ invitado: r.guest, modo: r.modo, zona: r.zona, motivo: 'Caso del laboratorio' })),
  };
}

/**
 * Escenario educativo para reproducir la respuesta de Java: los invitados se
 * ordenan según `ordenBusqueda` (el orden que REALMENTE usó la estrategia).
 */
export function scenarioFor(c: CustomCase, resp: RespuestaMotor, title: string): EduScenario {
  const order = resp.ordenBusqueda?.length ? resp.ordenBusqueda : c.guests.map((g) => g.id);
  const byId = new Map(c.guests.map((g) => [g.id, g]));
  const key = (id: number) => `g${id}`;
  const tIndex = new Map(c.tables.map((t, i) => [t.id, i]));
  const ruleIds = new Set<'capacidad' | 'incompatibilidad' | 'distancia' | 'union' | 'zona'>(['capacidad']);
  if (c.rules.length) ruleIds.add('zona');
  if (c.conflicts.length) ruleIds.add('incompatibilidad');
  if (c.conflicts.some((k) => k.grave)) ruleIds.add('distancia');
  if (c.unions.length) ruleIds.add('union');
  return {
    id: 'caso-propio',
    title,
    template: 'primera',
    source: 'motor',
    guests: order.map((id, pos) => ({ pos, key: key(id), name: byId.get(id)?.name ?? `#${id}`, guestId: id })),
    tables: c.tables.map((t, i) => ({
      index: i,
      capacity: t.capacity,
      neighbors: t.neighbors.map((id) => tIndex.get(id)!).filter((x) => x !== undefined),
      nearCouple: t.zone === 'CERCA_NOVIOS',
    })),
    conflicts: c.conflicts.map((k) => ({ a: key(k.a), b: key(k.b), severity: k.grave ? 'grave' : 'normal', reason: 'Caso del laboratorio' })),
    unions: c.unions.map((u) => ({ a: key(u.a), b: key(u.b), reason: u.tipo === 'MENOR' ? 'Menor y responsable' : u.tipo === 'FAMILIA' ? 'Familia' : 'Pareja' })),
    zones: c.rules.map((r) => ({ guest: key(r.guest), reason: `${r.modo === 'EVITAR' ? 'evita' : 'solo puede estar en'} la zona ${ZONA_LABEL[r.zona]}` })),
    rules: [...ruleIds],
    declared: [],
    script: [],
  };
}

export const ZONA_LABEL: Record<ZonaDto, string> = { CERCA_NOVIOS: 'cerca de los novios', CENTRO: 'centro', FONDO: 'fondo' };

// ---------------------------------------------------------------- Edición (funciones puras)

export function normalizePair(a: number, b: number): [number, number] {
  return a < b ? [a, b] : [b, a];
}

export function addConflict(c: CustomCase, a: number, b: number, grave: boolean): CustomCase | string {
  if (a === b) return 'Elige dos personas distintas.';
  if (c.conflicts.some((k) => samePair(k, a, b))) return 'Ya existe un conflicto entre esas dos personas.';
  return { ...c, conflicts: [...c.conflicts, { a, b, grave }] };
}

export function addUnion(c: CustomCase, a: number, b: number, tipo: UnionTipo): CustomCase | string {
  if (a === b) return 'Elige dos personas distintas.';
  if (c.unions.some((u) => samePair(u, a, b))) return 'Ya existe una unión entre esas dos personas.';
  return { ...c, unions: [...c.unions, { a, b, tipo }] };
}

export function addRule(c: CustomCase, guest: number, modo: 'EVITAR' | 'SOLO', zona: ZonaDto): CustomCase | string {
  if (c.rules.some((r) => r.guest === guest && r.modo === modo && r.zona === zona)) return 'Esa regla ya existe.';
  return { ...c, rules: [...c.rules, { guest, modo, zona }] };
}

/** Quita un invitado y TODAS sus relaciones (no deja restricciones huérfanas). */
export function removeGuest(c: CustomCase, id: number): CustomCase {
  return {
    ...c,
    guests: c.guests.filter((g) => g.id !== id),
    conflicts: c.conflicts.filter((k) => k.a !== id && k.b !== id),
    unions: c.unions.filter((u) => u.a !== id && u.b !== id),
    rules: c.rules.filter((r) => r.guest !== id),
  };
}

export function addGuest(c: CustomCase, id: number): CustomCase {
  if (c.guests.some((g) => g.id === id) || c.guests.length >= LIMITS.maxGuests) return c;
  const g = CHARACTER_CHOICES.find((x) => x.id === id);
  return g ? { ...c, guests: [...c.guests, g] } : c;
}

export function moveGuest(c: CustomCase, id: number, delta: -1 | 1): CustomCase {
  const i = c.guests.findIndex((g) => g.id === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= c.guests.length) return c;
  const list = [...c.guests];
  [list[i], list[j]] = [list[j], list[i]];
  return { ...c, guests: list };
}

export function addTable(c: CustomCase): CustomCase {
  if (c.tables.length >= LIMITS.maxTables) return c;
  const id = Math.max(0, ...c.tables.map((t) => t.id)) + 1;
  return { ...c, tables: [...c.tables, { id, capacity: 2, zone: 'CENTRO', neighbors: [] }] };
}

export function removeTable(c: CustomCase, id: number): CustomCase {
  if (c.tables.length <= LIMITS.minTables) return c;
  return { ...c, tables: c.tables.filter((t) => t.id !== id).map((t) => ({ ...t, neighbors: t.neighbors.filter((x) => x !== id) })) };
}

export function setCapacity(c: CustomCase, id: number, capacity: number): CustomCase {
  const cap = Math.max(LIMITS.minCapacity, Math.min(LIMITS.maxCapacity, Math.round(capacity) || LIMITS.minCapacity));
  return { ...c, tables: c.tables.map((t) => (t.id === id ? { ...t, capacity: cap } : t)) };
}

export function setZone(c: CustomCase, id: number, zone: ZonaDto): CustomCase {
  return { ...c, tables: c.tables.map((t) => (t.id === id ? { ...t, zone } : t)) };
}

/** Alterna la vecindad entre dos mesas (siempre simétrica). */
export function toggleNeighbor(c: CustomCase, a: number, b: number): CustomCase {
  if (a === b) return c;
  const on = c.tables.find((t) => t.id === a)?.neighbors.includes(b);
  return {
    ...c,
    tables: c.tables.map((t) => {
      if (t.id !== a && t.id !== b) return t;
      const other = t.id === a ? b : a;
      return { ...t, neighbors: on ? t.neighbors.filter((x) => x !== other) : [...t.neighbors, other].sort((x, y) => x - y) };
    }),
  };
}

// ---------------------------------------------------------------- Persistencia aislada

export function loadCase(storage: Pick<Storage, 'getItem'> | null): CustomCase {
  try {
    const raw = storage?.getItem(CUSTOM_CASE_KEY);
    if (!raw) return DEFAULT_CASE;
    const c = JSON.parse(raw) as CustomCase;
    if (!Array.isArray(c.guests) || !Array.isArray(c.tables) || !Array.isArray(c.conflicts) || !Array.isArray(c.unions) || !Array.isArray(c.rules))
      return DEFAULT_CASE;
    return c;
  } catch {
    return DEFAULT_CASE;
  }
}

export function saveCase(storage: Pick<Storage, 'setItem'> | null, c: CustomCase): void {
  try {
    storage?.setItem(CUSTOM_CASE_KEY, JSON.stringify(c));
  } catch {
    /* almacenamiento lleno o bloqueado: el caso sigue en memoria */
  }
}
