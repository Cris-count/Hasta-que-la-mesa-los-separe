import { GUESTS } from '../../data/guests/guests.data';
import { KINSHIP } from '../../data/relationships/kinship.data';
import { MANDATORY_UNIONS } from '../../data/relationships/relationships.data';
import { LayoutGuest, LayoutLink, MapLayout, NODE_SPACING, ZIG_DY, ZIGZAG_MIN, buildLayout, inferGenerations } from './map-layout';

const baseLinks: LayoutLink[] = [
  ...KINSHIP.map((k) => ({ a: k.a, b: k.b, kind: k.kind })),
  ...MANDATORY_UNIONS.filter((u) => u.kind === 'pareja').map((u) => ({ a: u.a, b: u.b, kind: 'pareja' as const })),
];

/** Ningún par de nodos queda más cerca que la separación mínima en una misma fila. */
function expectNoOverlap(layout: MapLayout): void {
  const pts = [...layout.positions.entries()];
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const [, p] = pts[i];
      const [, q] = pts[j];
      if (Math.abs(p.y - q.y) < 60) expect(Math.abs(p.x - q.x)).toBeGreaterThanOrEqual(NODE_SPACING - 0.5);
    }
  }
}

function expectInside(layout: MapLayout): void {
  for (const p of layout.positions.values()) {
    expect(p.x).toBeGreaterThan(0);
    expect(p.x).toBeLessThan(layout.width);
    expect(p.y).toBeGreaterThan(0);
    expect(p.y).toBeLessThan(layout.height);
  }
}

describe('Distribución dinámica del mapa de relaciones', () => {
  it('ubica a los 40 invitados sin coordenadas manuales ni solapamientos', () => {
    const layout = buildLayout(GUESTS, baseLinks);
    expect(layout.positions.size).toBe(40);
    expectNoOverlap(layout);
    expectInside(layout);
  });

  it('separa la familia de la novia, los externos y la familia del novio de izquierda a derecha', () => {
    const layout = buildLayout(GUESTS, baseLinks);
    const zone = (id: number) => layout.zones.find((z) => z.id === layout.zoneById.get(id))!;
    expect(zone(0).id).toBe('novia');
    expect(zone(15).id).toBe('novio');
    // Catalina no tiene parentesco con nadie: aparece como allegada externa.
    expect(zone(34).id).toBe('externo');
    expect(zone(0).x1).toBeLessThan(zone(34).x0);
    expect(zone(34).x1).toBeLessThan(zone(15).x0);
  });

  it('deduce las generaciones a partir de los parentescos', () => {
    const gen = inferGenerations(GUESTS, baseLinks);
    expect(gen.get(6)).toBe(0); // Teresa, abuela
    expect(gen.get(0)).toBe(1); // Roberto, papá
    expect(gen.get(4)).toBe(2); // Camila, hermana
    expect(gen.get(14)).toBe(3); // Sofía, menor
  });

  it('incorpora un invitado número 41 con relaciones nuevas sin tocar coordenadas', () => {
    const before = buildLayout(GUESTS, baseLinks);
    const nuevo: LayoutGuest = { id: 40, family: 'novia', relation: 'Sobrina' };
    const links: LayoutLink[] = [...baseLinks, { a: 5, b: 40, kind: 'progenitor' }];
    const after = buildLayout([...GUESTS, nuevo], links);

    expect(after.positions.size).toBe(41);
    const p = after.positions.get(40)!;
    expect(p).toBeDefined();
    // Queda en la fila de menores, debajo de su madre o padre.
    const menores = after.rows.find((r) => r.generation === 3)!;
    expect(Math.abs(p.y - menores.y)).toBeLessThanOrEqual(20);
    expectNoOverlap(after);
    expectInside(after);
    expect(after.width).toBeGreaterThanOrEqual(before.width);
  });

  it('crea una zona externa para una invitada inesperada sin parentesco', () => {
    const before = buildLayout(GUESTS, baseLinks);
    const cristina: LayoutGuest = { id: 41, family: 'externo', relation: 'Invitada sorpresa' };
    const after = buildLayout([...GUESTS, cristina], baseLinks);
    expect(after.zoneById.get(41)).toBe('externo');
    expect(after.zones.map((z) => z.id)).toEqual(['novia', 'externo', 'novio']);
    expect(after.width).toBeGreaterThanOrEqual(before.width);
    expectNoOverlap(after);
  });

  it('elimina personajes y relaciones que apuntan a ellos sin fallar', () => {
    const sinRoberto = GUESTS.filter((g) => g.id !== 0);
    const layout = buildLayout(sinRoberto, baseLinks);
    expect(layout.positions.has(0)).toBe(false);
    expect(layout.positions.size).toBe(39);
    expectNoOverlap(layout);
  });

  it('crece en ancho cuando una fila tiene más personas', () => {
    const extra: LayoutGuest[] = Array.from({ length: 6 }, (_, i) => ({ id: 100 + i, family: 'novio', relation: 'Primo' }));
    const before = buildLayout(GUESTS, baseLinks);
    const after = buildLayout([...GUESTS, ...extra], baseLinks);
    expect(after.width).toBeGreaterThan(before.width);
    expectNoOverlap(after);
  });

  it('dibuja en zigzag las filas de cinco o más personas, alternando subfilas', () => {
    const layout = buildLayout(GUESTS, baseLinks);
    const gen = inferGenerations(GUESTS, baseLinks);
    let zigzag = 0;
    for (const zone of layout.zones) {
      for (const row of layout.rows) {
        const ids = GUESTS.filter((g) => layout.zoneById.get(g.id) === zone.id && gen.get(g.id) === row.generation).map((g) => g.id);
        const pts = ids.map((id) => layout.positions.get(id)!).sort((p, q) => p.x - q.x);
        if (pts.length < ZIGZAG_MIN) {
          for (const p of pts) expect(p.y).toBe(row.y);
          continue;
        }
        zigzag++;
        pts.forEach((p, i) => {
          expect(Math.abs(p.y - row.y)).toBe(ZIG_DY);
          if (i > 0) expect(p.y).not.toBe(pts[i - 1].y); // vecinos en subfilas distintas
        });
      }
    }
    expect(zigzag).toBeGreaterThanOrEqual(4); // padres/tíos y hermanos/primos de cada familia
  });

  it('ningún par de nodos (retrato + nombre) se tapa, ni siquiera en diagonal', () => {
    const layout = buildLayout(GUESTS, baseLinks);
    const pts = [...layout.positions.values()];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = Math.abs(pts[i].x - pts[j].x);
        const dy = Math.abs(pts[i].y - pts[j].y);
        // Caja del nodo: 88 px de ancho, ~90 px de alto (retrato de 68 px + nombre).
        expect(dx >= 88 || dy >= 90).toBe(true);
      }
    }
  });

  it('el zigzag reduce el ancho del mapa (retratos más grandes al ajustar)', () => {
    const layout = buildLayout(GUESTS, baseLinks);
    // Antes del zigzag, la boda de 40 invitados medía 1981 px de ancho.
    expect(layout.width).toBeLessThan(1400);
    expectInside(layout);
  });

  it('mantiene las parejas obligatorias una junto a la otra', () => {
    const layout = buildLayout(GUESTS, baseLinks);
    const roberto = layout.positions.get(0)!;
    const marcela = layout.positions.get(2)!;
    expect(Math.abs(roberto.x - marcela.x)).toBeLessThanOrEqual(NODE_SPACING * 1.01);
  });
});
