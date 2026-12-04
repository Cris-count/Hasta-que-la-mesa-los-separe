import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HallLayout } from '../../model/hall-layout';
import { WorldPoint, circleRadii, project } from '../../model/iso';
import { TableVisualState } from '../../model/scene-state';
import { SceneFrame, WALL_H, seeded } from '../scene-geometry';

export interface FloorRing {
  readonly index: number;
  readonly world: WorldPoint;
  readonly radius: number;
  readonly state: TableVisualState;
  readonly neighbor: 'seleccionada' | 'vecina' | 'no-vecina' | null;
}

export interface FloorLink {
  readonly a: WorldPoint;
  readonly b: WorldPoint;
  readonly active: boolean;
}

/**
 * Capas 1 y 2 del salón: suelo de mármol marfil con vetas y filete dorado,
 * pista de parqué, alfombra de entrada, tarima de los novios, paredes
 * parciales del fondo (nunca tapan a nadie: solo existen detrás), cortinas,
 * apliques de luz, columnas y puerta principal. También los indicadores que
 * van sobre el suelo: anillos de estado de mesa y enlaces de vecindad.
 */
@Component({
  selector: 'hq-hall-floor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hall-floor.html',
  styleUrl: './hall-floor.scss',
})
export class HallFloor {
  readonly layout = input.required<HallLayout>();
  readonly frame = input.required<SceneFrame>();
  readonly doorLit = input(false);
  readonly rings = input<readonly FloorRing[]>([]);
  readonly links = input<readonly FloorLink[]>([]);

  /** Polígono SVG a partir de puntos lógicos. */
  protected pts(points: readonly WorldPoint[]): string {
    const f = this.frame();
    return points
      .map((p) => {
        const s = project(p);
        return `${(s.x + f.ox).toFixed(1)},${(s.y + f.oy).toFixed(1)}`;
      })
      .join(' ');
  }

  protected at(p: WorldPoint): { x: number; y: number } {
    const s = project(p);
    return { x: s.x + this.frame().ox, y: s.y + this.frame().oy };
  }

