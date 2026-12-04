import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NIVEL_5 } from '../model/scenarios.data';
import { REORGANIZACION, movedCount } from '../model/reorganization.data';

/** Nivel 5: distribución original frente a la nueva, y el mínimo comprobado. */
@Component({
  selector: 'hq-reorganization',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="tabla-marco">
      <table>
        <caption>Distribución antes y después de la llegada de Cristina</caption>
        <thead><tr><th scope="col">pos</th><th scope="col">Invitado</th><th scope="col">Antes</th><th scope="col">Después</th><th scope="col">Cambio</th></tr></thead>
        <tbody>
          @for (r of rows; track r.pos) {
            <tr [class.movido]="r.moved" [class.nuevo]="r.isNew">
              <td class="mono">{{ r.pos }}</td>
              <th scope="row">{{ r.name }}</th>
              <td>{{ r.before }}</td>
              <td>{{ r.after }}</td>
              <td>{{ r.isNew ? 'Llega (no cuenta como movimiento)' : r.moved ? 'Cambia de mesa' : 'Se queda' }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <p>
      La búsqueda en profundidad del nivel 5 encontró <code>{{ literal(found) }}</code>: mueve a
      <strong>{{ foundMoved }}</strong> invitados ya sentados.
    </p>
    <div class="prueba">
      <p class="titulo">¿Es el mínimo? Comprobado en este caso pequeño</p>
      <p>
        Se revisaron las {{ total }} asignaciones posibles (3<sup>7</sup>) con todas las reglas.
        Solo {{ candidates.length }} son válidas:
      </p>
      <ul>
        @for (c of candidates; track c.text) {
          <li><code>{{ c.text }}</code> — mueve a {{ c.count }}: {{ c.names }}</li>
        }
      </ul>
      <p>Por lo tanto, en este escenario 2 movimientos es el mínimo. Esa afirmación vale solo aquí: con 40 invitados no se pueden revisar todas las asignaciones de esta forma.</p>
    </div>
    <div class="concepto">
      <p class="titulo">Idea para buscar el menor número de movimientos: poda por costo</p>
      <p>
        Se lleva la cuenta de cuántos invitados anteriores ya cambiaron de mesa en la rama actual. Si ese costo parcial
        ya iguala o supera la mejor distribución encontrada, la rama no puede mejorarla y se poda aunque todavía sea válida.
        Esto es una explicación conceptual; el motor Java de una fase posterior será el que lo implemente.
      </p>
      <p class="nota">Que la primera solución hallada coincida aquí con la de menor costo es una coincidencia de este ejemplo, no una regla.</p>
    </div>
  `,
  styles: `
    :host { display: grid; gap: var(--sp-3); }
    p { margin: 0; max-width: 72ch; }
    code, .mono { font-family: var(--font-code); }
    .tabla-marco { overflow-x: auto; }
    table { border-collapse: collapse; font-size: var(--fs-sm); min-width: 30rem; }
    caption { text-align: left; font-weight: 600; padding-bottom: var(--sp-2); }
    th, td { padding: 6px var(--sp-3); border-bottom: 1px solid var(--c-linea-suave); text-align: left; }
    thead th { background: var(--c-marfil-hondo); font-size: var(--fs-xs); }
    tr.movido td:last-child { color: var(--c-reubicado); font-weight: 600; }
    tr.movido th { box-shadow: inset 3px 0 var(--c-reubicado); }
    tr.nuevo td:last-child { color: var(--c-borgona); font-weight: 600; }
    .prueba, .concepto { display: grid; gap: var(--sp-2); padding: var(--sp-3); border-radius: var(--r-control); background: var(--c-marfil-hondo); }
    .prueba ul { margin: 0; padding-left: 1.2em; }
    .titulo { font-weight: 600; }
    .nota { font-size: var(--fs-xs); color: var(--c-texto-suave); }
  `,
})
export class Reorganization {
  protected readonly found = REORGANIZACION.found;
  protected readonly total = REORGANIZACION.totalAsignaciones;
  protected readonly foundMoved = movedCount(REORGANIZACION.original, REORGANIZACION.found);
  protected readonly rows = NIVEL_5.guests.map((g) => {
    const before = REORGANIZACION.original[g.pos];
    const after = REORGANIZACION.found[g.pos];
    const isNew = before === undefined;
    return {
      pos: g.pos,
      name: g.name,
      before: isNew ? '—' : `Mesa ${before + 1}`,
      after: `Mesa ${after + 1}`,
      moved: !isNew && before !== after,
      isNew,
    };
  });
  protected readonly candidates = REORGANIZACION.candidates.map((c) => ({
    text: this.literal(c.sol),
    count: c.moved.length,
    names: c.moved.map((k) => NIVEL_5.guests.find((g) => g.key === k)!.name).join(', '),
  }));

  protected literal(sol: readonly number[]): string {
    return `{${sol.join(', ')}}`;
  }
}
