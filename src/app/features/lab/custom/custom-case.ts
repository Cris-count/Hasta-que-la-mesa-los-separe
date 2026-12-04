import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  EngineError,
  ESTADO_TEXTO,
  Estrategia,
  RespuestaMotor,
  SEATING_ENGINE,
  ZonaDto,
} from '../../../core/interfaces/seating-engine.port';
import { Character } from '../../../shared/components/character/character';
import { Icon } from '../../../shared/components/icon/icon';
import { BacktrackLab } from '../backtrack-lab/backtrack-lab';
import { appearanceOf } from '../lab-view';
import { EduScenario } from '../model/edu-types';
import { EngineTrace, traceFromEngine, TraceMismatchError } from '../model/engine-trace';
import { JAVA_BASICO, JAVA_MOTOR } from '../model/java-code';
import {
  addConflict,
  addGuest,
  addRule,
  addTable,
  addUnion,
  caseIssues,
  CHARACTER_CHOICES,
  CustomCase,
  DEFAULT_CASE,
  LIMITS,
  loadCase,
  moveGuest,
  removeGuest,
  removeTable,
  saveCase,
  scenarioFor,
  setCapacity,
  setZone,
  toConfig,
  toggleNeighbor,
  UnionTipo,
  ZONA_LABEL,
} from './custom-case.model';

/** Eventos que se piden al motor para un caso pequeño (tope del servidor: 20 000). */
export const CUSTOM_MAX_EVENTOS = 20_000;

interface Run {
  readonly estrategia: Estrategia;
  /** Versión del caso con la que se ejecutó (para detectar resultados desactualizados). */
  readonly version: number;
  readonly resp: RespuestaMotor;
  readonly scenario: EduScenario | null;
  readonly trace: EngineTrace | null;
  readonly error: string | null;
}

type RelKind = 'NORMAL' | 'GRAVE' | UnionTipo;

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

