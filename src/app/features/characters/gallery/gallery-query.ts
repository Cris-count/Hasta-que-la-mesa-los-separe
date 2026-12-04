import { FamilyId, Guest } from '../../../core/models';
import { ConflictLevel } from '../../../core/services/wedding-data.service';

/**
 * Lógica pura de la galería (búsqueda, filtros y orden).
 * Separada del componente para poder probarla sin interfaz.
 */

export interface GalleryCard {
  readonly guest: Guest;
  readonly conflicts: number;
  readonly graves: number;
  readonly unions: number;
  readonly level: ConflictLevel;
  readonly group: string;
  readonly haystack: string;
}

export type UnionFilter = '' | 'con' | 'sin';
export type SeverityFilter = '' | 'sin-conflictos' | 'normal' | 'grave';
export type GallerySort = 'id' | 'alfabetico' | 'conflictos' | 'gravedad';

export interface GalleryFilters {
  readonly query: string;
  readonly family: FamilyId | '';
  readonly group: string;
  readonly level: ConflictLevel | '';
  readonly severity: SeverityFilter;
  readonly union: UnionFilter;
}

export const EMPTY_FILTERS: GalleryFilters = { query: '', family: '', group: '', level: '', severity: '', union: '' };

export const SORT_OPTIONS: readonly { id: GallerySort; label: string }[] = [
  { id: 'id', label: 'Lista de invitados' },
  { id: 'alfabetico', label: 'Nombre (A–Z)' },
  { id: 'conflictos', label: 'Más conflictos primero' },
  { id: 'gravedad', label: 'Conflictos graves primero' },
];

/** Minúsculas y sin tildes: «Óscar» y «oscar» coinciden. */
export function normalize(text: string): string {
  return text
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

export function filterCards(cards: readonly GalleryCard[], f: GalleryFilters): GalleryCard[] {
  const q = normalize(f.query.trim());
  return cards.filter(
    (c) =>
      (!q || c.haystack.includes(q)) &&
      (!f.family || c.guest.family === f.family) &&
      (!f.group || c.group === f.group) &&
      (!f.level || c.level === f.level) &&
      (!f.severity ||
        (f.severity === 'sin-conflictos' && c.conflicts === 0) ||
        (f.severity === 'grave' && c.graves > 0) ||
        (f.severity === 'normal' && c.conflicts > c.graves)) &&
      (!f.union || (f.union === 'con' ? c.unions > 0 : c.unions === 0)),
  );
}

const byName = (a: GalleryCard, b: GalleryCard) => a.guest.name.localeCompare(b.guest.name, 'es') || a.guest.id - b.guest.id;

export function sortCards(cards: readonly GalleryCard[], sort: GallerySort): GalleryCard[] {
  const list = [...cards];
  switch (sort) {
    case 'alfabetico':
      return list.sort(byName);
    case 'conflictos':
      return list.sort((a, b) => b.conflicts - a.conflicts || byName(a, b));
    case 'gravedad':
      return list.sort((a, b) => b.graves - a.graves || b.conflicts - a.conflicts || byName(a, b));
    default:
      return list.sort((a, b) => a.guest.id - b.guest.id);
  }
}

export function isFiltering(f: GalleryFilters): boolean {
  return Object.values(f).some((v) => v !== '');
}

/** Expedientes anterior y siguiente dentro de la lista visible (filtrada y ordenada). */
export function neighborsOf<T extends { guest: { id: number } }>(list: readonly T[], id: number | null): { prev: T['guest'] | null; next: T['guest'] | null } {
  const i = id === null ? -1 : list.findIndex((c) => c.guest.id === id);
  if (i < 0) return { prev: null, next: null };
  return { prev: list[i - 1]?.guest ?? null, next: list[i + 1]?.guest ?? null };
}
