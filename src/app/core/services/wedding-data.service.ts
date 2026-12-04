import { Injectable, computed, signal } from '@angular/core';
import {
  Conflict,
  ConflictSeverity,
  Expression,
  FamilyId,
  Guest,
  GuestAppearance,
  Kinship,
  MandatoryUnion,
  PlacementRule,
  UnionKind,
  WeddingTable,
  ZoneId,
} from '../models';
import { COUPLE, GUESTS } from '../../data/guests/guests.data';
import { GUEST_STORIES } from '../../data/guests/guest-stories.data';
import { CONFLICTS } from '../../data/conflicts/conflicts.data';
import { MANDATORY_UNIONS, PLACEMENT_RULES } from '../../data/relationships/relationships.data';
import { KINSHIP } from '../../data/relationships/kinship.data';
import { HEAD_TABLE, TABLES } from '../../data/tables/tables.data';
import { SURPRISE_GUESTS } from '../../data/demonstration-scenarios/surprise-guests.data';
import { ConfiguracionDto, ZonaDto } from '../interfaces/seating-engine.port';

export type ConflictLevel = 'calma' | 'tension' | 'drama' | 'explosivo';

export const CONFLICT_LEVELS: readonly { id: ConflictLevel; label: string; hint: string }[] = [
  { id: 'calma', label: 'En calma', hint: 'Sin conflictos registrados' },
  { id: 'tension', label: 'Tensión', hint: '1 conflicto' },
  { id: 'drama', label: 'Drama', hint: '2 o 3 conflictos' },
  { id: 'explosivo', label: 'Explosivo', hint: '4 o más conflictos' },
];

/** Agrupa parentescos para filtrar: «Prima» y «Primo» → «Primos». */
export const RELATION_GROUPS: readonly { id: string; label: string; match: RegExp }[] = [
  { id: 'padres', label: 'Padres', match: /^(Papá|Mamá)$/ },
  { id: 'nuevas-parejas', label: 'Madrastras y padrastros', match: /^(Madrastra|Padrastro)$/ },
  { id: 'hermanos', label: 'Hermanos', match: /^(Hermano|Hermana)$/ },
  { id: 'abuelos', label: 'Abuelos', match: /^(Abuelo|Abuela|Tío abuelo)$/ },
  { id: 'tios', label: 'Tíos', match: /^(Tío|Tía)$/ },
  { id: 'primos', label: 'Primos y parejas', match: /^(Primo|Prima|Pareja de .+)$/ },
  { id: 'menores', label: 'Sobrinos menores', match: /^(Sobrino|Sobrina)$/ },
  { id: 'allegados', label: 'Amigos y allegados', match: /^(Amig[oa]|Invitad[oa]|Conocid[oa])( .+)?$/ },
];

export const FAMILY_LABEL: Record<FamilyId, string> = {
  novia: 'Familia de la novia',
  novio: 'Familia del novio',
  externo: 'Invitados externos',
};

export const ZONE_LABEL: Record<ZoneId, string> = {
  'cerca-novios': 'las mesas cercanas a los novios',
  centro: 'las mesas del centro',
  fondo: 'las mesas del fondo',
};

const ZONA_DTO: Record<ZoneId, ZonaDto> = { 'cerca-novios': 'CERCA_NOVIOS', centro: 'CENTRO', fondo: 'FONDO' };

/** Datos del formulario «Tenemos un pequeño problema...». */
export interface NewGuestInput {
  name: string;
  nickname?: string;
  relation: string;
  family: FamilyId;
  story: string;
  isMinor: boolean;
  mood: Expression;
  appearance: GuestAppearance;
  conflicts: { with: number; severity: ConflictSeverity; reason: string }[];
  unions: { with: number; kind: UnionKind; reason: string }[];
  rules: { mode: 'evitar' | 'preferir'; zone: ZoneId; reason: string }[];
  /** Adulto responsable (obligatorio si es menor): se registra como unión «menor». */
  responsibleAdult?: number | null;
}

