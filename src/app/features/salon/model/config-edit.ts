import { GuestAppearance } from '../../../core/models';
import { ringOrder } from './hall-layout';
import { ExtraGuest, SceneConfig, SceneTableDef } from './scene-config';

/**
 * Edición de configuraciones de PRUEBA del salón. Toda edición produce una
 * configuración marcada `isTest`: nunca modifica en silencio las mesas,
 * capacidades, zonas ni la vecindad reales de la boda.
 *
 * Regla de vecindad para mesas añadidas o quitadas (documentada en
 * ISOMETRIC_SCENE_SPEC.md):
 *  - Una mesa nueva se intercala en el anillo en el punto más alejado de los
 *    novios (entre las dos mesas que ocupan la mitad del recorrido).
 *  - Al quitar una mesa, sus dos vecinas pasan a ser vecinas entre sí.
 */

export const MIN_CAPACITY = 2;
export const MAX_CAPACITY = 10;
export const MAX_TABLES = 12;

function asTest(config: SceneConfig, tables: readonly SceneTableDef[], extra: Partial<SceneConfig> = {}): SceneConfig {
  return {
    ...config,
    ...extra,
    id: 'personalizada',
    label: 'Configuración de prueba personalizada',
    isTest: true,
    tables,
  };
}

export function addTable(config: SceneConfig, capacity: number): SceneConfig {
  if (config.tables.length >= MAX_TABLES) return config;
  const cap = Math.min(MAX_CAPACITY, Math.max(MIN_CAPACITY, Math.round(capacity)));
  const index = Math.max(...config.tables.map((t) => t.index)) + 1;
  const number = Math.max(...config.tables.map((t) => t.number)) + 1;
  const { order, fromModel } = ringOrder(config.tables);
  if (!fromModel || order.length < 3) {
    return asTest(config, [...config.tables, { index, number, capacity: cap, zone: 'fondo', neighbors: [] }]);
  }
  const k = Math.floor(order.length / 2);
  const a = order[k];
  const b = order[(k + 1) % order.length];
  const tables = config.tables.map((t) =>
    t.index === a ? { ...t, neighbors: t.neighbors.map((n) => (n === b ? index : n)) }
    : t.index === b ? { ...t, neighbors: t.neighbors.map((n) => (n === a ? index : n)) }
    : t,
  );
  return asTest(config, [...tables, { index, number, capacity: cap, zone: 'fondo', neighbors: [a, b] }]);
}

export function removeTable(config: SceneConfig, index: number): SceneConfig {
  if (config.tables.length <= 1) return config;
  const gone = config.tables.find((t) => t.index === index);
  if (!gone) return config;
  const [a, b] = gone.neighbors;
  const tables = config.tables
    .filter((t) => t.index !== index)
    .map((t) => {
      if (!t.neighbors.includes(index)) return t;
      const other = t.index === a ? b : t.index === b ? a : undefined;
      const rest = t.neighbors.filter((n) => n !== index);
      return { ...t, neighbors: other !== undefined && other !== t.index && !rest.includes(other) ? [...rest, other] : rest };
    });
  return asTest(config, tables);
}

export function setCapacity(config: SceneConfig, index: number, capacity: number): SceneConfig {
  const cap = Math.min(MAX_CAPACITY, Math.max(MIN_CAPACITY, Math.round(capacity)));
  const t = config.tables.find((x) => x.index === index);
  if (!t || t.capacity === cap) return config;
  return asTest(config, config.tables.map((x) => (x.index === index ? { ...x, capacity: cap } : x)));
}

const TEST_NAMES = ['Inés', 'Julián', 'Renata', 'Óscar', 'Lorena', 'Tomás', 'Elena', 'Gabriel'];
const HAIRS: GuestAppearance['hair'][] = ['coleta', 'corto', 'ondas', 'lado', 'bob', 'calvo', 'largo', 'rizado'];
const OUTFITS: GuestAppearance['outfitColor'][] = ['dorado', 'gris', 'rosa', 'chocolate', 'borgona', 'marfil'];

/** Apariencia determinista para invitados de prueba (no pertenecen al elenco). */
export function testAppearance(n: number): GuestAppearance {
  const woman = n % 2 === 0;
  return {
    age: n % 5 === 3 ? 'mayor' : 'joven',
    skin: ((n % 4) + 1) as 1 | 2 | 3 | 4,
    hair: HAIRS[n % HAIRS.length],
    hairColor: (['borgona', 'chocolate', 'dorado', 'canas'] as const)[n % 4],
    outfit: woman ? 'vestido' : 'traje',
    outfitColor: OUTFITS[n % OUTFITS.length],
    accessories: woman ? ['pendientes'] : ['corbata'],
    features: {
      head: (['ovalada', 'redonda', 'alargada', 'cuadrada'] as const)[n % 4],
      nose: (['aguilena', 'boton', 'recta', 'grande', 'respingada'] as const)[n % 5],
      eyes: (['pequenos', 'redondos', 'almendrados'] as const)[n % 3],
      eyeSet: (['separados', 'normales', 'juntos'] as const)[n % 3],
      brows: (['finas', 'gruesas', 'normales'] as const)[n % 3],
      mouth: (['estrecha', 'ancha', 'media'] as const)[n % 3],
      mark: (['lunar', 'pecas', 'ninguna', 'ojeras'] as const)[n % 4],
    },
  };
}

export function addTestGuest(config: SceneConfig): SceneConfig {
  const used = [...config.guestIds, ...config.extraGuests.map((g) => g.id)];
  const id = Math.max(39, ...used) + 1;
  const n = id - 40;
  const guest: ExtraGuest = {
    id,
    name: TEST_NAMES[n % TEST_NAMES.length] + (n >= TEST_NAMES.length ? ` ${Math.floor(n / TEST_NAMES.length) + 1}` : ''),
    relation: `Invitado ${id + 1} (prueba)`,
    appearance: testAppearance(n),
  };
  return asTest(config, config.tables, { extraGuests: [...config.extraGuests, guest] });
}

export function removeGuest(config: SceneConfig, id: number): SceneConfig {
  if (!config.guestIds.includes(id) && !config.extraGuests.some((g) => g.id === id)) return config;
  return asTest(config, config.tables, {
    guestIds: config.guestIds.filter((g) => g !== id),
    extraGuests: config.extraGuests.filter((g) => g.id !== id),
  });
}

/** Ids de todas las personas de la configuración (las 40 del caso + pruebas). */
export function configGuestIds(config: SceneConfig): number[] {
  return [...config.guestIds, ...config.extraGuests.map((g) => g.id)];
}
