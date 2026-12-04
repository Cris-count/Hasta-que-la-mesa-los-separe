import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  ConfiguracionDto,
  DistribucionDto,
  EngineError,
  Estrategia,
  LimitesDto,
  RespuestaMotor,
  SEATING_ENGINE,
  haySolucion,
} from '../interfaces/seating-engine.port';
import { WeddingDataService } from './wedding-data.service';

/**
 * Estados del sistema, distintos entre sí (ver docs/PRODUCT_SPEC.md):
 *  - sin-calcular   aún no se pidió una distribución al motor
 *  - calculando     hay una búsqueda en curso (cancelable)
 *  - resuelto       la distribución vigente corresponde a los datos actuales
 *  - desactualizado los datos cambiaron después de la última distribución
 *  - sin-solucion   el motor demostró que no existe distribución válida
 *  - limite         se agotó el tiempo o los nodos sin solución (NO prueba que no exista)
 *  - cancelado      el usuario detuvo la búsqueda
 *  - invalido       el motor rechazó los datos (hallazgos de tipo ERROR)
 *  - error          el backend no respondió o falló
 */
export type SystemState =
  | 'sin-calcular'
  | 'calculando'
  | 'resuelto'
  | 'desactualizado'
  | 'sin-solucion'
  | 'limite'
  | 'cancelado'
  | 'invalido'
  | 'error';

export const SYSTEM_STATE_LABEL: Record<SystemState, string> = {
  'sin-calcular': 'Sin distribución calculada',
  calculando: 'El motor Java está buscando…',
  resuelto: 'Distribución vigente',
  desactualizado: 'Los datos cambiaron: la distribución está desactualizada',
  'sin-solucion': 'No existe distribución válida',
  limite: 'Límite alcanzado sin solución',
  cancelado: 'Búsqueda cancelada',
  invalido: 'Datos rechazados por el motor',
  error: 'Error de comunicación con el motor',
};

/** Distribución confirmada por el motor Java. */
export interface ConfirmedDistribution {
  readonly tipo: 'inicial' | 'reorganizacion';
  /** id de invitado → índice de mesa. */
  readonly asignacion: Readonly<Record<string, number>>;
  readonly respuesta: RespuestaMotor;
  /** Huella de la configuración enviada: detecta cambios posteriores. */
  readonly huella: string;
  readonly fecha: string;
}

export type EngineHealth = 'desconocido' | 'comprobando' | 'conectado' | 'caido';

const STORAGE_KEY = 'hqlms.distribucion.v1';

/** Huella simple (djb2) del JSON de la configuración. */
export function huellaDe(cfg: ConfiguracionDto): string {
  const s = JSON.stringify(cfg);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}

interface Persisted {
  current: ConfirmedDistribution | null;
  previous: ConfirmedDistribution | null;
}

function load(): Persisted {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Persisted;
  } catch {
    /* sin persistencia */
  }
  return { current: null, previous: null };
}

/**
 * Sesión de trabajo con el motor: pide distribuciones a Java, guarda la
 * vigente y la anterior, y expone el estado del sistema. No calcula nada.
 */
@Injectable({ providedIn: 'root' })
export class SeatingSessionService {
  private readonly engine = inject(SEATING_ENGINE);
  private readonly data = inject(WeddingDataService);

  private readonly persisted = load();
  readonly current = signal<ConfirmedDistribution | null>(this.persisted.current);
  readonly previous = signal<ConfirmedDistribution | null>(this.persisted.previous);
  /** Última respuesta recibida (puede no tener solución). */
  readonly last = signal<RespuestaMotor | null>(this.persisted.current?.respuesta ?? null);
  readonly lastKind = signal<'inicial' | 'reorganizacion' | null>(this.persisted.current?.tipo ?? null);
  readonly running = signal(false);
  readonly failure = signal<EngineError | null>(null);
  readonly health = signal<EngineHealth>('desconocido');
  readonly engineName = signal('');
  /** El último intento no produjo distribución (y no es un error de red). */
  private readonly lastOutcome = signal<SystemState | null>(null);
  private jobId: string | null = null;

  readonly huellaActual = computed(() => huellaDe(this.data.toConfiguracion()));
  readonly vigente = computed(() => {
    const cur = this.current();
    return cur?.huella === this.huellaActual() ? cur : null;
  });

  readonly state = computed<SystemState>(() => {
    if (this.running()) return 'calculando';
    if (this.failure()) return 'error';
    const outcome = this.lastOutcome();
    if (outcome) return outcome;
    const cur = this.current();
    if (!cur) return 'sin-calcular';
    return cur.huella === this.huellaActual() ? 'resuelto' : 'desactualizado';
  });