/** Resultado de una operación de edición. `errors` bloquea; `warnings` informa. */
export interface EditResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  readonly id?: number | string;
}

interface Snapshot {
  version: 1;
  nextGuestId: number;
  guests: Guest[];
  stories: Record<number, string>;
  conflicts: Conflict[];
  unions: MandatoryUnion[];
  rules: PlacementRule[];
  tables: WeddingTable[];
}

/** Límite de mesas del salón editable (igual que las configuraciones de prueba de la escena). */
export const MAX_WEDDING_TABLES = 12;

/** Clave de persistencia local (solo en este navegador; ver docs/USER_MANUAL.md). */
export const STORAGE_KEY = 'hqlms.boda.v1';

function initialSnapshot(): Snapshot {
  return {
    version: 1,
    nextGuestId: Math.max(...GUESTS.map((g) => g.id)) + 1,
    guests: GUESTS.map((g) => ({ ...g, origin: 'inicial' as const })),
    stories: { ...GUEST_STORIES },
    conflicts: [...CONFLICTS],
    unions: [...MANDATORY_UNIONS],
    rules: [...PLACEMENT_RULES],
    tables: TABLES.map((t) => ({ ...t, neighbors: [...t.neighbors] })),
  };
}

function loadSnapshot(): Snapshot {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as Snapshot;
      if (s.version === 1 && Array.isArray(s.guests) && Array.isArray(s.tables)) return s;
    }
  } catch {
    /* Datos corruptos o almacenamiento no disponible: se usa el caso inicial. */
  }
  return initialSnapshot();
}

/**
 * Datos de la boda: caso inicial del enunciado más los cambios del usuario.
 * Los ids de invitado son estables y nunca se reutilizan (`nextGuestId`).
 * Las cifras se DERIVAN de los datos, nunca se escriben a mano.
 */
@Injectable({ providedIn: 'root' })
export class WeddingDataService {
  private readonly state = signal<Snapshot>(loadSnapshot());

  readonly guests = computed<readonly Guest[]>(() => this.state().guests);
  readonly conflicts = computed<readonly Conflict[]>(() => this.state().conflicts);
  readonly unions = computed<readonly MandatoryUnion[]>(() => this.state().unions);
  readonly rules = computed<readonly PlacementRule[]>(() => this.state().rules);
  readonly tablesState = computed<readonly WeddingTable[]>(() => this.state().tables);
  /** Aumenta con cada cambio: permite marcar distribuciones como desactualizadas. */
  readonly revision = signal(0);

  readonly couple = COUPLE;
  readonly kinship: readonly Kinship[] = KINSHIP;
  readonly headTable = HEAD_TABLE;
  readonly surprises = SURPRISE_GUESTS;

  get placementRules(): readonly PlacementRule[] {
    return this.rules();
  }
  get tables(): readonly WeddingTable[] {
    return this.tablesState();
  }

  private readonly byId = computed(() => new Map(this.guests().map((g) => [g.id, g])));

  readonly stats = computed(() => ({
    guests: this.guests().length,
    tables: this.tablesState().length,
    seatsPerTable: this.tablesState()[0]?.capacity ?? 0,
    seats: this.tablesState().reduce((sum, t) => sum + t.capacity, 0),
    conflicts: this.conflicts().length,
    unions: this.unions().length,
  }));

  /** Hay cambios respecto al caso inicial del enunciado. */
  readonly modified = computed(() => JSON.stringify(this.state()) !== JSON.stringify(initialSnapshot()));

  /** Número visible de la mesa con ese índice estable (los índices no son posiciones del arreglo). */
  tableNumber(index: number): number {
    return this.tablesState().find((t) => t.index === index)?.number ?? index + 1;
  }

  guest(id: number): Guest | undefined {
    return this.byId().get(id);
  }

  story(id: number): string {
    return this.state().stories[id] ?? '';
  }

