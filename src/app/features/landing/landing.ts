import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WeddingDataService } from '../../core/services/wedding-data.service';
import { Frame } from '../../shared/components/frame/frame';
import { Monogram } from '../../shared/components/monogram/monogram';
import { EscortCard } from '../../shared/components/escort-card/escort-card';
import { Icon } from '../../shared/components/icon/icon';
import { Ornament } from '../../shared/components/ornament/ornament';
import { HeroScene } from './hero-scene/hero-scene';
import { FamilyLineup } from './family-lineup/family-lineup';
import { ActsProgram } from './acts-program/acts-program';
import { AlgorithmTeaser } from './algorithm-teaser/algorithm-teaser';

/** Pantalla 1 — Portada. */
@Component({
  selector: 'hq-landing',
  imports: [RouterLink, Frame, Monogram, EscortCard, Icon, Ornament, HeroScene, FamilyLineup, ActsProgram, AlgorithmTeaser],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
})
export class Landing {
  protected readonly stats = inject(WeddingDataService).stats;
}
