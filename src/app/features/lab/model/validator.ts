import { EduScenario, RuleCheck, RuleId } from './edu-types';

/**
 * Versión educativa de `esValida(pos, mesa, sol, ocupacion)`.
 *
 * Revisa las reglas activas del escenario en orden y se detiene en la primera
 * que falla, igual que el método Java que se explica en pantalla. Solo compara
 * contra invitados YA ubicados (posiciones menores que `pos`): una unión con
 * alguien todavía sin mesa queda «pendiente» y no descarta la opción.
 *
 * No busca soluciones: únicamente responde si una opción es válida.
 */
export function evaluate(
  sc: EduScenario,
  sol: readonly number[],
  ocupacion: readonly number[],
  pos: number,
  mesa: number,
): RuleCheck[] {
  const checks: RuleCheck[] = [];
  const me = sc.guests[pos];
  const label = (m: number) => `la mesa ${m + 1}`;
  const placed = sc.guests.filter((g) => g.pos < pos && sol[g.pos] !== -1);
  const pair = <T extends { a: string; b: string }>(list: readonly T[], other: string) =>
    list.find((x) => (x.a === me.key && x.b === other) || (x.b === me.key && x.a === other));

  const push = (check: RuleCheck) => {
    checks.push(check);
    return check.status === 'incumple';
  };

  for (const rule of sc.rules) {
    let stop = false;
    switch (rule as RuleId) {
      case 'capacidad': {
        const cap = sc.tables[mesa].capacity;
        stop = push(
          ocupacion[mesa] < cap
            ? { rule, status: 'cumple', detail: `${label(mesa)} tiene ${cap - ocupacion[mesa]} de ${cap} puestos libres` }
            : { rule, status: 'incumple', detail: `${label(mesa)} ya está llena (${ocupacion[mesa]} de ${cap})` },
        );
        break;
      }
      case 'incompatibilidad': {
        const enemy = placed.find((g) => sol[g.pos] === mesa && pair(sc.conflicts, g.key));
        stop = push(
          enemy
            ? { rule, status: 'incumple', against: enemy.key, detail: `${me.name} no puede compartir mesa con ${enemy.name}` }
            : { rule, status: 'cumple', detail: `Nadie incompatible con ${me.name} está en ${label(mesa)}` },
        );
        break;
      }
      case 'distancia': {
        const near = placed.find((g) => {
          const c = pair(sc.conflicts, g.key);
          return c?.severity === 'grave' && sc.tables[mesa].neighbors.includes(sol[g.pos]);
        });
        stop = push(
          near
            ? {
                rule,
                status: 'incumple',
                against: near.key,
                detail: `${label(mesa)} es vecina de la mesa ${sol[near.pos] + 1}, donde está ${near.name} (conflicto grave)`,
              }
            : { rule, status: 'cumple', detail: `Ningún conflicto grave en mesas vecinas` },
        );
        break;
      }
      case 'union': {
        const partners = sc.unions
          .filter((u) => u.a === me.key || u.b === me.key)
          .map((u) => sc.guests.find((g) => g.key === (u.a === me.key ? u.b : u.a))!);
        const apart = partners.find((p) => p.pos < pos && sol[p.pos] !== -1 && sol[p.pos] !== mesa);
        const waiting = partners.find((p) => p.pos > pos || sol[p.pos] === -1);
        if (apart) {
          stop = push({
            rule,
            status: 'incumple',
            against: apart.key,
            detail: `${me.name} debe sentarse con ${apart.name}, que está en la mesa ${sol[apart.pos] + 1}`,
          });
        } else if (waiting && !partners.some((p) => p.pos < pos)) {
          push({
            rule,
            status: 'pendiente',
            against: waiting.key,
            detail: `${waiting.name} aún no tiene mesa: la unión se revisará cuando se ubique`,
          });
        } else {
          push({
            rule,
            status: 'cumple',
            detail: partners.length ? `Comparte mesa con ${partners.map((p) => p.name).join(' y ')}` : 'Sin uniones obligatorias',
          });
        }
        break;
      }
      case 'zona': {
        const z = sc.zones.find((x) => x.guest === me.key);
        stop = push(
          z && sc.tables[mesa].nearCouple
            ? { rule, status: 'incumple', detail: `${me.name} no puede estar en una mesa cercana a los novios: ${z.reason}` }
            : { rule, status: 'cumple', detail: z ? `${label(mesa)} no está junto a los novios` : 'Sin restricciones de zona' },
        );
        break;
      }
    }
    if (stop) break;
  }
  return checks;
}

export function firstFailure(checks: readonly RuleCheck[]): RuleCheck | undefined {
  return checks.find((c) => c.status === 'incumple');
}

export function isValid(sc: EduScenario, sol: readonly number[], ocupacion: readonly number[], pos: number, mesa: number): boolean {
  return !firstFailure(evaluate(sc, sol, ocupacion, pos, mesa));
}

/** Comprueba una distribución completa (todas las reglas, todos los pares). */
export function isCompleteSolution(sc: EduScenario, sol: readonly number[]): boolean {
  if (sol.length !== sc.guests.length || sol.some((m) => m < 0 || m >= sc.tables.length)) return false;
  const occ = sc.tables.map(() => 0);
  for (let pos = 0; pos < sol.length; pos++) {
    if (!isValid(sc, sol, occ, pos, sol[pos])) return false;
    occ[sol[pos]]++;
  }
  return true;
}
