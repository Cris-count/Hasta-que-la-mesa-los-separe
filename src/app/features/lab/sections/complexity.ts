import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NIVEL_2, NIVEL_3, NIVEL_4, NIVEL_5 } from '../model/scenarios.data';
import { buildTrace } from '../model/trace-builder';
import { EduScenario } from '../model/edu-types';

/** Nodos del árbol completo sin poda: 1 + m + m² + … + mⁿ. */
function fullTreeNodes(m: number, n: number): number {
  let total = 0;
  for (let k = 0; k <= n; k++) total += m ** k;
  return total;
}

function row(level: number, sc: EduScenario) {
  const trace = buildTrace(sc);
  const last = trace.steps[trace.steps.length - 1];
  const m = sc.tables.length;
  const n = sc.guests.length;
  return {
    level,
    m,
    n,
    leaves: m ** n,
    full: fullTreeNodes(m, n),
    explored: trace.tree.length,
    podas: last.counters.podas,
    retrocesos: last.counters.retrocesos,
  };
}

/** 8^40 = 2^120, escrito en notación científica con 4 cifras significativas. */
export const OCHO_A_LA_40 = { mantissa: '1,329', exponent: 36 } as const;

@Component({
  selector: 'hq-complexity',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="formula">
      <p class="grande">m<sup>n</sup></p>
      <p>Con <strong>n</strong> invitados y <strong>m</strong> mesas, cada invitado tiene m opciones: hay m<sup>n</sup> asignaciones completas posibles (las hojas del árbol sin poda).</p>
    </div>
    <div class="caso">
      <p class="grande">8<sup>40</sup> ≈ {{ big.mantissa }} × 10<sup>{{ big.exponent }}</sup></p>
      <p>Es el caso completo de la boda: 40 invitados y 8 mesas. 8<sup>40</sup> = 2<sup>120</sup>.</p>
    </div>
    <ul class="aclaraciones">
      <li>Es el número de asignaciones <em>posibles</em>, no de distribuciones válidas: la mayoría rompe alguna regla.</li>
      <li>Es el peor caso de un recorrido sin poda. La poda evita explorar ramas enteras, pero no cambia el crecimiento exponencial en el peor caso.</li>
      <li>El árbol completo tiene todavía más nodos que hojas: 1 + m + m² + … + m<sup>n</sup>.</li>
      <li>Revisar una distribución no cuesta lo mismo que encontrarla: <code>esValida</code> es rápida; lo costoso es la cantidad de combinaciones.</li>
      <li>Nada de esto promete que la búsqueda sea siempre rápida. Que una instancia termine pronto depende de sus restricciones y del orden de los invitados.</li>
      <li>El motor definitivo (Java, fase posterior) se detendrá en la primera solución o buscará la de menor costo; aquí solo se muestra la idea.</li>
    </ul>
    <div class="tabla-marco">
      <table>
        <caption>Datos reales de los ejemplos de este laboratorio</caption>
        <thead>
          <tr><th scope="col">Nivel</th><th scope="col">n</th><th scope="col">m</th><th scope="col">m<sup>n</sup> (hojas)</th><th scope="col">Nodos sin poda</th><th scope="col">Nodos explorados en este ejemplo</th><th scope="col">Podas</th><th scope="col">Retrocesos</th></tr>
        </thead>
        <tbody>
          @for (r of rows; track r.level) {
            <tr>
              <th scope="row">{{ r.level }}</th><td>{{ r.n }}</td><td>{{ r.m }}</td><td>{{ r.leaves }}</td><td>{{ r.full }}</td><td>{{ r.explored }}</td><td>{{ r.podas }}</td><td>{{ r.retrocesos }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <p class="nota">«Nodos explorados» cuenta la raíz y cada mesa probada (elegida o podada) en la traza de ese nivel. El nivel 2 recorre el árbol completo porque no tiene reglas y enumera todas las soluciones.</p>
  `,
  styles: `
    :host { display: grid; gap: var(--sp-4); }
    p { margin: 0; }
    code { font-family: var(--font-code); }
    .formula, .caso { display: grid; grid-template-columns: auto 1fr; gap: var(--sp-4); align-items: center; max-width: 60rem; }
    .grande { font-family: var(--font-display); font-size: var(--fs-3xl); line-height: 1; white-space: nowrap; color: var(--c-borgona); }
    .aclaraciones { margin: 0; padding-left: 1.2em; display: grid; gap: var(--sp-1); max-width: 70ch; }
    .tabla-marco { overflow-x: auto; }
    table { border-collapse: collapse; font-size: var(--fs-sm); min-width: 36rem; }
    caption { text-align: left; font-weight: 600; padding-bottom: var(--sp-2); }
    th, td { padding: 6px var(--sp-3); border-bottom: 1px solid var(--c-linea-suave); text-align: right; }
    thead th { background: var(--c-marfil-hondo); font-size: var(--fs-xs); }
    th[scope='row'] { text-align: center; }
    td { font-family: var(--font-code); }
    .nota { font-size: var(--fs-xs); color: var(--c-texto-suave); }
    @media (max-width: 599.98px) { .formula, .caso { grid-template-columns: 1fr; } }
  `,
})
export class Complexity {
  protected readonly big = OCHO_A_LA_40;
  protected readonly rows = [row(2, NIVEL_2), row(3, NIVEL_3), row(4, NIVEL_4), row(5, NIVEL_5)];
}