@Component({
  selector: 'hq-custom-case',
  imports: [BacktrackLab, Character, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './custom-case.html',
  styleUrl: './custom-case.scss',
})
export class CustomCaseLab {
  private readonly engine = inject(SEATING_ENGINE);
  private alive = true;

  protected readonly limits = LIMITS;
  protected readonly zonaLabel = ZONA_LABEL;
  protected readonly zonas: readonly ZonaDto[] = ['CERCA_NOVIOS', 'CENTRO', 'FONDO'];
  protected readonly estadoTexto = ESTADO_TEXTO;
  protected readonly estrategias: readonly Estrategia[] = ['BASICO', 'OPTIMIZADO'];
  protected readonly appearanceOf = appearanceOf;

  protected readonly caso = signal<CustomCase>(loadCase(storage()));
  private readonly version = signal(0);
  protected readonly runs = signal<Partial<Record<Estrategia, Run>>>({});
  protected readonly running = signal<Estrategia | 'COMPARAR' | null>(null);
  protected readonly connectionError = signal<string | null>(null);
  protected readonly view = signal<Estrategia>('BASICO');
  protected readonly formError = signal<string | null>(null);

  // Formularios
  protected readonly relA = signal<number | null>(null);
  protected readonly relB = signal<number | null>(null);
  protected readonly relKind = signal<RelKind>('NORMAL');
  protected readonly ruleGuest = signal<number | null>(null);
  protected readonly ruleModo = signal<'EVITAR' | 'SOLO'>('EVITAR');
  protected readonly ruleZona = signal<ZonaDto>('CERCA_NOVIOS');
  protected readonly newGuest = signal<number | null>(null);

  protected readonly issues = computed(() => caseIssues(this.caso()));
  protected readonly blocking = computed(() => this.issues().some((i) => i.level === 'error'));
  protected readonly available = computed(() => CHARACTER_CHOICES.filter((c) => !this.caso().guests.some((g) => g.id === c.id)));
  protected readonly nameOf = (id: number) => this.caso().guests.find((g) => g.id === id)?.name ?? `#${id}`;
  protected readonly tableNumber = (id: number) => this.caso().tables.findIndex((t) => t.id === id) + 1;

  protected readonly current = computed(() => this.runs()[this.view()] ?? null);
  protected readonly stale = (r: Run) => r.version !== this.version();

  protected readonly comparison = computed(() => {
    const b = this.runs().BASICO;
    const o = this.runs().OPTIMIZADO;
    if (!b || !o || b.version !== o.version) return null;
    const row = (label: string, f: (r: RespuestaMotor) => string | number) => ({ label, basico: f(b.resp), optimizado: f(o.resp) });
    const podas = (r: RespuestaMotor) => {
      const m = r.metricas;
      return m ? m.podasCapacidad + m.podasIncompatibilidad + m.podasUnion + m.podasUbicacion + m.podasVecindad + m.podasCosto + m.podasSinClasificar : '—';
    };
    const order = (r: RespuestaMotor) => (r.ordenBusqueda ?? []).map((id) => this.nameOf(id)).join(' → ') || '—';
    const sol = (r: RespuestaMotor) =>
      r.distribucion ? this.caso().guests.map((g) => `${g.name}: M${this.tableNumber(r.distribucion![String(g.id)])}`).join(', ') : 'Sin distribución';
    return {
      rows: [
        row('Estado del resultado', (r) => ESTADO_TEXTO[r.estado]),
        row('Orden de búsqueda', order),
        row('Llamadas recursivas', (r) => r.metricas?.llamadasRecursivas ?? '—'),
        row('Opciones evaluadas', (r) => r.metricas?.opcionesEvaluadas ?? '—'),
        row('Asignaciones', (r) => r.metricas?.asignaciones ?? '—'),
        row('Podas', podas),
        row('Retrocesos (asignaciones deshechas)', (r) => r.metricas?.retrocesos ?? '—'),
        row('Profundidad máxima', (r) => r.metricas?.profundidadMaxima ?? '—'),
        row('Tiempo de ejecución', (r) => (r.metricas ? `${r.metricas.milisegundos} ms` : '—')),
        row('Eventos de la traza', (r) => `${r.eventos?.length ?? 0} de ${r.eventosTotales}${r.trazaTruncada ? ' (truncada)' : ''}`),
        row('Solución encontrada', sol),
      ],
      sameSolution: JSON.stringify(b.resp.distribucion) === JSON.stringify(o.resp.distribucion),
    };
  });

  protected readonly templateFor = (e: Estrategia) => (e === 'BASICO' ? JAVA_BASICO : JAVA_MOTOR);

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.alive = false));
  }

  // ---------------------------------------------------------------- Edición

  private update(next: CustomCase | string): void {
    if (typeof next === 'string') {
      this.formError.set(next);
      return;
    }
    this.formError.set(null);
    this.caso.set(next);
    this.version.update((v) => v + 1);
    saveCase(storage(), next);
  }

  protected addGuest(): void {
    const id = this.newGuest();
    if (id === null) return;
    this.update(addGuest(this.caso(), id));
    this.newGuest.set(null);
  }
  protected removeGuest(id: number): void {
    if (this.caso().guests.length <= LIMITS.minGuests) return;
    this.update(removeGuest(this.caso(), id));
  }
  protected move(id: number, d: -1 | 1): void {
    this.update(moveGuest(this.caso(), id, d));
  }
  protected addTable(): void {
    this.update(addTable(this.caso()));
  }
  protected removeTable(id: number): void {
    this.update(removeTable(this.caso(), id));
  }
  protected setCapacity(id: number, e: Event): void {
    this.update(setCapacity(this.caso(), id, Number((e.target as HTMLInputElement).value)));
  }
  protected setZone(id: number, e: Event): void {
    this.update(setZone(this.caso(), id, (e.target as HTMLSelectElement).value as ZonaDto));
  }
  protected toggleNeighbor(a: number, b: number): void {
    this.update(toggleNeighbor(this.caso(), a, b));
  }
  protected isNeighbor(a: number, b: number): boolean {
    return !!this.caso().tables.find((t) => t.id === a)?.neighbors.includes(b);
  }

  protected addRelation(): void {
    const a = this.relA();
    const b = this.relB();
    if (a === null || b === null) {
      this.formError.set('Elige las dos personas.');
      return;
    }
    const k = this.relKind();
    this.update(k === 'NORMAL' || k === 'GRAVE' ? addConflict(this.caso(), a, b, k === 'GRAVE') : addUnion(this.caso(), a, b, k));
  }
  protected removeConflict(i: number): void {
    this.update({ ...this.caso(), conflicts: this.caso().conflicts.filter((_, j) => j !== i) });
  }
  protected removeUnion(i: number): void {
    this.update({ ...this.caso(), unions: this.caso().unions.filter((_, j) => j !== i) });
  }
  protected addRule(): void {
    const g = this.ruleGuest();
    if (g === null) {
      this.formError.set('Elige a la persona de la regla.');
      return;
    }
    this.update(addRule(this.caso(), g, this.ruleModo(), this.ruleZona()));
  }
  protected removeRule(i: number): void {
    this.update({ ...this.caso(), rules: this.caso().rules.filter((_, j) => j !== i) });
  }
  protected resetCase(): void {
    this.update(DEFAULT_CASE);
    this.runs.set({});
  }

  protected num(e: Event): number | null {
    const v = (e.target as HTMLSelectElement).value;
    return v === '' ? null : Number(v);
  }
  protected val<T extends string>(e: Event): T {
    return (e.target as HTMLSelectElement).value as T;
  }

  // ---------------------------------------------------------------- Ejecución real

  protected async run(estrategias: readonly Estrategia[]): Promise<void> {
    if (this.blocking() || this.running()) return;
    this.running.set(estrategias.length > 1 ? 'COMPARAR' : estrategias[0]);
    this.connectionError.set(null);
    const caso = this.caso();
    const version = this.version();
    const cfg = toConfig(caso);
    try {
      for (const est of estrategias) {
        const resp = await firstValueFrom(this.engine.solve(cfg, est, { maxEventos: CUSTOM_MAX_EVENTOS }));
        if (!this.alive) return;
        this.runs.update((r) => ({ ...r, [est]: this.build(caso, version, est, resp) }));
      }
      this.view.set(estrategias[0]);
    } catch (e) {
      const err = e instanceof EngineError ? e : null;
      this.connectionError.set(
        err?.kind === 'BACKEND_CAIDO' || err?.kind === 'NO_CONECTADO'
          ? 'El motor Java no está disponible. Enciende la API (scripts\\iniciar.ps1 -SoloApi) y vuelve a intentarlo. Tu caso sigue guardado.'
          : `El motor respondió con un error: ${(e as Error).message}`,
      );
    } finally {
      if (this.alive) this.running.set(null);
    }
  }

  private build(caso: CustomCase, version: number, estrategia: Estrategia, resp: RespuestaMotor): Run {
    if (!resp.eventos?.length) return { estrategia, version, resp, scenario: null, trace: null, error: null };
    const scenario = scenarioFor(caso, resp, `Tu caso · ${estrategia === 'BASICO' ? 'estrategia académica' : 'estrategia optimizada'}`);
    try {
      const trace = traceFromEngine(scenario, resp, estrategia, caso.tables.map((t) => t.id));
      return { estrategia, version, resp, scenario, trace, error: null };
    } catch (e) {
      const msg = e instanceof TraceMismatchError ? e.message : 'No se pudo reproducir la traza.';
      return { estrategia, version, resp, scenario: null, trace: null, error: `La traza no se muestra porque no es coherente: ${msg}` };
    }
  }
}