  conflictsOf(id: number): Conflict[] {
    return this.conflicts().filter((c) => c.a === id || c.b === id);
  }

  unionsOf(id: number): MandatoryUnion[] {
    return this.unions().filter((u) => u.a === id || u.b === id);
  }

  kinshipOf(id: number): Kinship[] {
    return this.kinship.filter((k) => k.a === id || k.b === id);
  }

  placementOf(id: number): PlacementRule[] {
    return this.rules().filter((p) => p.guestId === id);
  }

  /** El otro extremo de una relación simétrica. */
  other(rel: { a: number; b: number }, id: number): Guest | undefined {
    return this.guest(rel.a === id ? rel.b : rel.a);
  }

  conflictLevel(id: number): ConflictLevel {
    const n = this.conflictsOf(id).length;
    if (n === 0) return 'calma';
    if (n === 1) return 'tension';
    if (n <= 3) return 'drama';
    return 'explosivo';
  }

  relationGroup(relation: string): string {
    return RELATION_GROUPS.find((g) => g.match.test(relation))?.id ?? 'otros';
  }

  conflict(a: number, b: number): Conflict | undefined {
    const [x, y] = a < b ? [a, b] : [b, a];
    return this.conflicts().find((c) => c.a === x && c.b === y);
  }

  union(a: number, b: number): MandatoryUnion | undefined {
    const [x, y] = a < b ? [a, b] : [b, a];
    return this.unions().find((u) => u.a === x && u.b === y);
  }

