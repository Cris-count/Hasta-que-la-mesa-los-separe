/**
 * Modelo de dominio de un invitado.
 * Los identificadores numéricos (0–39) son estables y coinciden con el
 * índice que usará el motor de backtracking en Java (`sol[id] = mesa`).
 */

/** Lado de la boda. `externo`: invitados ajenos a ambas familias (p. ej., sorpresas). */
export type FamilyId = 'novia' | 'novio' | 'externo';

export type Expression =
  | 'tranquilo'
  | 'feliz'
  | 'enojo'
  | 'celos'
  | 'sorpresa'
  | 'preocupacion';

export type AgeGroup = 'nino' | 'joven' | 'adulto' | 'mayor';
export type SkinTone = 1 | 2 | 3 | 4;
export type HairStyle =
  | 'corto'
  | 'lado'
  | 'calvo'
  | 'rizado'
  | 'largo'
  | 'bob'
  | 'mono'
  | 'coleta'
  | 'ondas';
/** El cabello reutiliza la paleta aprobada (ver DESIGN_SYSTEM.md). */
export type HairColor = 'chocolate' | 'borgona' | 'dorado' | 'canas';
export type Outfit = 'traje' | 'smoking' | 'vestido' | 'novia';
/** El vestuario reutiliza la paleta aprobada; los colores semánticos quedan reservados. */
export type OutfitColor = 'borgona' | 'chocolate' | 'rosa' | 'dorado' | 'marfil' | 'gris';
export type Accessory =
  | 'gafas'
  | 'bigote'
  | 'barba'
  | 'perlas'
  | 'pendientes'
  | 'flor'
  | 'pajarita'
  | 'corbata'
  | 'velo';

export interface GuestAppearance {
  age: AgeGroup;
  skin: SkinTone;
  hair: HairStyle;
  hairColor: HairColor;
  outfit: Outfit;
  outfitColor: OutfitColor;
  accessories?: readonly Accessory[];
  /** Forma de la cara: modifica ligeramente la silueta. */
  face?: 'redonda' | 'ovalada' | 'alargada';
  /** Rasgos que distinguen a cada personaje (además de colores y ropa). */
  features?: FacialFeatures;
}

export type HeadShape = 'ovalada' | 'redonda' | 'alargada' | 'cuadrada' | 'corazon' | 'pera';
export type NoseShape = 'recta' | 'boton' | 'aguilena' | 'grande' | 'respingada';
export type EyeShape = 'redondos' | 'almendrados' | 'pequenos';
export type EyeSet = 'juntos' | 'normales' | 'separados';
export type BrowWeight = 'finas' | 'normales' | 'gruesas';
export type MouthWidth = 'estrecha' | 'media' | 'ancha';
export type FaceMark = 'ninguna' | 'pecas' | 'lunar' | 'ojeras';

export interface FacialFeatures {
  head: HeadShape;
  nose: NoseShape;
  eyes: EyeShape;
  eyeSet: EyeSet;
  brows: BrowWeight;
  mouth: MouthWidth;
  mark: FaceMark;
}

export interface Guest {
  readonly id: number;
  readonly name: string;
  /** Parentesco respecto al novio o la novia. */
  readonly relation: string;
  readonly family: FamilyId;
  /** Personalidad o situación (texto breve del enunciado). */
  readonly situation: string;
  readonly isMinor: boolean;
  /** Expresión por defecto en retratos. */
  readonly mood: Expression;
  readonly appearance: GuestAppearance;
  /** Apodo opcional (invitados agregados en el simulador). */
  readonly nickname?: string;
  /** `agregado`: creado con el formulario «Tenemos un pequeño problema...». */
  readonly origin?: 'inicial' | 'agregado';
}

export interface CoupleMember {
  readonly key: 'valentina' | 'sebastian';
  readonly name: string;
  readonly role: string;
  readonly description: string;
  readonly mood: Expression;
  readonly appearance: GuestAppearance;
}
