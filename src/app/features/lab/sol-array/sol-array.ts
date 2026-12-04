import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { EduScenario, TraceStep } from '../model/edu-types';
import { solLiteral } from '../lab-view';

/**
 * Arreglo `sol[]` y arreglo `ocupacion[]` del paso actual.
 * Índices internos desde 0; la mesa se muestra también como «Mesa n» (desde 1).
 */
@Component({
  selector: 'hq-sol-array',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bloque">
      <h3 class="titulo">Arreglo <code>sol[]</code></h3>
      <ol class="celdas" aria-label="Contenido de sol[]">
        @for (c of cells(); track c.pos) {
          <li class="celda" [class.celda--actual]="c.current" [class.celda--vacia]="c.mesa === -1" [class.celda--cambio]="c.changed">
            <span class="idx">sol[{{ c.pos }}]</span>
            <span class="valor t-numero">{{ c.mesa }}</span>
            <span class="mesa">{{ c.mesa === -1 ? 'sin mesa' : 'Mesa ' + (c.mesa + 1) }}</span>
            <span class="quien">{{ c.name }}</span>
            @if (c.current) { <span class="marca">← pos = {{ c.pos }}</span> }
          </li>
        }
      </ol>
      <p class="literal"><code>{{ literal() }}</code></p>
      <p class="aclaracion">
        Dentro del código las mesas van de 0 a {{ scenario().tables.length - 1 }} y -1 significa «todavía sin mesa».
        En pantalla se numeran de 1 a {{ scenario().tables.length }}: el valor 0 es la «Mesa 1».
        @if (step().pos >= scenario().guests.length) { Ahora pos = {{ step().pos }} = sol.length: caso base. }
      </p>
    </div>
    <div class="bloque">
      <h3 class="titulo">Arreglo <code>ocupacion[]</code></h3>
      <ol class="celdas" aria-label="Contenido de ocupacion[]">
        @for (o of occupancy(); track o.index) {
          <li class="celda celda--ocupacion" [class.celda--actual]="o.current" [class.celda--llena]="o.full">
            <span class="idx">ocupacion[{{ o.index }}]</span>
            <span class="valor t-numero">{{ o.count }}<small>/{{ o.capacity }}</small></span>
            <span class="mesa">Mesa {{ o.index + 1 }}{{ o.full ? ' · llena' : '' }}</span>
          </li>
        }
      </ol>
    </div>
  `,
  styleUrl: './sol-array.scss',
})
export class SolArray {
  readonly scenario = input.required<EduScenario>();
  readonly step = input.required<TraceStep>();
  /** Paso anterior, para marcar la casilla que acaba de cambiar. */
  readonly previous = input<TraceStep | null>(null);

  protected readonly cells = computed(() => {
    const s = this.step();
    const prev = this.previous();
    return this.scenario().guests.map((g) => ({
      pos: g.pos,
      name: g.name,
      mesa: s.sol[g.pos],
      current: g.pos === s.pos,
      changed: !!prev && prev.sol[g.pos] !== s.sol[g.pos],
    }));
  });

  protected readonly occupancy = computed(() => {
    const s = this.step();
    return this.scenario().tables.map((t) => ({
      index: t.index,
      count: s.ocupacion[t.index],
      capacity: t.capacity,
      full: s.ocupacion[t.index] >= t.capacity,
      current: s.mesa === t.index,
    }));
  });

  protected readonly literal = computed(() => solLiteral(this.step().sol));
}