  /** Invitados unidos transitivamente con `id` (incluido). */
  unionGroup(id: number, unions: readonly MandatoryUnion[] = this.unions()): Set<number> {
    const group = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const u of unions) {
        if (group.has(u.a) !== group.has(u.b)) {
          group.add(u.a);
          group.add(u.b);
          grew = true;
        }
      }
    }
    return group;
  }

  // ------------------------------------------------------------------ Invitados

  addGuest(input: NewGuestInput): EditResult {
    const errors = this.checkGuestInput(input, null);
    if (errors.length) return { ok: false, errors, warnings: [] };
    const s = this.state();
    const id = s.nextGuestId;
    const guest: Guest = {
      id,
      name: input.name.trim(),
      nickname: input.nickname?.trim() || undefined,
      relation: input.relation.trim(),
      family: input.family,
      situation: input.story.trim().split(/[.!?]/)[0].slice(0, 80) || input.relation.trim(),
      isMinor: input.isMinor,
      mood: input.mood,
      appearance: input.appearance,
      origin: 'agregado',
    };
    const warnings: string[] = [];
    this.commit({
      ...s,
      nextGuestId: id + 1,
      guests: [...s.guests, guest],
      stories: { ...s.stories, [id]: input.story.trim() },
    });
    for (const c of input.conflicts) warnings.push(...this.addConflict(id, c.with, c.severity, c.reason).errors);
    const unions = [...input.unions];
    if (input.isMinor && input.responsibleAdult != null && !unions.some((u) => u.with === input.responsibleAdult)) {
      unions.push({ with: input.responsibleAdult, kind: 'menor', reason: 'Adulto responsable del menor' });
    }
    for (const u of unions) warnings.push(...this.addUnion(id, u.with, u.kind, u.reason).errors);
    for (const r of input.rules) warnings.push(...this.addRule(id, r.mode, r.zone, r.reason).errors);
    warnings.push(...this.contradictionWarnings());
    return { ok: true, errors: [], warnings, id };
  }

  updateGuest(id: number, patch: Partial<Pick<Guest, 'name' | 'nickname' | 'relation' | 'family' | 'isMinor' | 'mood' | 'appearance'>> & { story?: string }): EditResult {
    const s = this.state();
    const g = s.guests.find((x) => x.id === id);
    if (!g) return { ok: false, errors: ['El invitado no existe.'], warnings: [] };
    if (patch.name !== undefined && !patch.name.trim()) return { ok: false, errors: ['El nombre no puede quedar vacío.'], warnings: [] };
    const { story, ...rest } = patch;
    const updated: Guest = { ...g, ...rest, name: (rest.name ?? g.name).trim() };
    this.commit({
      ...s,
      guests: s.guests.map((x) => (x.id === id ? updated : x)),
      stories: story === undefined ? s.stories : { ...s.stories, [id]: story },
    });
    const warnings = updated.isMinor && !this.hasResponsible(id) ? [`${updated.name} es menor y no tiene un adulto responsable.`] : [];
    return { ok: true, errors: [], warnings };
  }

  /** Elimina al invitado y todas sus restricciones. Su id no se reutiliza. */
  removeGuest(id: number): EditResult {
    const s = this.state();
    if (!s.guests.some((g) => g.id === id)) return { ok: false, errors: ['El invitado no existe.'], warnings: [] };
    const stories = { ...s.stories };
    delete stories[id];
    this.commit({
      ...s,
      guests: s.guests.filter((g) => g.id !== id),
      stories,
      conflicts: s.conflicts.filter((c) => c.a !== id && c.b !== id),
      unions: s.unions.filter((u) => u.a !== id && u.b !== id),
      rules: s.rules.filter((r) => r.guestId !== id),
    });
    return { ok: true, errors: [], warnings: this.contradictionWarnings() };
  }

  // ------------------------------------------------------------------ Restricciones

  addConflict(a: number, b: number, severity: ConflictSeverity, reason: string): EditResult {
    const err = this.checkPair(a, b);
    if (err) return { ok: false, errors: [err], warnings: [] };
    if (this.conflict(a, b)) return { ok: false, errors: [`Ya existe un conflicto entre ${this.name(a)} y ${this.name(b)}.`], warnings: [] };
    if (this.union(a, b)) {
      return { ok: false, errors: [`Contradicción: ${this.name(a)} y ${this.name(b)} tienen una unión obligatoria; no pueden estar además en conflicto.`], warnings: [] };
    }
    const [x, y] = a < b ? [a, b] : [b, a];
    const s = this.state();
    const c: Conflict = { id: `c-${x}-${y}`, a: x, b: y, severity, reason: reason.trim() || 'Sin motivo indicado' };
    this.commit({ ...s, conflicts: [...s.conflicts, c] });
    return { ok: true, errors: [], warnings: this.contradictionWarnings(), id: c.id };
  }

  updateConflict(id: string, severity: ConflictSeverity, reason: string): EditResult {
    const s = this.state();
    if (!s.conflicts.some((c) => c.id === id)) return { ok: false, errors: ['El conflicto no existe.'], warnings: [] };
    this.commit({ ...s, conflicts: s.conflicts.map((c) => (c.id === id ? { ...c, severity, reason: reason.trim() || c.reason } : c)) });
    return { ok: true, errors: [], warnings: [] };
  }

  removeConflict(id: string): EditResult {
    const s = this.state();
    this.commit({ ...s, conflicts: s.conflicts.filter((c) => c.id !== id) });
    return { ok: true, errors: [], warnings: [] };
  }

  addUnion(a: number, b: number, kind: UnionKind, reason: string): EditResult {
    const err = this.checkPair(a, b);
    if (err) return { ok: false, errors: [err], warnings: [] };
    if (this.union(a, b)) return { ok: false, errors: [`Ya existe una unión entre ${this.name(a)} y ${this.name(b)}.`], warnings: [] };
    if (this.conflict(a, b)) {
      return { ok: false, errors: [`Contradicción: ${this.name(a)} y ${this.name(b)} están en conflicto; no pueden tener además una unión obligatoria.`], warnings: [] };
    }
    const [x, y] = a < b ? [a, b] : [b, a];
    const s = this.state();
    const u: MandatoryUnion = { id: `u-${x}-${y}`, a: x, b: y, kind, reason: reason.trim() || 'Sin motivo indicado' };
    this.commit({ ...s, unions: [...s.unions, u] });
    return { ok: true, errors: [], warnings: this.contradictionWarnings(), id: u.id };
  }

  removeUnion(id: string): EditResult {
    const s = this.state();
    this.commit({ ...s, unions: s.unions.filter((u) => u.id !== id) });
    return { ok: true, errors: [], warnings: this.minorWarnings() };
  }

  addRule(guestId: number, mode: 'evitar' | 'preferir', zone: ZoneId, reason: string): EditResult {
    if (!this.guest(guestId)) return { ok: false, errors: ['El invitado no existe.'], warnings: [] };
    const s = this.state();
    if (s.rules.some((r) => r.guestId === guestId && r.zone === zone)) {
      return { ok: false, errors: [`${this.name(guestId)} ya tiene una regla para ${ZONE_LABEL[zone]}.`], warnings: [] };
    }
    const r: PlacementRule = { id: `r-${guestId}-${zone}`, guestId, mode, zone, reason: reason.trim() || 'Sin motivo indicado' };
    this.commit({ ...s, rules: [...s.rules, r] });
    return { ok: true, errors: [], warnings: this.contradictionWarnings(), id: r.id };
  }

  removeRule(id: string): EditResult {
    const s = this.state();
    this.commit({ ...s, rules: s.rules.filter((r) => r.id !== id) });
    return { ok: true, errors: [], warnings: [] };
  }

  // ------------------------------------------------------------------ Mesas

  setTableCapacity(index: number, capacity: number): EditResult {
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 12) {
      return { ok: false, errors: ['La capacidad debe ser un entero entre 1 y 12.'], warnings: [] };
    }
    const s = this.state();
    this.commit({ ...s, tables: s.tables.map((t) => (t.index === index ? { ...t, capacity } : t)) });
    const total = this.stats().seats;
    const n = this.guests().length;
    return { ok: true, errors: [], warnings: total < n ? [`Capacidad total insuficiente: ${total} sillas para ${n} invitados.`] : [] };
  }

  /**
   * Agrega una mesa (escenario G). Índice y número nuevos, nunca reutilizados.
   * Con `between = [a, b]` se intercala en el anillo: a y b dejan de ser
   * vecinas entre sí y pasan a ser vecinas de la nueva (misma regla que
   * features/salon/model/config-edit.ts).
   */
  addTable(capacity: number, zone: ZoneId, between?: readonly [number, number]): EditResult {
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 12) {
      return { ok: false, errors: ['La capacidad debe ser un entero entre 1 y 12.'], warnings: [] };
    }
    const s = this.state();
    if (s.tables.length >= MAX_WEDDING_TABLES) {
      return { ok: false, errors: [`El salón admite como máximo ${MAX_WEDDING_TABLES} mesas.`], warnings: [] };
    }
    const index = Math.max(-1, ...s.tables.map((t) => t.index)) + 1;
    const number = Math.max(0, ...s.tables.map((t) => t.number)) + 1;
    const valid = between && between[0] !== between[1] && between.every((i) => s.tables.some((t) => t.index === i));
    const [a, b] = valid ? between : [-1, -1];
    const tables = s.tables.map((t) =>
      t.index === a ? { ...t, neighbors: [...t.neighbors.filter((n) => n !== b), index].sort((x, y) => x - y) }
      : t.index === b ? { ...t, neighbors: [...t.neighbors.filter((n) => n !== a), index].sort((x, y) => x - y) }
      : t,
    );
    tables.push({ index, number, capacity, zone, neighbors: valid ? [a, b].sort((x, y) => x - y) : [] });
    this.commit({ ...s, tables });
    return { ok: true, errors: [], warnings: [], id: index };
  }

  /** Quita una mesa. Sus dos vecinas pasan a ser vecinas entre sí. */
  removeTable(index: number): EditResult {
    const s = this.state();
    const gone = s.tables.find((t) => t.index === index);
    if (!gone) return { ok: false, errors: ['La mesa no existe.'], warnings: [] };
    if (s.tables.length <= 1) return { ok: false, errors: ['Debe quedar al menos una mesa.'], warnings: [] };
    const [a, b] = gone.neighbors;
    const tables = s.tables
      .filter((t) => t.index !== index)
      .map((t) => {
        if (!t.neighbors.includes(index)) return t;
        const other = t.index === a ? b : t.index === b ? a : undefined;
        const rest = t.neighbors.filter((n) => n !== index);
        const add = other !== undefined && other !== t.index && !rest.includes(other) ? [other] : [];
        return { ...t, neighbors: [...rest, ...add].sort((x, y) => x - y) };
      });
    this.commit({ ...s, tables });
    const total = this.stats().seats;
    const n = this.guests().length;
    return { ok: true, errors: [], warnings: total < n ? [`Capacidad total insuficiente: ${total} sillas para ${n} invitados.`] : [] };
  }

  /** Activa o desactiva la vecindad entre dos mesas (siempre simétrica). */
  setNeighbors(i: number, j: number, neighbors: boolean): EditResult {
    if (i === j) return { ok: false, errors: ['Una mesa no puede ser vecina de sí misma.'], warnings: [] };
    const s = this.state();
    const upd = (t: WeddingTable, other: number): WeddingTable => {
      const set = new Set(t.neighbors);
      if (neighbors) set.add(other);
      else set.delete(other);
      return { ...t, neighbors: [...set].sort((x, y) => x - y) };
    };
    this.commit({ ...s, tables: s.tables.map((t) => (t.index === i ? upd(t, j) : t.index === j ? upd(t, i) : t)) });
    return { ok: true, errors: [], warnings: [] };
  }

  // ------------------------------------------------------------------ Escenarios

  /** Datos del formulario precargados con una sorpresa del enunciado. */
  surpriseInput(key: string): NewGuestInput | null {
    const s = SURPRISE_GUESTS.find((x) => x.key === key);
    if (!s) return null;
    return {
      name: s.name,
      relation: 'Invitada inesperada',
      family: 'externo',
      story: `${s.situation}. Llegó sin aviso y hay que reorganizar el salón.`,
      isMinor: false,
      mood: 'sorpresa',
      appearance: s.appearance,
      conflicts: s.conflictsWith.map((w) => ({ with: w, severity: 'normal' as const, reason: s.situation })),
      unions: s.mustSitWith.map((w) => ({ with: w, kind: 'familia' as const, reason: `${s.name} solo conoce a ${this.name(w)}` })),
      rules: s.avoidZones.map((z) => ({ mode: 'evitar' as const, zone: z, reason: 'Mejor lejos de los novios' })),
      responsibleAdult: null,
    };
  }

  /** ¿Ya hay un invitado agregado con el nombre de la sorpresa? */
  surpriseAdded(key: string): boolean {
    const s = SURPRISE_GUESTS.find((x) => x.key === key);
    return !!s && this.guests().some((g) => g.origin === 'agregado' && g.name === s.name);
  }

  /** Vuelve al caso inicial del enunciado. */
  reset(): void {
    this.commit(initialSnapshot());
  }

  // ------------------------------------------------------------------ Motor

  /** Configuración en el formato de la API Java (mismo mapeo que tools/export-wedding.mjs). */
  toConfiguracion(): ConfiguracionDto {
    const s = this.state();
    return {
      invitados: s.guests.map((g) => ({ id: g.id, nombre: g.name, esMenor: g.isMinor })),
      mesas: s.tables.map((t) => ({ id: t.index, numero: t.number, capacidad: t.capacity, zona: ZONA_DTO[t.zone], vecinas: [...t.neighbors] })),
      conflictos: s.conflicts.map((c) => ({ a: c.a, b: c.b, gravedad: c.severity === 'grave' ? ('GRAVE' as const) : ('NORMAL' as const), motivo: c.reason })),
      uniones: s.unions.map((u) => ({ a: u.a, b: u.b, tipo: u.kind.toUpperCase() as 'PAREJA' | 'MENOR' | 'FAMILIA', motivo: u.reason })),
      // «preferir» se envía como SOLO: el motor lo trata como obligatorio (ver WEDDING_RESTRICTIONS.md).
      reglasUbicacion: s.rules.map((p) => ({ invitado: p.guestId, modo: p.mode === 'evitar' ? ('EVITAR' as const) : ('SOLO' as const), zona: ZONA_DTO[p.zone], motivo: p.reason })),
    };
  }

  /** Advertencias globales: contradicciones transitivas y menores sin responsable. */
  contradictionWarnings(): string[] {
    const out: string[] = [];
    for (const c of this.conflicts()) {
      if (this.unionGroup(c.a).has(c.b)) {
        out.push(`Contradicción indirecta: ${this.name(c.a)} y ${this.name(c.b)} están en conflicto, pero una cadena de uniones obliga a sentarlos juntos.`);
      }
    }
    for (const r of this.rules()) {
      if (r.mode === 'preferir' && this.rules().some((o) => o.guestId === r.guestId && o.mode === 'preferir' && o.zone !== r.zone)) {
        out.push(`${this.name(r.guestId)} tiene dos zonas obligatorias distintas: ninguna mesa puede cumplir ambas.`);
      }
    }
    return [...new Set([...out, ...this.minorWarnings()])];
  }

  private minorWarnings(): string[] {
    return this.guests()
      .filter((g) => g.isMinor && !this.hasResponsible(g.id))
      .map((g) => `${g.name} es menor y no tiene un adulto responsable.`);
  }

  private hasResponsible(id: number): boolean {
    return this.unionsOf(id).some((u) => u.kind === 'menor' && !this.guest(u.a === id ? u.b : u.a)?.isMinor);
  }

  private checkGuestInput(input: NewGuestInput, selfId: number | null): string[] {
    const errors: string[] = [];
    if (!input.name.trim()) errors.push('Escribe el nombre del invitado.');
    if (!input.relation.trim()) errors.push('Indica el parentesco o la relación con los novios.');
    if (input.isMinor && input.responsibleAdult == null && !input.unions.some((u) => u.kind === 'menor')) {
      errors.push('Un menor debe tener un adulto responsable.');
    }
    if (input.isMinor && input.responsibleAdult != null && this.guest(input.responsibleAdult)?.isMinor) {
      errors.push('El adulto responsable no puede ser otro menor.');
    }
    const conflictIds = input.conflicts.map((c) => c.with);
    const unionIds = input.unions.map((u) => u.with).concat(input.responsibleAdult != null ? [input.responsibleAdult] : []);
    if (new Set(conflictIds).size !== conflictIds.length) errors.push('Hay conflictos repetidos con la misma persona.');
    for (const id of [...conflictIds, ...unionIds]) if (!this.guest(id) || id === selfId) errors.push(`El invitado ${id} no existe.`);
    const both = conflictIds.filter((id) => unionIds.includes(id));
    for (const id of both) errors.push(`Contradicción: no puede estar en conflicto y a la vez unido con ${this.name(id)}.`);
    const zones = input.rules.map((r) => r.zone);
    if (new Set(zones).size !== zones.length) errors.push('Hay dos reglas para la misma zona.');
    return [...new Set(errors)];
  }

  private checkPair(a: number, b: number): string | null {
    if (a === b) return 'Una persona no puede tener una restricción consigo misma.';
    if (!this.guest(a) || !this.guest(b)) return 'Alguno de los invitados no existe.';
    return null;
  }

  private name(id: number): string {
    return this.guest(id)?.name ?? `#${id}`;
  }

  private commit(next: Snapshot): void {
    this.state.set(next);
    this.revision.update((r) => r + 1);
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* Sin persistencia disponible: los cambios viven solo en esta pestaña. */
    }
  }
}
