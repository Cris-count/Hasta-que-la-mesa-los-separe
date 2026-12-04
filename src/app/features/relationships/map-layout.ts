/**
 * Disposición del mapa de relaciones calculada a partir de los datos.
 *
 * No hay coordenadas escritas a mano: cada invitado se ubica según
 *  1. su zona (familia de la novia, invitados externos, familia del novio),
 *  2. su generación (deducida del parentesco y, si falta, de la relación),
 *  3. el orden de sus padres en la fila superior (baricentro),
 *  4. la cercanía de su pareja obligatoria,
 *  5. el zigzag: una fila de ZIGZAG_MIN personas o más alterna dos subfilas,
 *     lo que reduce el ancho del mapa y permite retratos más grandes.
 * Las dimensiones del mapa crecen con el número de invitados, de modo que
 * se pueden agregar o quitar personas (por ejemplo, invitados inesperados)
 * sin tocar este archivo. Es solo presentación: no influye en el algoritmo.
 */

export interface LayoutGuest {
  readonly id: number;
  readonly family: 'novia' | 'novio' | 'externo';
  readonly relation: string;
}

export interface LayoutLink {
  readonly a: number;
  readonly b: number;
  /** progenitor: `a` es madre o padre de `b`. */
  readonly kind: 'progenitor' | 'hermanos' | 'primos' | 'pareja';
}

export interface MapPoint {
  readonly x: number;
  readonly y: number;
}

export type ZoneId = 'novia' | 'externo' | 'novio';

export interface MapZone {
  readonly id: ZoneId;
  readonly label: string;
  readonly x0: number;
  readonly x1: number;
}

export interface MapRow {
  readonly generation: number;
  readonly label: string;
  readonly y: number;
}

export interface MapLayout {
  readonly positions: ReadonlyMap<number, MapPoint>;
  readonly zoneById: ReadonlyMap<number, ZoneId>;
  readonly width: number;
  readonly height: number;
  readonly zones: readonly MapZone[];
  readonly rows: readonly MapRow[];
}

/** Separación mínima horizontal entre centros de nodos de una misma fila. */
export const NODE_SPACING = 92;
const ZONE_GAP = 60;
const MARGIN_X = 110;
const TOP = 110;
const ROW_GAP = 185;
/** Una fila con este número de personas o más se dibuja en zigzag (dos subfilas alternadas). */
export const ZIGZAG_MIN = 5;
/** Paso horizontal entre vecinos consecutivos de una fila en zigzag (2 pasos ≥ NODE_SPACING). */
export const ZIG_STEP = 48;
/** Desplazamiento vertical de cada subfila respecto del centro de la fila. */
export const ZIG_DY = 46;

/** Ancho que necesita una fila de n personas. */
function rowWidth(n: number): number {
  if (n === 0) return 0;
  return n >= ZIGZAG_MIN ? (n - 1) * ZIG_STEP + NODE_SPACING : n * NODE_SPACING;
}

export const GENERATION_LABELS = ['Abuelos', 'Padres y tíos', 'Hermanos y primos', 'Menores'];

const ZONE_LABEL: Record<ZoneId, string> = {
  novia: 'Familia de la novia',
  externo: 'Allegados e invitados externos',
  novio: 'Familia del novio',
};

/** Generación sugerida por el nombre de la relación (respaldo si no hay parentescos). */
function generationFromRelation(relation: string): number | null {
  if (/^(Abuel[oa]|Tío abuelo|Tía abuela)$/.test(relation)) return 0;
  if (/^(Papá|Mamá|Madrastra|Padrastro|Tío|Tía)$/.test(relation)) return 1;
  if (/^(Herman[oa]|Prim[oa]|Pareja de .+)$/.test(relation)) return 2;
  if (/^(Sobrin[oa]|Hij[oa] de .+)$/.test(relation)) return 3;
  return null;
}

