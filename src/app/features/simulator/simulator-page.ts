import { ChangeDetectionStrategy, Component, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeatingSessionService } from '../../core/services/seating-session.service';
import { NewGuestInput, WeddingDataService } from '../../core/services/wedding-data.service';
import { ComparisonView } from '../results/comparison-view/comparison-view';
import { EnginePanel } from './engine-panel/engine-panel';
import { GuestForm } from './guest-form/guest-form';
import { RestrictionsPanel } from './restrictions-panel/restrictions-panel';
import { TraceView } from './trace-view/trace-view';

type FormState = { mode: 'crear'; preset: NewGuestInput | null; key: number } | { mode: 'editar'; id: number; key: number } | null;

/**
 * Panel del simulador: gestión de invitados y restricciones, motor Java,
 * comparación de distribuciones y traza educativa.
 */
@Component({
  selector: 'hq-simulator-page',
  imports: [GuestForm, RestrictionsPanel, EnginePanel, ComparisonView, TraceView, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './simulator-page.html',
  styleUrl: './simulator-page.scss',
})
export class SimulatorPage {
  protected readonly data = inject(WeddingDataService);
  protected readonly session = inject(SeatingSessionService);

  protected readonly mode = signal<'simulacion' | 'educativo'>('simulacion');
  protected readonly form = signal<FormState>(null);
  protected readonly notice = signal<{ text: string; warnings: readonly string[] } | null>(null);
  protected readonly query = signal('');
  protected readonly confirmRemove = signal<number | null>(null);
  protected readonly confirmReset = signal(false);
  private formKey = 0;
  private readonly injector = inject(Injector);

  protected readonly guests = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = [...this.data.guests()].sort((a, b) => (a.origin === 'agregado' ? 0 : 1) - (b.origin === 'agregado' ? 0 : 1) || a.id - b.id);
    return q ? list.filter((g) => g.name.toLowerCase().includes(q) || g.relation.toLowerCase().includes(q)) : list;
  });

  /** Invitados sin mesa en la distribución vigente (nuevos tras el último cálculo). */
  protected readonly sinMesa = computed(() => {
    const a = this.session.assignment();
    if (!this.session.current()) return [];
    return this.data.guests().filter((g) => !a.has(g.id));
  });

  protected openCreate(preset: NewGuestInput | null = null): void {
    this.form.set({ mode: 'crear', preset, key: ++this.formKey });
    this.notice.set(null);
    this.revealForm();
  }

  /** Lleva la vista y el foco al formulario cuando ya está en el DOM (zoneless: tras el siguiente render). */
  private revealForm(): void {
    afterNextRender(
      () => {
        const el = document.getElementById('formulario-invitado');
        if (!el) return;
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
        el.querySelector<HTMLElement>('input, select, textarea')?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  protected openSurprise(key: string): void {
    this.openCreate(this.data.surpriseInput(key));
  }

  protected openEdit(id: number): void {
    this.form.set({ mode: 'editar', id, key: ++this.formKey });
    this.notice.set(null);
    this.revealForm();
  }

  protected formDone(r: { id: number | null; warnings: readonly string[] }): void {
    const f = this.form();
    const name = r.id !== null ? this.data.guest(r.id)?.name : '';
    this.form.set(null);
    this.notice.set({
      text:
        f?.mode === 'editar'
          ? `Se guardaron los cambios de ${name}.`
          : `${name} ya está en la lista (id ${r.id}). ${this.session.current() ? 'Pide al motor que reorganice con mínimos cambios.' : 'Calcula una distribución para sentarlo.'}`,
      warnings: r.warnings,
    });
  }

  protected remove(id: number): void {
    if (this.confirmRemove() !== id) return this.confirmRemove.set(id);
    const name = this.data.guest(id)?.name;
    const r = this.data.removeGuest(id);
    this.confirmRemove.set(null);
    this.notice.set({ text: `${name} se retiró de la boda junto con sus restricciones. Su id no se reutilizará.`, warnings: r.warnings });
  }

  protected reset(): void {
    if (!this.confirmReset()) return this.confirmReset.set(true);
    this.data.reset();
    this.session.clear();
    this.confirmReset.set(false);
    this.form.set(null);
    this.notice.set({ text: 'Se restauró el caso inicial del enunciado: 40 invitados y sus restricciones.', warnings: [] });
  }

  protected tableOf(id: number): string {
    const t = this.session.assignment().get(id);
    if (t === undefined) return 'Sin mesa';
    return `${this.session.vigente() ? 'Mesa' : 'Mesa anterior'} ${this.data.tableNumber(t)}`;
  }
}
