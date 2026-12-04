import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import {
  AgeGroup,
  ConflictSeverity,
  Expression,
  FamilyId,
  GuestAppearance,
  HairColor,
  HairStyle,
  Outfit,
  OutfitColor,
  SkinTone,
  UnionKind,
  ZoneId,
} from '../../../core/models';
import { FAMILY_LABEL, NewGuestInput, WeddingDataService } from '../../../core/services/wedding-data.service';
import { Character } from '../../../shared/components/character/character';

type ConflictRow = { with: number | null; severity: ConflictSeverity; reason: string };
type UnionRow = { with: number | null; kind: UnionKind; reason: string };
type RuleRow = { mode: 'evitar' | 'preferir'; zone: ZoneId; reason: string };

export const EXPRESSIONS: readonly { id: Expression; label: string }[] = [
  { id: 'tranquilo', label: 'Tranquila o tranquilo' },
  { id: 'feliz', label: 'Feliz' },
  { id: 'sorpresa', label: 'Sorprendida o sorprendido' },
  { id: 'preocupacion', label: 'Preocupada o preocupado' },
  { id: 'enojo', label: 'Enojada o enojado' },
  { id: 'celos', label: 'Celosa o celoso' },
];

/**
 * Formulario «Tenemos un pequeño problema...»: alta y edición de invitados.
 * Al crear, registra también sus conflictos, uniones y reglas de ubicación.
 * Al editar, cambia solo los datos personales (las restricciones se editan
 * en el panel de restricciones).
 */
@Component({
  selector: 'hq-guest-form',
  imports: [Character],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './guest-form.html',
  styleUrl: './guest-form.scss',
})
export class GuestForm {
  protected readonly data = inject(WeddingDataService);

  /** Datos precargados (p. ej., una sorpresa del enunciado). */
  readonly preset = input<NewGuestInput | null>(null);
  /** Id del invitado a editar; null para crear. */
  readonly editId = input<number | null>(null);
  readonly done = output<{ id: number | null; warnings: readonly string[] }>();
  readonly cancel = output<void>();

  protected readonly families = Object.entries(FAMILY_LABEL) as [FamilyId, string][];
  protected readonly expressions = EXPRESSIONS;
  protected readonly ages: readonly [AgeGroup, string][] = [['nino', 'Niña o niño'], ['joven', 'Joven'], ['adulto', 'Adulta o adulto'], ['mayor', 'Mayor']];
  protected readonly skins: readonly SkinTone[] = [1, 2, 3, 4];
  protected readonly hairs: readonly HairStyle[] = ['corto', 'lado', 'calvo', 'rizado', 'largo', 'bob', 'mono', 'coleta', 'ondas'];
  protected readonly hairColors: readonly HairColor[] = ['chocolate', 'borgona', 'dorado', 'canas'];
  protected readonly outfits: readonly Outfit[] = ['traje', 'smoking', 'vestido'];
  protected readonly outfitColors: readonly OutfitColor[] = ['borgona', 'chocolate', 'rosa', 'dorado', 'marfil', 'gris'];
  protected readonly zones: readonly [ZoneId, string][] = [['cerca-novios', 'Cerca de los novios'], ['centro', 'Centro'], ['fondo', 'Fondo']];

  protected readonly name = signal('');
  protected readonly nickname = signal('');
  protected readonly relation = signal('');
  protected readonly family = signal<FamilyId>('externo');
  protected readonly story = signal('');
  protected readonly isMinor = signal(false);
  protected readonly responsible = signal<number | null>(null);
  protected readonly mood = signal<Expression>('tranquilo');
  protected readonly appearance = signal<GuestAppearance>({ age: 'adulto', skin: 2, hair: 'corto', hairColor: 'chocolate', outfit: 'traje', outfitColor: 'borgona' });
  protected readonly conflicts = signal<ConflictRow[]>([]);
  protected readonly unions = signal<UnionRow[]>([]);
  protected readonly rules = signal<RuleRow[]>([]);
  protected readonly errors = signal<readonly string[]>([]);

  protected readonly others = computed(() =>
    [...this.data.guests()].filter((g) => g.id !== this.editId()).sort((a, b) => a.name.localeCompare(b.name, 'es')),
  );
  protected readonly adults = computed(() => this.others().filter((g) => !g.isMinor));
  protected readonly editing = computed(() => this.editId() !== null);