/** Deduce la generación de cada invitado propagando los parentescos. */
export function inferGenerations(guests: readonly LayoutGuest[], links: readonly LayoutLink[]): Map<number, number> {
  const ids = new Set(guests.map((g) => g.id));
  const valid = links.filter((l) => ids.has(l.a) && ids.has(l.b));
  const gen = new Map<number, number>();
  for (const g of guests) {
    const fromRelation = generationFromRelation(g.relation);
    if (fromRelation !== null) gen.set(g.id, fromRelation);
  }
  // Propagación: un hijo está una generación debajo; hermanos, primos y parejas, en la misma.
  for (let pass = 0; pass < guests.length; pass++) {
    let changed = false;
    for (const l of valid) {
      const ga = gen.get(l.a);
      const gb = gen.get(l.b);
      const delta = l.kind === 'progenitor' ? 1 : 0;
      if (ga !== undefined && gb === undefined) {
        gen.set(l.b, ga + delta);
        changed = true;
      } else if (gb !== undefined && ga === undefined) {
        gen.set(l.a, gb - delta);
        changed = true;
      }
    }
    if (!changed) break;
  }
  // Quien no tiene datos se ubica con los de su edad aproximada (fila de primos).
  for (const g of guests) if (!gen.has(g.id)) gen.set(g.id, 2);
  // Normaliza a 0..3.
  for (const [id, value] of gen) gen.set(id, Math.max(0, Math.min(3, value)));
  return gen;
}

/** Zona del invitado: los que no tienen parentesco ni relación familiar son externos. */
export function zoneOf(guest: LayoutGuest, hasKinship: boolean): ZoneId {
  if (guest.family === 'externo') return 'externo';
  if (!hasKinship && generationFromRelation(guest.relation) === null) return 'externo';
  return guest.family;
}

