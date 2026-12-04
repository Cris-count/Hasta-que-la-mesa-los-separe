import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FamilyId } from '../../../core/models';
import {
  CONFLICT_LEVELS,
  FAMILY_LABEL,
  RELATION_GROUPS,
  WeddingDataService,
} from '../../../core/services/wedding-data.service';
import { Character } from '../../../shared/components/character/character';
import { Icon } from '../../../shared/components/icon/icon';
import { GuestDossier } from '../guest-dossier/guest-dossier';
import {
  EMPTY_FILTERS,
  GalleryCard,
  GalleryFilters,
  GallerySort,
  SORT_OPTIONS,
  filterCards,
  isFiltering,
  neighborsOf,
  normalize,
  sortCards,
} from './gallery-query';

/**
 * Pantalla 3 · La familia imposible.
 * Galería filtrable y ordenable. El expediente se abre con `?invitado=id`,
 * de modo que cualquier pantalla puede enlazar directamente a él.
 */
@Component({
  selector: 'hq-gallery',
  imports: [RouterLink, Character, Icon, GuestDossier],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './gallery.html',
  styleUrl: './gallery.scss',
})
export class Gallery {
  private readonly data = inject(WeddingDataService);
  private readonly router = inject(Router);

  /** Enlazado desde el parámetro de consulta `invitado`. */
  readonly invitado = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined || v === null || v === '' ? undefined : numberAttribute(v)),
  });

  /** Total actual: 40 en el enunciado, más los que se agreguen en el simulador. */
  protected readonly totalTexto = computed(() => {
    const n = this.data.guests().length;
    return n === 40 ? 'Cuarenta invitados' : `${n} invitados`;
  });
  protected readonly levels = CONFLICT_LEVELS;
  protected readonly groups = RELATION_GROUPS;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly familyLabel = FAMILY_LABEL;

  protected readonly filters = signal<GalleryFilters>(EMPTY_FILTERS);
  protected readonly sort = signal<GallerySort>('id');

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  protected readonly cards = computed<GalleryCard[]>(() =>
    this.data.guests().map((g) => {
      const conflicts = this.data.conflictsOf(g.id);
      return {
        guest: g,
        conflicts: conflicts.length,
        graves: conflicts.filter((c) => c.severity === 'grave').length,
        unions: this.data.unionsOf(g.id).length,
        level: this.data.conflictLevel(g.id),
        group: this.data.relationGroup(g.relation),
        haystack: normalize(`${g.name} ${g.relation} ${g.situation}`),
      };
    }),
  );

  /** Familias presentes en los datos (si llega un invitado externo, aparece su opción). */
  protected readonly families = computed(() => [...new Set(this.data.guests().map((g) => g.family))] as FamilyId[]);
  /** Solo se ofrecen grupos de parentesco que existen en la lista actual. */
  protected readonly availableGroups = computed(() => {
    const present = new Set(this.cards().map((c) => c.group));
    return this.groups.filter((g) => present.has(g.id));
  });

  protected readonly visible = computed(() => sortCards(filterCards(this.cards(), this.filters()), this.sort()));
  protected readonly filtering = computed(() => isFiltering(this.filters()));
  protected readonly levelLabel = (id: string) => CONFLICT_LEVELS.find((l) => l.id === id)!.label;

  protected readonly selectedId = computed(() => {
    const id = this.invitado();
    return id !== undefined && this.data.guest(id) ? id : null;
  });

  /** Anterior y siguiente según el orden y los filtros visibles. */
  protected readonly neighbors = computed(() => neighborsOf(this.visible(), this.selectedId()));

  constructor() {
    effect(() => {
      const dlg = this.dialog().nativeElement;
      if (this.selectedId() !== null) {
        if (!dlg.open) dlg.showModal();
        dlg.scrollTop = 0;
      } else if (dlg.open) {
        dlg.close();
      }
    });
  }

  protected set<K extends keyof GalleryFilters>(key: K, value: GalleryFilters[K]): void {
    this.filters.update((f) => ({ ...f, [key]: value }));
  }

  protected clear(): void {
    this.filters.set(EMPTY_FILTERS);
    this.sort.set('id');
  }

  protected open(id: number): void {
    this.router.navigate([], { queryParams: { invitado: id }, replaceUrl: this.selectedId() !== null });
  }

  /** Cierre por botón, Escape o clic en el fondo. */
  protected close(): void {
    if (this.selectedId() === null) return;
    this.router.navigate([], { queryParams: {} });
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }
}
