import { TestBed } from '@angular/core/testing';
import { WeddingDataService } from '../../../core/services/wedding-data.service';
import { EMPTY_FILTERS, GalleryCard, GalleryFilters, filterCards, isFiltering, neighborsOf, normalize, sortCards } from './gallery-query';

function cards(): GalleryCard[] {
  const data = TestBed.inject(WeddingDataService);
  return data.guests().map((g) => {
    const conflicts = data.conflictsOf(g.id);
    return {
      guest: g,
      conflicts: conflicts.length,
      graves: conflicts.filter((c) => c.severity === 'grave').length,
      unions: data.unionsOf(g.id).length,
      level: data.conflictLevel(g.id),
      group: data.relationGroup(g.relation),
      haystack: normalize(`${g.name} ${g.relation} ${g.situation}`),
    };
  });
}

const f = (over: Partial<GalleryFilters>): GalleryFilters => ({ ...EMPTY_FILTERS, ...over });

describe('Galería: búsqueda, filtros y orden', () => {
  it('sin filtros muestra a los 40 invitados en orden de la lista', () => {
    const all = sortCards(filterCards(cards(), EMPTY_FILTERS), 'id');
    expect(all.length).toBe(40);
    expect(all.map((c) => c.guest.id)).toEqual([...Array(40).keys()]);
    expect(isFiltering(EMPTY_FILTERS)).toBe(false);
  });

  it('la búsqueda ignora tildes y mayúsculas', () => {
    const a = filterCards(cards(), f({ query: 'NICOLAS' })).map((c) => c.guest.name);
    const b = filterCards(cards(), f({ query: 'nicolás' })).map((c) => c.guest.name);
    expect(a).toContain('Nicolás');
    expect(a).toEqual(b);
  });

  it('los filtros combinados cumplen todas las condiciones a la vez y el contador coincide', () => {
    const filters = f({ family: 'novia', severity: 'grave', union: 'con' });
    const out = filterCards(cards(), filters);
    expect(out.length).toBeGreaterThan(0);
    for (const c of out) {
      expect(c.guest.family).toBe('novia');
      expect(c.graves).toBeGreaterThan(0);
      expect(c.unions).toBeGreaterThan(0);
    }
    const manual = cards().filter((c) => c.guest.family === 'novia' && c.graves > 0 && c.unions > 0);
    expect(out.length).toBe(manual.length);
    expect(isFiltering(filters)).toBe(true);
  });

  it('«sin conflictos» y «grave» son excluyentes', () => {
    const sin = new Set(filterCards(cards(), f({ severity: 'sin-conflictos' })).map((c) => c.guest.id));
    for (const c of filterCards(cards(), f({ severity: 'grave' }))) expect(sin.has(c.guest.id)).toBe(false);
  });

  it('Catalina (id 34) aparece como allegada, no como prima', () => {
    const cat = cards().find((c) => c.guest.id === 34)!;
    expect(cat.group).toBe('allegados');
    expect(filterCards(cards(), f({ query: 'prima' })).some((c) => c.guest.id === 34)).toBe(false);
  });

  it('ordena alfabéticamente, por número de conflictos y por gravedad', () => {
    const alpha = sortCards(cards(), 'alfabetico').map((c) => c.guest.name);
    expect(alpha).toEqual([...alpha].sort((a, b) => a.localeCompare(b, 'es')));
    const byConf = sortCards(cards(), 'conflictos');
    for (let i = 1; i < byConf.length; i++) expect(byConf[i - 1].conflicts).toBeGreaterThanOrEqual(byConf[i].conflicts);
    const byGrave = sortCards(cards(), 'gravedad');
    for (let i = 1; i < byGrave.length; i++) expect(byGrave[i - 1].graves).toBeGreaterThanOrEqual(byGrave[i].graves);
  });

  it('navega entre expedientes según la lista visible, con límites', () => {
    const list = sortCards(filterCards(cards(), f({ family: 'novio' })), 'alfabetico');
    const first = neighborsOf(list, list[0].guest.id);
    expect(first.prev).toBeNull();
    expect(first.next?.id).toBe(list[1].guest.id);
    const last = neighborsOf(list, list[list.length - 1].guest.id);
    expect(last.next).toBeNull();
    // Un invitado que no está en la lista filtrada no tiene vecinos.
    const outside = cards().find((c) => c.guest.family !== 'novio')!;
    expect(neighborsOf(list, outside.guest.id)).toEqual({ prev: null, next: null });
    expect(neighborsOf(list, null)).toEqual({ prev: null, next: null });
  });
});