export function buildLayout(guests: readonly LayoutGuest[], links: readonly LayoutLink[]): MapLayout {
  const ids = new Set(guests.map((g) => g.id));
  const valid = links.filter((l) => ids.has(l.a) && ids.has(l.b));
  const kinned = new Set<number>();
  for (const l of valid) if (l.kind !== 'pareja') kinned.add(l.a).add(l.b);

  const generations = inferGenerations(guests, valid);
  const parentsOf = new Map<number, number[]>();
  for (const l of valid) {
    if (l.kind === 'progenitor') parentsOf.set(l.b, [...(parentsOf.get(l.b) ?? []), l.a]);
  }
  const partnerOf = new Map<number, number>();
  for (const l of valid) {
    if (l.kind === 'pareja') {
      partnerOf.set(l.a, l.b);
      partnerOf.set(l.b, l.a);
    }
  }

  // Agrupa por zona y generación; orden estable por identificador.
  const zoneIds: ZoneId[] = ['novia', 'externo', 'novio'];
  const groups = new Map<ZoneId, number[][]>();
  const zoneById = new Map<number, ZoneId>();
  for (const z of zoneIds) groups.set(z, [[], [], [], []]);
  for (const g of [...guests].sort((x, y) => x.id - y.id)) {
    const zone = zoneOf(g, kinned.has(g.id));
    zoneById.set(g.id, zone);
    groups.get(zone)![generations.get(g.id)!].push(g.id);
  }
  const usedZones = zoneIds.filter((z) => groups.get(z)!.some((row) => row.length));
  const usedGenerations = [0, 1, 2, 3].filter((gen) => usedZones.some((z) => groups.get(z)![gen].length));
  // Una generación es «alta» si alguna de sus filas va en zigzag: necesita más aire vertical.
  const tall = new Map(usedGenerations.map((gen) => [gen, usedZones.some((z) => groups.get(z)![gen].length >= ZIGZAG_MIN)]));
  const rowY = new Map<number, number>();
  usedGenerations.forEach((gen, i) => {
    if (i === 0) return rowY.set(gen, TOP + (tall.get(gen) ? ZIG_DY / 2 : 0));
    const prev = usedGenerations[i - 1];
    const extra = ((tall.get(prev) ? 1 : 0) + (tall.get(gen) ? 1 : 0)) * ZIG_DY;
    return rowY.set(gen, rowY.get(prev)! + Math.max(ROW_GAP, 125 + extra));
  });

  const positions = new Map<number, MapPoint>();
  const zones: MapZone[] = [];
  let cursor = MARGIN_X;

  for (const z of usedZones) {
    const rows = groups.get(z)!;
    const zoneWidth = Math.max(...rows.map((r) => rowWidth(r.length)), NODE_SPACING);
    const x0 = cursor;
    const x1 = cursor + zoneWidth;
    const order = new Map<number, number>();

    for (const gen of usedGenerations) {
      const row = rows[gen];
      if (!row.length) continue;
      // Baricentro de los padres ya ubicados; luego de cualquier pariente ubicado.
      const anchor = (id: number): number | null => {
        const parents = (parentsOf.get(id) ?? []).filter((p) => positions.has(p));
        const related = parents.length
          ? parents
          : valid.filter((l) => l.a === id || l.b === id).map((l) => (l.a === id ? l.b : l.a)).filter((o) => positions.has(o));
        return related.length ? related.reduce((s, p) => s + positions.get(p)!.x, 0) / related.length : null;
      };
      const sorted = [...row].sort((p, q) => {
        const ap = anchor(p) ?? Number.POSITIVE_INFINITY;
        const aq = anchor(q) ?? Number.POSITIVE_INFINITY;
        return ap - aq || p - q;
      });
      // Las parejas obligatorias quedan una al lado de la otra.
      const ordered: number[] = [];
      for (const id of sorted) {
        if (ordered.includes(id)) continue;
        ordered.push(id);
        const partner = partnerOf.get(id);
        if (partner !== undefined && row.includes(partner) && !ordered.includes(partner)) ordered.push(partner);
      }

      // Zigzag: los vecinos consecutivos alternan subfila (arriba/abajo), así
      // pueden estar a medio paso en horizontal sin taparse; dentro de una
      // misma subfila la separación sigue siendo ≥ NODE_SPACING.
      const zig = ordered.length >= ZIGZAG_MIN;
      const step = zig ? ZIG_STEP : NODE_SPACING;
      const anchors = ordered.map(anchor);
      const even = (i: number) =>
        zig
          ? x0 + NODE_SPACING / 2 + (i * (zoneWidth - NODE_SPACING)) / Math.max(1, ordered.length - 1)
          : x0 + (zoneWidth / ordered.length) * (i + 0.5);
      const xs: number[] = [];
      ordered.forEach((id, i) => {
        const ideal = anchors.some((a) => a !== null) ? (anchors[i] ?? even(i)) : even(i);
        const min = i === 0 ? x0 + NODE_SPACING / 2 : xs[i - 1] + step;
        xs.push(Math.max(ideal, min));
      });
      // Si la fila se sale de la zona, se desplaza hacia la izquierda conservando la separación.
      const overflow = xs[xs.length - 1] - (x1 - NODE_SPACING / 2);
      if (overflow > 0) {
        for (let i = xs.length - 1; i >= 0; i--) {
          const limit = i === xs.length - 1 ? x1 - NODE_SPACING / 2 : xs[i + 1] - step;
          xs[i] = Math.min(xs[i], limit);
        }
      }
      ordered.forEach((id, i) => {
        order.set(id, i);
        const dy = zig ? (i % 2 === 0 ? -ZIG_DY : ZIG_DY) : 0;
        positions.set(id, { x: Math.round(xs[i]), y: rowY.get(gen)! + dy });
      });
    }
    zones.push({ id: z, label: ZONE_LABEL[z], x0, x1 });
    cursor = x1 + ZONE_GAP;
  }

  const width = cursor - ZONE_GAP + MARGIN_X / 2;
  const lastGen = usedGenerations[usedGenerations.length - 1];
  const height = (lastGen === undefined ? TOP : rowY.get(lastGen)! + (tall.get(lastGen) ? ZIG_DY : 0)) + 110;
  const rows = usedGenerations.map((gen) => ({ generation: gen, label: GENERATION_LABELS[gen], y: rowY.get(gen)! }));
  return { positions, zoneById, width, height, zones, rows };
}

/** Curva suave entre dos puntos; `bend` separa aristas paralelas. */
export function curve(a: MapPoint, b: MapPoint, bend: number): string {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const cx = mx - dy * bend;
  const cy = my + dx * bend;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}