  ngOnInit(): void {
    const id = this.editId();
    if (id !== null) {
      const g = this.data.guest(id);
      if (!g) return;
      this.name.set(g.name);
      this.nickname.set(g.nickname ?? '');
      this.relation.set(g.relation);
      this.family.set(g.family);
      this.story.set(this.data.story(id));
      this.isMinor.set(g.isMinor);
      this.mood.set(g.mood);
      this.appearance.set({ ...g.appearance });
      return;
    }
    const p = this.preset();
    if (p) {
      this.name.set(p.name);
      this.nickname.set(p.nickname ?? '');
      this.relation.set(p.relation);
      this.family.set(p.family);
      this.story.set(p.story);
      this.isMinor.set(p.isMinor);
      this.responsible.set(p.responsibleAdult ?? null);
      this.mood.set(p.mood);
      this.appearance.set({ ...p.appearance });
      this.conflicts.set(p.conflicts.map((c) => ({ ...c })));
      this.unions.set(p.unions.map((u) => ({ ...u })));
      this.rules.set(p.rules.map((r) => ({ ...r })));
    }
  }

  protected setAppearance<K extends keyof GuestAppearance>(key: K, value: GuestAppearance[K]): void {
    this.appearance.update((a) => ({ ...a, [key]: value }));
  }

  protected value(e: Event): string {
    return (e.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
  }
  protected checked(e: Event): boolean {
    return (e.target as HTMLInputElement).checked;
  }
  protected num(e: Event): number | null {
    const v = this.value(e);
    return v === '' ? null : Number(v);
  }

  protected addConflict(): void {
    this.conflicts.update((l) => [...l, { with: null, severity: 'normal', reason: '' }]);
  }
  protected addUnion(): void {
    this.unions.update((l) => [...l, { with: null, kind: 'familia', reason: '' }]);
  }
  protected addRule(): void {
    this.rules.update((l) => [...l, { mode: 'evitar', zone: 'cerca-novios', reason: '' }]);
  }
  protected patchConflict(i: number, change: Partial<ConflictRow>): void {
    this.conflicts.update((l) => l.map((row, j) => (j === i ? { ...row, ...change } : row)));
  }
  protected patchUnion(i: number, change: Partial<UnionRow>): void {
    this.unions.update((l) => l.map((row, j) => (j === i ? { ...row, ...change } : row)));
  }
  protected patchRule(i: number, change: Partial<RuleRow>): void {
    this.rules.update((l) => l.map((row, j) => (j === i ? { ...row, ...change } : row)));
  }
  protected removeConflict(i: number): void {
    this.conflicts.update((l) => l.filter((_, j) => j !== i));
  }
  protected removeUnion(i: number): void {
    this.unions.update((l) => l.filter((_, j) => j !== i));
  }
  protected removeRule(i: number): void {
    this.rules.update((l) => l.filter((_, j) => j !== i));
  }

  protected submit(e: Event): void {
    e.preventDefault();
    const id = this.editId();
    if (id !== null) {
      const r = this.data.updateGuest(id, {
        name: this.name(),
        nickname: this.nickname().trim() || undefined,
        relation: this.relation(),
        family: this.family(),
        isMinor: this.isMinor(),
        mood: this.mood(),
        appearance: this.appearance(),
        story: this.story(),
      });
      if (!r.ok) return this.errors.set(r.errors);
      this.done.emit({ id, warnings: r.warnings });
      return;
    }
    const incomplete =
      this.conflicts().some((c) => c.with === null) || this.unions().some((u) => u.with === null);
    if (incomplete) return this.errors.set(['Elige la persona en cada conflicto y en cada unión, o quita la fila vacía.']);
    const input: NewGuestInput = {
      name: this.name(),
      nickname: this.nickname(),
      relation: this.relation(),
      family: this.family(),
      story: this.story(),
      isMinor: this.isMinor(),
      mood: this.mood(),
      appearance: this.appearance(),
      conflicts: this.conflicts().map((c) => ({ with: c.with!, severity: c.severity, reason: c.reason })),
      unions: this.unions().map((u) => ({ with: u.with!, kind: u.kind, reason: u.reason })),
      rules: this.rules(),
      responsibleAdult: this.isMinor() ? this.responsible() : null,
    };
    const r = this.data.addGuest(input);
    if (!r.ok) return this.errors.set(r.errors);
    this.errors.set([]);
    this.done.emit({ id: r.id as number, warnings: r.warnings });
  }
}