  protected readonly geo = computed(() => {
    const L = this.layout();
    const S = L.size;
    const c = L.center.x;
    const q = (x: number, y: number, z = 0): WorldPoint => ({ x, y, z });
    const floor = this.pts([q(0, 0), q(S, 0), q(S, S), q(0, S)]);
    const inset = (d: number) => this.pts([q(d, d), q(S - d, d), q(S - d, S - d), q(d, S - d)]);

    // Baldosas de mármol de 2 m (líneas tenues).
    const tiles: string[] = [];
    for (let k = 2; k < S; k += 2) {
      tiles.push(this.pts([q(k, 0), q(k, S)]));
      tiles.push(this.pts([q(0, k), q(S, k)]));
    }
    // Vetas: curvas suaves deterministas.
    const rnd = seeded(7);
    const veins = Array.from({ length: 14 }, () => {
      const x0 = rnd() * S;
      const y0 = rnd() * S;
      const a = this.at(q(x0, y0));
      const b = this.at(q(Math.min(S, x0 + 1 + rnd() * 3), Math.min(S, y0 + rnd() * 2)));
      const m = this.at(q(x0 + rnd() * 2, y0 + 0.5 + rnd()));
      return `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${m.x.toFixed(1)},${m.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
    });

    // Pista de baile: parqué en damero.
    const h = L.danceHalf;
    const n = Math.max(4, Math.round((2 * h) / 0.7));
    const cell = (2 * h) / n;
    const parquet: { p: string; dark: boolean }[] = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = c - h + i * cell;
        const y = c - h + j * cell;
        parquet.push({ p: this.pts([q(x, y), q(x + cell, y), q(x + cell, y + cell), q(x, y + cell)]), dark: (i + j) % 2 === 0 });
      }
    const dance = this.pts([q(c - h, c - h), q(c + h, c - h), q(c + h, c + h), q(c - h, c + h)]);
    const danceEdge = this.pts([q(c - h - 0.12, c - h - 0.12), q(c + h + 0.12, c - h - 0.12), q(c + h + 0.12, c + h + 0.12), q(c - h - 0.12, c + h + 0.12)]);
    const rosette = { ...this.at(L.center), ...circleRadii(h * 0.42) };

    // Alfombra de entrada hasta la pista.
    const runner = this.pts([q(0, c - 0.6), q(c - h - 0.3, c - 0.6), q(c - h - 0.3, c + 0.6), q(0, c + 0.6)]);
    const runnerEdges = [this.pts([q(0, c - 0.48), q(c - h - 0.3, c - 0.48)]), this.pts([q(0, c + 0.48), q(c - h - 0.3, c + 0.48)])];

    // Tarima de los novios (en el rincón del fondo), 15 cm de alto.
    const d0 = 0.3;
    const d1 = 4.4;
    const dz = 0.15;
    const dais = {
      top: this.pts([q(d0, d0, dz), q(d1, d0, dz), q(d1, d1, dz), q(d0, d1, dz)]),
      right: this.pts([q(d1, d0, dz), q(d1, d1, dz), q(d1, d1, 0), q(d1, d0, 0)]),
      left: this.pts([q(d0, d1, dz), q(d1, d1, dz), q(d1, d1, 0), q(d0, d1, 0)]),
      edge: this.pts([q(d0 + 0.15, d0 + 0.15, dz), q(d1 - 0.15, d0 + 0.15, dz), q(d1 - 0.15, d1 - 0.15, dz), q(d0 + 0.15, d1 - 0.15, dz)]),
    };

    // Paredes del fondo: izquierda (x = 0) y derecha (y = 0).
    const H = WALL_H;
    const wallL = this.pts([q(0, 0), q(0, S), q(0, S, H), q(0, 0, H)]);
    const wallR = this.pts([q(0, 0), q(S, 0), q(S, 0, H), q(0, 0, H)]);
    const wainL = this.pts([q(0, 0), q(0, S), q(0, S, 0.95), q(0, 0, 0.95)]);
    const wainR = this.pts([q(0, 0), q(S, 0), q(S, 0, 0.95), q(0, 0, 0.95)]);
    const mold = [this.pts([q(0, S, 0.95), q(0, 0, 0.95), q(S, 0, 0.95)]), this.pts([q(0, S, H - 0.18), q(0, 0, H - 0.18), q(S, 0, H - 0.18)])];
    const crown = this.pts([q(0, S, H), q(0, 0, H), q(S, 0, H), q(S, 0, H + 0.12), q(0, 0, H + 0.12), q(0, S, H + 0.12)]);

    // Puerta principal en la pared izquierda, centrada en y = c.
    const door = this.pts([q(0, c - 1.0), q(0, c + 1.0), q(0, c + 1.0, 2.3), q(0, c + 0.7, 2.6), q(0, c - 0.7, 2.6), q(0, c - 1.0, 2.3)]);
    const doorFrame = this.pts([q(0, c - 1.15), q(0, c + 1.15), q(0, c + 1.15, 2.4), q(0, c + 0.75, 2.75), q(0, c - 0.75, 2.75), q(0, c - 1.15, 2.4)]);
    const doorLeaves = [this.pts([q(0, c - 0.95), q(0, c - 0.05), q(0, c - 0.05, 2.45), q(0, c - 0.95, 2.25)]), this.pts([q(0, c + 0.05), q(0, c + 0.95), q(0, c + 0.95, 2.25), q(0, c + 0.05, 2.45)])];
    const doorGlow = { ...this.at(q(1.4, c)), ...circleRadii(2.2) };

    // Cortinas borgoña con pliegues, a intervalos regulares (evitando la puerta).
    const curtains: { body: string; folds: string[]; tie: string }[] = [];
    const curtain = (wall: 'L' | 'R', t: number) => {
      const w = 0.9;
      const P = (u: number, z: number) => (wall === 'L' ? q(0, t + u, z) : q(t + u, 0, z));
      const folds = [0.22, 0.45, 0.68].map((f) => this.pts([P(w * f, H - 0.25), P(w * f + 0.05, 0.05)]));
      curtains.push({
        body: this.pts([P(0, H - 0.2), P(w, H - 0.2), P(w * 0.82, 1.3), P(w, 0.02), P(0, 0.02), P(w * 0.18, 1.3)]),
        folds,
        tie: this.pts([P(w * 0.15, 1.35), P(w * 0.85, 1.35), P(w * 0.85, 1.22), P(w * 0.15, 1.22)]),
      });
    };
    for (let t = 5.2; t < S - 1.2; t += 4.2) if (Math.abs(t + 0.45 - c) > 2.0) curtain('L', t);
    for (let t = 5.2; t < S - 1.2; t += 4.2) curtain('R', t);

    // Apliques de luz entre cortinas.
    const sconces: { x: number; y: number }[] = [];
    for (let t = 3.1; t < S - 0.8; t += 4.2) {
      if (Math.abs(t - c) > 1.6) sconces.push(this.at(q(0, t, 2.15)));
      sconces.push(this.at(q(t, 0, 2.15)));
    }

    // Columnas (pilastras) en las esquinas del fondo y extremos de las paredes.
    const pilaster = (x: number, y: number) =>
      this.pts([q(x - 0.25, y, 0), q(x + 0.25, y, 0), q(x + 0.25, y, H), q(x - 0.25, y, H)]);
    const pilasterL = (x: number, y: number) =>
      this.pts([q(x, y - 0.25, 0), q(x, y + 0.25, 0), q(x, y + 0.25, H), q(x, y - 0.25, H)]);
    const columns = [pilaster(0.25, 0.01), pilasterL(0.01, 0.25), pilaster(S - 0.3, 0.01), pilasterL(0.01, S - 0.3)];

    // Pozos de luz cálida: mesas, pista y novios.
    const pools = L.tables.map((t) => ({ ...this.at(t.world), ...circleRadii(t.radius + 1.6) }));
    const dancePool = { ...this.at(L.center), ...circleRadii(h + 1.2) };
    const couplePool = { ...this.at(L.headTable.world), ...circleRadii(3.0) };

    return {
      floor, border1: inset(0.25), border2: inset(0.42), tiles, veins, parquet, dance, danceEdge, rosette, runner, runnerEdges,
      dais, wallL, wallR, wainL, wainR, mold, crown, door, doorFrame, doorLeaves, doorGlow, curtains, sconces, columns,
      pools, dancePool, couplePool,
    };
  });

  protected readonly ringViews = computed(() =>
    this.rings().map((r) => ({ ...r, ...this.at(r.world), ...circleRadii(r.radius + 1.15) })),
  );

  protected readonly linkViews = computed(() =>
    this.links().map((l) => {
      const a = this.at(l.a);
      const b = this.at(l.b);
      return { x1: a.x, y1: a.y, x2: b.x, y2: b.y, active: l.active };
    }),
  );
}
