import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TablePlacement } from '../../model/hall-layout';
import { Z_SCALE, circleRadii, project } from '../../model/iso';
import { TableVisualState } from '../../model/scene-state';

/** Altura del tablero (m). */
export const TABLE_H = 0.75;

/**
 * Mesa redonda reutilizable (capa 4: mobiliario). Se dibuja a partir de su
 * radio y de sus sillas (generadas por capacidad): mantel hasta el suelo,
 * cubiertos frente a cada puesto, centro de mesa con rosas y velas, y una
 * tarjeta con su número. No conoce coordenadas fijas: todo sale del modelo.
 * Accesibilidad: en la escena es un objeto de puntero; el teclado usa la
 * lista alternativa (ver SalonList), que ofrece las mismas acciones.
 */
@Component({
  selector: 'hq-scene-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-estado]': 'state()',
    '[attr.data-mesa]': 'table().number',
    '[style.width.px]': 'box().w',
    '[style.height.px]': 'box().h',
    '[style.margin-left.px]': '-box().ax',
    '[style.margin-top.px]': '-box().ay',
  },
  template: `
    @let b = box();
    <svg [attr.width]="b.w" [attr.height]="b.h" aria-hidden="true" focusable="false">
      <g [attr.transform]="'translate(' + b.ax + ' ' + b.ay + ')'" class="mesa" (click)="pick.emit(table().index)">
        <ellipse class="sombra" cx="0" cy="3" [attr.rx]="b.rx * 1.04" [attr.ry]="b.ry * 1.04" />
        <path class="falda" [attr.d]="b.skirt" />
        @for (f of b.pleats; track $index) { <line class="pliegue" [attr.x1]="f" [attr.y1]="-b.H + b.ry * 0.2" [attr.x2]="f * 1.02" [attr.y2]="b.pleatEnd(f)" /> }
        <ellipse class="tablero" cx="0" [attr.cy]="-b.H" [attr.rx]="b.rx" [attr.ry]="b.ry" />
        <ellipse class="camino" cx="0" [attr.cy]="-b.H" [attr.rx]="b.rx * 0.55" [attr.ry]="b.ry * 0.55" />
        @for (p of b.plates; track $index) {
          <ellipse class="plato" [attr.cx]="p.x" [attr.cy]="p.y" rx="7.5" ry="3.8" />
          <ellipse class="plato-centro" [attr.cx]="p.x" [attr.cy]="p.y" rx="4.2" ry="2.1" />
          <path class="copa" [attr.d]="'M' + (p.x + 8) + ',' + (p.y - 1) + ' v-5 m-2,-4 h4 l-1,4 h-2 z'" />
        }
        <!-- Centro de mesa: jarrón dorado, rosas y dos velas -->
        <g [attr.transform]="'translate(0 ' + -b.H + ')'">
          <rect class="vela" x="-15" y="-16" width="4" height="14" rx="1" />
          <ellipse class="llama" cx="-13" cy="-19" rx="1.8" ry="3" />
          <rect class="vela" x="11" y="-13" width="4" height="11" rx="1" />
          <ellipse class="llama" cx="13" cy="-16" rx="1.8" ry="3" />
          <path class="jarron" d="M-6,-1 L6,-1 L4,-14 L-4,-14 Z" />
          <circle class="rosa rosa--b" cx="-5" cy="-18" r="4.2" />
          <circle class="rosa" cx="2" cy="-21" r="4.6" />
          <circle class="rosa rosa--b" cx="6" cy="-16" r="3.8" />
          <circle class="rosa rosa--c" cx="-1" cy="-15" r="3.6" />
          <!-- Tarjeta con el número -->
          <g transform="translate(0 4)">
            <path class="tarjeta" d="M-9,0 L9,0 L7,-11 L-7,-11 Z" />
            <text class="numero" x="0" y="-2.6" text-anchor="middle">{{ table().number }}</text>
          </g>
        </g>
      </g>
    </svg>
  `,
  styleUrl: './scene-table.scss',
})
export class SceneTable {
  readonly table = input.required<TablePlacement>();
  readonly state = input<TableVisualState>('disponible');
  readonly pick = output<number>();

  protected readonly box = computed(() => {
    const t = this.table();
    const { rx, ry } = circleRadii(t.radius);
    const H = TABLE_H * Z_SCALE;
    const pad = 14;
    const top = H + ry + 36;
    const w = 2 * rx + 2 * pad;
    const h = top + ry + pad;
    const plates = t.chairs.map((c) => {
      const a = Math.atan2(c.world.y - t.world.y, c.world.x - t.world.x);
      const k = t.radius - 0.26;
      return project({ x: Math.cos(a) * k, y: Math.sin(a) * k, z: TABLE_H });
    });
    const skirt = `M${-rx},${-H} L${-rx},0 A${rx},${ry} 0 0 0 ${rx},0 L${rx},${-H} A${rx},${ry} 0 0 1 ${-rx},${-H} Z`;
    const pleats = Array.from({ length: 7 }, (_, i) => -rx * 0.86 + (i * (rx * 1.72)) / 6);
    return {
      rx, ry, H, w, h, ax: w / 2, ay: top, plates, skirt, pleats,
      pleatEnd: (x: number) => ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) - 2,
    };
  });
}
