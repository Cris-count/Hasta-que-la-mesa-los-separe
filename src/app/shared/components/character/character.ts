import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Accessory, Expression, FacialFeatures, GuestAppearance, HairColor, OutfitColor } from '../../../core/models';
import { ACCESSORY_PATHS, EYE_SET, FACES, HAIR, HEADS, NOSES, headPath } from './character-parts';

let uid = 0;

const HAIR_COLOR: Record<HairColor, string> = {
  chocolate: 'var(--c-chocolate)',
  borgona: 'var(--c-borgona)',
  dorado: 'var(--c-dorado)',
  canas: 'var(--c-disponible)',
};

const OUTFIT_COLOR: Record<OutfitColor, string> = {
  borgona: 'var(--c-borgona)',
  chocolate: 'var(--c-chocolate)',
  rosa: 'var(--c-rosa)',
  dorado: 'var(--c-dorado)',
  marfil: 'var(--c-marfil-hondo)',
  gris: 'var(--c-disponible)',
};

/**
 * Personaje caricaturesco provisional en SVG (placeholder coherente).
 * - pose="busto": retrato / avatar (120×120).
 * - pose="cuerpo": cuerpo completo (120×250).
 * Se sustituirá por ilustraciones definitivas sin cambiar su interfaz:
 * los consumidores solo pasan `appearance`, `expression` y `name`.
 */
@Component({
  selector: 'hq-character',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--piel]': 'skin()',
    '[style.--pelo]': 'hair()',
    '[style.--ropa]': 'outfit()',
    '[style.--acento]': 'accent()',
    '[class.cuerpo]': "pose() === 'cuerpo'",
    '[class.reflejado]': 'flip()',
  },
  templateUrl: './character.html',
  styleUrl: './character.scss',
})
export class Character {
  readonly appearance = input.required<GuestAppearance>();
  readonly expression = input<Expression>('tranquilo');
  readonly pose = input<'busto' | 'cuerpo'>('busto');
  readonly name = input('');
  readonly flip = input(false);

  protected readonly id = `hq-p${++uid}`;
  protected readonly paths = ACCESSORY_PATHS;

  protected readonly viewBox = computed(() => (this.pose() === 'cuerpo' ? '0 -4 120 254' : '0 -4 120 124'));
  protected readonly skin = computed(() => `var(--skin-${this.appearance().skin})`);
  protected readonly hair = computed(() => HAIR_COLOR[this.appearance().hairColor]);
  protected readonly outfit = computed(() =>
    this.appearance().outfit === 'novia' ? 'var(--c-blanco)' : OUTFIT_COLOR[this.appearance().outfitColor],
  );
  /** Corbata/pajarita: borgoña salvo que el traje ya sea borgoña. */
  protected readonly accent = computed(() =>
    this.appearance().outfitColor === 'borgona' ? 'var(--c-dorado)' : 'var(--c-borgona)',
  );

  protected readonly hairGeo = computed(() => HAIR[this.appearance().hair]);
  protected readonly face = computed(() => FACES[this.expression()]);
  protected readonly isSuit = computed(() => ['traje', 'smoking'].includes(this.appearance().outfit));
  protected readonly isBride = computed(() => this.appearance().outfit === 'novia');
  protected readonly isChild = computed(() => this.appearance().age === 'nino');
  protected readonly isElder = computed(() => this.appearance().age === 'mayor');

  /** Rasgos faciales; si faltan, se usan los neutros (compatibilidad). */
  protected readonly features = computed<FacialFeatures>(() => ({
    head: this.appearance().face ?? 'ovalada',
    nose: 'recta',
    eyes: 'redondos',
    eyeSet: 'normales',
    brows: 'normales',
    mouth: 'media',
    mark: 'ninguna',
    ...this.appearance().features,
  }));

  /** Silueta de la cabeza: `rx` es la mitad del ancho a la altura de las orejas. */
  protected readonly head = computed(() => {
    const shape = HEADS[this.features().head];
    return { rx: shape.top, path: headPath(shape) };
  });

  /** Centros de los ojos según la separación. */
  protected readonly eyeX = computed(() => {
    const d = EYE_SET[this.features().eyeSet];
    return [60 - d, 60 + d];
  });
  protected readonly eyeScale = computed(() => {
    switch (this.features().eyes) {
      case 'almendrados':
        return { x: 1.08, y: 0.72 };
      case 'pequenos':
        return { x: 0.78, y: 0.78 };
      default:
        return { x: 1, y: 1 };
    }
  });
  protected readonly nosePath = computed(() => NOSES[this.features().nose]);
  protected readonly mouthTransform = computed(() => {
    const k = { estrecha: 0.8, media: 1, ancha: 1.2 }[this.features().mouth];
    return k === 1 ? null : `translate(60 0) scale(${k} 1) translate(-60 0)`;
  });
  protected readonly browWidth = computed(() => ({ finas: 2, normales: 3, gruesas: 4.8 })[this.features().brows]);

  /** Pecas sobre mejillas y nariz. */
  protected readonly freckles = [[40, 61], [44, 63], [41, 66], [76, 61], [80, 63], [79, 66], [57, 60], [63, 60]];

  /** Collar de perlas a lo largo del escote. */
  protected readonly pearls = Array.from({ length: 9 }, (_, k) => {
    const x = 48 + k * 3;
    return { x, y: +(100.5 - (x - 60) ** 2 / 40).toFixed(2) };
  });

  protected readonly ariaLabel = computed(() => {
    const n = this.name();
    return n ? `${n}, expresión: ${EXPRESSION_LABEL[this.expression()]}` : null;
  });

  has(a: Accessory): boolean {
    return this.appearance().accessories?.includes(a) ?? false;
  }
}

export const EXPRESSION_LABEL: Record<Expression, string> = {
  tranquilo: 'tranquilidad',
  feliz: 'felicidad',
  enojo: 'enojo',
  celos: 'celos',
  sorpresa: 'sorpresa',
  preocupacion: 'preocupación',
};
