import { ZoneId } from './restriction.model';

export interface WeddingTable {
  /** Índice estable 0–7 usado por el motor (`sol[i] = index`). */
  readonly index: number;
  /** Número visible para el público (1–8). */
  readonly number: number;
  readonly capacity: number;
  readonly zone: ZoneId;
  /** Índices de mesas vecinas (para conflictos graves). Pendiente de validar. */
  readonly neighbors: readonly number[];
}

export interface HeadTable {
  readonly id: 'mesa-novios';
  readonly label: string;
  readonly seats: number;
}
