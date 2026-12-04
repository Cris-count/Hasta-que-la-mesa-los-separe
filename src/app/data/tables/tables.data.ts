import { HeadTable, WeddingTable } from '../../core/models';

/**
 * Ocho mesas redondas de seis puestos dispuestas en anillo alrededor de la
 * pista de baile. Esta vecindad es la definitiva: el salón (`hall-layout.ts`)
 * dibuja el anillo siguiendo `neighbors`, y el motor Java recibe la misma.
 */
export const TABLES: readonly WeddingTable[] = [
  { index: 0, number: 1, capacity: 6, zone: 'cerca-novios', neighbors: [1, 2] },
  { index: 1, number: 2, capacity: 6, zone: 'cerca-novios', neighbors: [0, 4] },
  { index: 2, number: 3, capacity: 6, zone: 'centro', neighbors: [0, 3] },
  { index: 3, number: 4, capacity: 6, zone: 'fondo', neighbors: [2, 6] },
  { index: 4, number: 5, capacity: 6, zone: 'centro', neighbors: [1, 5] },
  { index: 5, number: 6, capacity: 6, zone: 'fondo', neighbors: [4, 7] },
  { index: 6, number: 7, capacity: 6, zone: 'fondo', neighbors: [3, 7] },
  { index: 7, number: 8, capacity: 6, zone: 'fondo', neighbors: [5, 6] },
];

export const HEAD_TABLE: HeadTable = {
  id: 'mesa-novios',
  label: 'Mesa de los novios',
  seats: 2,
};
