import { FacialFeatures } from '../core/models';
import { GUESTS } from './guests/guests.data';
import { SURPRISE_GUESTS } from './demonstration-scenarios/surprise-guests.data';

const KEYS: (keyof FacialFeatures)[] = ['head', 'nose', 'eyes', 'eyeSet', 'brows', 'mouth', 'mark'];

describe('Diversidad de personajes', () => {
  const all = [...GUESTS.map((g) => ({ name: g.name, a: g.appearance })), ...SURPRISE_GUESTS.map((s) => ({ name: s.key, a: s.appearance }))];

  it('los 43 personajes tienen rasgos faciales propios', () => {
    expect(all.length).toBe(43);
    for (const p of all) expect(p.a.features).toBeDefined();
  });

  it('no hay dos personajes con la misma cara cambiando solo colores', () => {
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const fa = all[i].a.features!;
        const fb = all[j].a.features!;
        const diff = KEYS.filter((k) => fa[k] !== fb[k]).length;
        // Al menos dos rasgos de forma distintos entre cualquier par.
        expect(diff, `${all[i].name} / ${all[j].name}`).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
