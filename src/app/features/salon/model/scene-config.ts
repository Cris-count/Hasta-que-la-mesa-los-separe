import { GuestAppearance, ZoneId } from '../../../core/models';
import { TABLES } from '../../../data/tables/tables.data';

/** Mesa tal como la ve la escena: los mismos datos del modelo, sin coordenadas. */
export interface SceneTableDef {
  readonly index: number;
  readonly number: number;
  readonly capacity: number;
  readonly zone: ZoneId;
  readonly neighbors: readonly number[];
}

/** Invitado adicional que no está en los 40 iniciales (pruebas, sorpresas). */
export interface ExtraGuest {
  readonly id: number;
  readonly name: string;
  readonly relation: string;
  readonly appearance: GuestAppearance;
}

export interface SceneConfig {
  readonly id: string;
  readonly label: string;
  /** true = configuración de prueba: sus restricciones NO son las de la boda. */
  readonly isTest: boolean;
  readonly tables: readonly SceneTableDef[];
  /** Invitados del caso real que participan (por id estable). */
  readonly guestIds: readonly number[];
  readonly extraGuests: readonly ExtraGuest[];
}

/** Configuración real: mesas, capacidades, zonas y vecindad salen de `data/tables`. */
export const DEFAULT_CONFIG: SceneConfig = {
  id: 'boda',
  label: 'Salón de la boda: 8 mesas de 6 puestos y 40 invitados',
  isTest: false,
  tables: TABLES.map((t) => ({ index: t.index, number: t.number, capacity: t.capacity, zone: t.zone, neighbors: [...t.neighbors] })),
  guestIds: Array.from({ length: 40 }, (_, i) => i),
  extraGuests: [],
};

/**
 * Configuración de PRUEBA (no altera las restricciones reales):
 * 9 mesas, la novena con 8 puestos, y 41 invitados.
 * Para cerrar el anillo, la mesa 9 se intercala entre la 7 y la 8.
 */
export const TEST_CONFIG: SceneConfig = {
  id: 'prueba-9-mesas',
  label: 'Configuración de prueba: 9 mesas (la 9 con 8 puestos) y 41 invitados',
  isTest: true,
  tables: [
    ...DEFAULT_CONFIG.tables.map((t) =>
      t.index === 6 ? { ...t, neighbors: [3, 8] } : t.index === 7 ? { ...t, neighbors: [5, 8] } : t,
    ),
    { index: 8, number: 9, capacity: 8, zone: 'fondo', neighbors: [6, 7] },
  ],
  guestIds: Array.from({ length: 40 }, (_, i) => i),
  extraGuests: [
    {
      id: 40,
      name: 'Inés',
      relation: 'Invitada 41 (prueba)',
      appearance: {
        age: 'joven', skin: 4, hair: 'coleta', hairColor: 'borgona', outfit: 'vestido', outfitColor: 'dorado', accessories: ['gafas'],
        features: { head: 'ovalada', nose: 'aguilena', eyes: 'pequenos', eyeSet: 'separados', brows: 'finas', mouth: 'estrecha', mark: 'lunar' },
      },
    },
  ],
};

export const SCENE_CONFIGS: readonly SceneConfig[] = [DEFAULT_CONFIG, TEST_CONFIG];
