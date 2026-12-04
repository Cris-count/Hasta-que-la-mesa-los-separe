import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { WeddingDataService } from '../../../core/services/wedding-data.service';
import { Character } from '../../../shared/components/character/character';
import { Icon } from '../../../shared/components/icon/icon';

interface SceneTable {
  /** Centro de la mesa en la retícula 600×640 de la escena. */
  x: number;
  y: number;
  pair: [number, number];
}

/**
 * Escena protagonista de la portada: los novios bajo el arco floral y, al
 * fondo, cuatro mesas donde ya se sentaron parejas incompatibles.
 * Capas: fondo SVG → invitados → mesas SVG → chispas → novios → flores.
 * Los conflictos mostrados se leen de los datos centralizados.
 */
@Component({
  selector: 'hq-hero-scene',
  imports: [Character, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hero-scene.html',
  styleUrl: './hero-scene.scss',
})
export class HeroScene {
  private readonly data = inject(WeddingDataService);
  protected readonly couple = this.data.couple;
  protected readonly activeSpark = signal<number | null>(null);

  private readonly layout: SceneTable[] = [
    { x: 108, y: 304, pair: [0, 1] },
    { x: 492, y: 304, pair: [30, 34] },
    { x: 76, y: 486, pair: [7, 12] },
    { x: 524, y: 486, pair: [5, 8] },
  ];

  protected readonly tables = computed(() =>
    this.layout.map((t, i) => {
      const [a, b] = t.pair;
      const left = this.data.guest(a)!;
      const right = this.data.guest(b)!;
      const conflict = this.data.conflict(a, b)!;
      return {
        ...t,
        index: i,
        left,
        right,
        conflict,
        // Posiciones en porcentaje para la capa HTML.
        leftX: ((t.x - 44) / 600) * 100,
        rightX: ((t.x + 44) / 600) * 100,
        seatY: ((t.y + 10) / 640) * 100,
        sparkX: (t.x / 600) * 100,
        sparkY: ((t.y - 122) / 640) * 100,
        side: t.x < 300 ? 'izquierda' : 'derecha',
      };
    }),
  );

  /** Bombillas repartidas sobre la guirnalda (dos curvas cuadráticas). */
  protected readonly bulbs = [
    [[-10, 40], [150, 120], [300, 70]],
    [[300, 70], [450, 120], [610, 40]],
  ].flatMap(([p0, c, p1]) =>
    [0.14, 0.34, 0.54, 0.74, 0.94].map((t) => ({
      x: +((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t ** 2 * p1[0]).toFixed(1),
      y: +((1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t ** 2 * p1[1]).toFixed(1),
    })),
  );

  protected readonly bouquets = [
    { x: 300, y: 124, s: 1.15 },
    { x: 172, y: 200, s: 0.9 },
    { x: 428, y: 200, s: 0.9 },
    { x: 160, y: 596, s: 1.2 },
    { x: 440, y: 596, s: 1.2 },
    { x: 22, y: 628, s: 1.7 },
    { x: 578, y: 628, s: 1.7 },
  ];

  toggle(i: number): void {
    this.activeSpark.update((v) => (v === i ? null : i));
  }
}
