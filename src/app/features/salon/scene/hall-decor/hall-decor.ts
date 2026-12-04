import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { COUPLE } from '../../../../data/guests/guests.data';
import { Character } from '../../../../shared/components/character/character';
import { HallLayout } from '../../model/hall-layout';
import { LAYER_BIAS, WorldPoint, circleRadii, project, zIndexOf } from '../../model/iso';
import { boxFaces, diagonalBoxFaces } from '../../model/iso-shapes';
import { SceneFrame } from '../scene-geometry';

type PieceKind = 'mesa-novios' | 'novio' | 'arco' | 'candelabro' | 'pastel' | 'dj' | 'servicio' | 'flores';

interface Piece {
  readonly key: string;
  readonly kind: PieceKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly data?: number;
}

const DAIS = 0.15;

/**
 * Capas 3 y 4 fijas del salón: zona de los novios (tarima, arco floral con
 * monograma V & S, mesa principal, Valentina y Sebastián), pastel, cabina de
 * DJ, barra de servicio, jarrones de rosas y candelabros. Los novios son
 * fijos y NO forman parte de los 40 invitados que se distribuyen.
 */
@Component({
  selector: 'hq-hall-decor',
  imports: [Character],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hall-decor.html',
  styleUrl: './hall-decor.scss',
})
export class HallDecor {
  readonly layout = input.required<HallLayout>();
  readonly frame = input.required<SceneFrame>();

  protected readonly couple = COUPLE;

  private place(key: string, kind: PieceKind, w: WorldPoint, bias: number = LAYER_BIAS.mueble, data?: number): Piece {
    const s = project(w);
    return { key, kind, x: s.x, y: s.y, z: zIndexOf(w, bias), data };
  }

  protected readonly pieces = computed<Piece[]>(() => {
    const L = this.layout();
    const m = L.landmarks;
    const k = Math.SQRT1_2;
    const along = (p: WorldPoint, u: number): WorldPoint => ({ x: p.x + u * k, y: p.y - u * k });
    return [
      this.place('arco', 'arco', m.arch),
      this.place('cand-1', 'candelabro', along(m.arch, -1.9)),
      this.place('cand-2', 'candelabro', along(m.arch, 1.9)),
      ...L.headTable.seats.map((s, i) => this.place(`novio-${i}`, 'novio', s, LAYER_BIAS.personaje, i)),
      this.place('mesa-novios', 'mesa-novios', L.headTable.world),
      this.place('pastel', 'pastel', m.cake),
      this.place('dj', 'dj', m.dj),
      this.place('servicio', 'servicio', m.service),
      ...m.flowers.map((f, i) => this.place(`flores-${i}`, 'flores', f, LAYER_BIAS.mueble, i)),
    ];
  });

  /** Geometría local (relativa al punto de apoyo) de cada pieza. */
  protected readonly shapes = computed(() => {
    const L = this.layout();
    const m = L.landmarks;
    const head = diagonalBoxFaces(L.headTable.world, L.headTable.length / 2, 0.42, 0.75, DAIS);
    const dj = boxFaces(m.dj, 0.85, 0.42, 1.05);
    const spk = [boxFaces({ x: m.dj.x - 1.35, y: m.dj.y }, 0.25, 0.25, 1.5), boxFaces({ x: m.dj.x + 1.35, y: m.dj.y }, 0.25, 0.25, 1.5)];
    const spkOffset = [project({ x: -1.35, y: 0 }), project({ x: 1.35, y: 0 })];
    const bar = boxFaces(m.service, 0.42, 1.6, 1.05);
    const barGlasses = Array.from({ length: 6 }, (_, i) => project({ x: 0, y: -1.3 + i * 0.52, z: 1.05 }));
    const cakeTable = circleRadii(0.48);
    const urn = circleRadii(0.28);
    const zDais = DAIS * 52;
    return { head, dj, spk, spkOffset, bar, barGlasses, cakeTable, urn, zDais };
  });

  protected track = (p: Piece) => p.key;
  /** Puntos del arco floral (13 rosas repartidas en medio círculo). */
  protected cos = (i: number) => Math.cos((Math.PI * i) / 12);
  protected sin = (i: number) => Math.sin((Math.PI * i) / 12);
}
