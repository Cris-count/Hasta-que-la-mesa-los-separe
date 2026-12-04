import { GuestAppearance } from '../../core/models';

/**
 * Invitados sorpresa de ejemplo (escenarios demostrativos).
 * Aún no forman parte del caso inicial: se usarán para probar la
 * reorganización cuando el motor Java esté conectado.
 */
export interface SurpriseGuestScenario {
  readonly key: string;
  readonly name: string;
  readonly situation: string;
  readonly conflictsWith: readonly number[];
  readonly mustSitWith: readonly number[];
  readonly avoidZones: readonly ('cerca-novios')[];
  readonly appearance: GuestAppearance;
}

export const SURPRISE_GUESTS: readonly SurpriseGuestScenario[] = [
  {
    key: 'cristina',
    name: 'Cristina',
    situation: 'Antigua amante de Roberto',
    conflictsWith: [0, 1, 2],
    mustSitWith: [35],
    avoidZones: ['cerca-novios'],
    appearance: { age: 'adulto', skin: 2, hair: 'ondas', hairColor: 'borgona', outfit: 'vestido', outfitColor: 'borgona', accessories: ['pendientes', 'perlas'],
      features: { head: 'cuadrada', nose: 'respingada', eyes: 'almendrados', eyeSet: 'juntos', brows: 'gruesas', mouth: 'media', mark: 'ninguna' } },
  },
  {
    key: 'estefania',
    name: 'Estefanía',
    situation: 'Está obsesionada con el novio',
    conflictsWith: [30, 34],
    mustSitWith: [],
    avoidZones: ['cerca-novios'],
    appearance: { age: 'joven', skin: 1, hair: 'largo', hairColor: 'chocolate', outfit: 'vestido', outfitColor: 'rosa', accessories: ['flor'],
      features: { head: 'corazon', nose: 'recta', eyes: 'almendrados', eyeSet: 'juntos', brows: 'gruesas', mouth: 'ancha', mark: 'ninguna' } },
  },
  {
    key: 'vanessa',
    name: 'Vanessa',
    situation: 'Exnovia de Felipe y actual pareja de Santiago',
    conflictsWith: [19],
    mustSitWith: [25],
    avoidZones: [],
    appearance: { age: 'joven', skin: 3, hair: 'bob', hairColor: 'dorado', outfit: 'vestido', outfitColor: 'dorado', accessories: ['pendientes'],
      features: { head: 'corazon', nose: 'recta', eyes: 'almendrados', eyeSet: 'separados', brows: 'normales', mouth: 'media', mark: 'ninguna' } },
  },
];