  /** Asignación vigente como Map (id → mesa). */
  readonly assignment = computed(() => toMap(this.current()?.asignacion));
  readonly previousAssignment = computed(() => toMap(this.previous()?.asignacion));

  async checkHealth(): Promise<void> {
    this.health.set('comprobando');
    try {
      const h = await firstValueFrom(this.engine.health());
      this.health.set('conectado');
      this.engineName.set(h.motor);
    } catch {
      this.health.set('caido');
    }
  }

  /** Distribución inicial (sin referencia previa). */
  solve(estrategia: Estrategia, limites?: LimitesDto): Promise<RespuestaMotor | null> {
    return this.run('inicial', (cfg) => firstValueFrom(this.engine.startJob('RESOLVER', cfg, { estrategia, limites })));
  }

  /**
   * Reorganización mínima respecto a la distribución vigente. Los invitados
   * retirados no se envían; los nuevos aparecen sin mesa anterior.
   */
  reorganize(limites?: LimitesDto): Promise<RespuestaMotor | null> {
    const cur = this.current();
    if (!cur) return this.solve('OPTIMIZADO', limites);
    const anterior: DistribucionDto = { ...cur.asignacion };
    return this.run('reorganizacion', (cfg) => firstValueFrom(this.engine.startJob('REORGANIZAR', cfg, { anterior, limites })));
  }

  async cancel(): Promise<void> {
    if (!this.jobId) return;
    try {
      await firstValueFrom(this.engine.cancelJob(this.jobId));
    } catch {
      /* el sondeo informará el error */
    }
  }

  /** Olvida las distribuciones guardadas (no toca los datos de la boda). */
  clear(): void {
    this.current.set(null);
    this.previous.set(null);
    this.last.set(null);
    this.lastKind.set(null);
    this.lastOutcome.set(null);
    this.failure.set(null);
    this.save();
  }

  private async run(
    tipo: 'inicial' | 'reorganizacion',
    start: (cfg: ConfiguracionDto) => Promise<{ id: string; terminado: boolean }>,
  ): Promise<RespuestaMotor | null> {
    if (this.running()) return null;
    const cfg = this.data.toConfiguracion();
    const huella = huellaDe(cfg);
    this.running.set(true);
    this.failure.set(null);
    this.lastOutcome.set(null);
    try {
      let job = await start(cfg);
      this.jobId = job.id;
      this.health.set('conectado');
      let wait = 60;
      while (!job.terminado) {
        await new Promise((r) => setTimeout(r, wait));
        wait = Math.min(400, wait * 1.5);
        job = await firstValueFrom(this.engine.job(job.id));
      }
      const full = job as unknown as { respuesta: RespuestaMotor | null; error: string | null };
      if (!full.respuesta) throw new EngineError('ERROR_INTERNO', full.error ?? 'El motor no devolvió respuesta.');
      const r = full.respuesta;
      this.last.set(r);
      this.lastKind.set(tipo);
      if (haySolucion(r) && r.validacion?.valida) {
        const next: ConfirmedDistribution = { tipo, asignacion: { ...r.distribucion! }, respuesta: r, huella, fecha: new Date().toISOString() };
        this.previous.set(this.current());
        this.current.set(next);
        this.save();
      } else {
        this.lastOutcome.set(outcomeOf(r));
      }
      return r;
    } catch (e) {
      const err = e instanceof EngineError ? e : new EngineError('ERROR_INTERNO', String(e));
      if (err.kind === 'BACKEND_CAIDO') this.health.set('caido');
      this.failure.set(err);
      return null;
    } finally {
      this.jobId = null;
      this.running.set(false);
    }
  }

  private save(): void {
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify({ current: this.current(), previous: this.previous() }));
    } catch {
      /* sin persistencia */
    }
  }
}

function toMap(rec: Readonly<Record<string, number>> | undefined): ReadonlyMap<number, number> {
  return new Map(Object.entries(rec ?? {}).map(([k, v]) => [Number(k), v]));
}

function outcomeOf(r: RespuestaMotor): SystemState {
  switch (r.estado) {
    case 'SIN_SOLUCION':
      return 'sin-solucion';
    case 'LIMITE_SIN_SOLUCION':
      return 'limite';
    case 'CANCELADO':
      return 'cancelado';
    case 'ENTRADA_INVALIDA':
      return 'invalido';
    default:
      return 'error';
  }
}
