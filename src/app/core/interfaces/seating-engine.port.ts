import { InjectionToken } from '@angular/core';
import { Observable, throwError } from 'rxjs';

/**
 * Puerto hacia el motor de backtracking.
 *
 * Arquitectura:
 *   Angular → API REST → Spring Boot → motor de backtracking en Java puro.
 *
 * El frontend depende solo de esta interfaz. Los tipos reflejan campo a campo
 * el contrato JSON de la API (docs/API_CONTRACT.md). Ningún resultado del
 * algoritmo se calcula en TypeScript: si el motor no responde, se informa.
 */

// ---------------------------------------------------------------- Entrada

export type ZonaDto = 'CERCA_NOVIOS' | 'CENTRO' | 'FONDO';

export interface ConfiguracionDto {
  readonly invitados: readonly { id: number; nombre: string; esMenor: boolean }[];
  readonly mesas: readonly { id: number; numero: number; capacidad: number; zona: ZonaDto; vecinas: readonly number[] }[];
  readonly conflictos: readonly { a: number; b: number; gravedad: 'NORMAL' | 'GRAVE'; motivo: string }[];
  readonly uniones: readonly { a: number; b: number; tipo: 'PAREJA' | 'MENOR' | 'FAMILIA'; motivo: string }[];
  readonly reglasUbicacion: readonly { invitado: number; modo: 'EVITAR' | 'SOLO'; zona: ZonaDto; motivo: string }[];
}

export interface LimitesDto {
  readonly maxMilisegundos?: number;
  readonly maxNodos?: number;
  readonly maxEventos?: number;
}

export type Estrategia = 'OPTIMIZADO' | 'BASICO';

/** id de invitado → id de mesa (las claves llegan como texto en JSON). */
export type DistribucionDto = Readonly<Record<string, number>>;

// ---------------------------------------------------------------- Salida

export type EstadoResultado =
  | 'SOLUCION_ENCONTRADA'
  | 'OPTIMO_DEMOSTRADO'
  | 'SOLUCION_SIN_OPTIMALIDAD'
  | 'SIN_SOLUCION'
  | 'LIMITE_SIN_SOLUCION'
  | 'CANCELADO'
  | 'ENTRADA_INVALIDA'
  | 'ERROR_INTERNO';

export type TipoEvento =
  | 'SEARCH_STARTED'
  | 'INVITADO_SELECCIONADO'
  | 'MESA_EVALUADA'
  | 'ASIGNACION_VALIDA'
  | 'PODA'
  | 'LLAMADA_RECURSIVA'
  | 'RETORNO'
  | 'RETROCESO'
  | 'DESHACER_ASIGNACION'
  | 'SOLUCION_ENCONTRADA'
  | 'MEJOR_SOLUCION_ENCONTRADA'
  | 'SEARCH_FINISHED'
  | 'SEARCH_CANCELLED'
  | 'LIMIT_REACHED';

export type RestriccionDto = 'CAPACIDAD' | 'UBICACION' | 'INCOMPATIBILIDAD' | 'VECINDAD' | 'UNION' | 'COSTO';

export interface EventoDto {
  readonly paso: number;
  readonly tipo: TipoEvento;
  readonly pos: number;
  readonly invitadoId: number;
  readonly mesaId: number;
  readonly profundidad: number;
  readonly nodo: number;
  readonly padre: number;
  readonly restriccion: RestriccionDto | null;
  readonly motivo: string;
  readonly referencia: string;
  readonly sol: readonly number[] | null;
  readonly costo: number;
}

export interface MetricasDto {
  readonly llamadasRecursivas: number;
  readonly opcionesEvaluadas: number;
  readonly asignaciones: number;
  readonly podasCapacidad: number;
  readonly podasIncompatibilidad: number;
  readonly podasUnion: number;
  readonly podasUbicacion: number;
  readonly podasVecindad: number;
  readonly podasCosto: number;
  readonly podasSinClasificar: number;
  readonly retrocesos: number;
  readonly profundidadMaxima: number;
  readonly soluciones: number;
  readonly mejorCosto: number;
  readonly milisegundos: number;
}

export interface HallazgoDto {
  readonly tipo: 'ERROR' | 'IMPOSIBLE' | 'ADVERTENCIA';
  readonly codigo: string;
  readonly mensaje: string;
  readonly invitados: readonly number[];
}

export interface ViolacionDto {
  readonly restriccion: string;
  readonly mensaje: string;
  readonly invitados: readonly number[];
}

export interface InformeValidacionDto {
  readonly valida: boolean;
  readonly completa: boolean;
  readonly violaciones: readonly ViolacionDto[];
}

export type TipoCambio = 'PERMANECE' | 'CAMBIA' | 'NUEVO' | 'RETIRADO';

export interface CambioDto {
  readonly invitadoId: number;
  readonly nombre: string;
  readonly mesaAnterior: number | null;
  readonly mesaNueva: number | null;
  readonly tipo: TipoCambio;
}

export interface UbicacionDirectaDto {
  readonly invitadoId: number;
  readonly nombre: string;
  readonly mesas: readonly { mesaId: number; numero: number; valida: boolean; motivo: string }[];
}

export interface RespuestaMotor {
  readonly estado: EstadoResultado;
  readonly mensaje: string;
  readonly distribucion: DistribucionDto | null;
  readonly movimientos: number;
  readonly optimalidadDemostrada: boolean;
  readonly ordenBusqueda: readonly number[] | null;
  readonly metricas: MetricasDto | null;
  readonly eventos: readonly EventoDto[] | null;
  readonly eventosTotales: number;
  readonly trazaTruncada: boolean;
  readonly hallazgos: readonly HallazgoDto[] | null;
  readonly validacion: InformeValidacionDto | null;
  readonly distribucionAnterior: DistribucionDto | null;
  readonly anteriorValida: boolean | null;
  readonly violacionesAnterior: readonly ViolacionDto[] | null;
  readonly ubicacionDirecta: readonly UbicacionDirectaDto[] | null;
  readonly cambios: readonly CambioDto[] | null;
}

export interface SaludMotor {
  readonly estado: string;
  readonly motor: string;
  readonly version: string;
}

export interface TrabajoDto {
  readonly id: string;
  readonly terminado: boolean;
  readonly cancelacionSolicitada: boolean;
  readonly respuesta: RespuestaMotor | null;
  readonly error: string | null;
}

// ---------------------------------------------------------------- Errores

export type TipoFalloMotor = 'BACKEND_CAIDO' | 'ENTRADA_INVALIDA' | 'ERROR_INTERNO' | 'NO_CONECTADO';

/** Fallo de comunicación con el motor. Nunca se sustituye por un resultado ficticio. */
export class EngineError extends Error {
  constructor(
    readonly kind: TipoFalloMotor,
    message: string,
  ) {
    super(message);
    this.name = 'EngineError';
  }
}

/** Compatibilidad con la Fase 1. */
export class EngineNotConnectedError extends EngineError {
  constructor() {
    super('NO_CONECTADO', 'El motor de backtracking en Java todavía no está conectado.');
    this.name = 'EngineNotConnectedError';
  }
}

// ---------------------------------------------------------------- Puerto

export interface SeatingEnginePort {
  readonly connected: boolean;
  health(): Observable<SaludMotor>;
  validate(cfg: ConfiguracionDto): Observable<{ hallazgos: readonly HallazgoDto[] }>;
  solve(cfg: ConfiguracionDto, estrategia: Estrategia, limites?: LimitesDto): Observable<RespuestaMotor>;
  reorganize(cfg: ConfiguracionDto, anterior: DistribucionDto, limites?: LimitesDto): Observable<RespuestaMotor>;
  validateSolution(cfg: ConfiguracionDto, distribucion: DistribucionDto): Observable<InformeValidacionDto>;
  startJob(
    tipo: 'RESOLVER' | 'REORGANIZAR',
    cfg: ConfiguracionDto,
    opciones: { estrategia?: Estrategia; anterior?: DistribucionDto; limites?: LimitesDto },
  ): Observable<TrabajoDto>;
  job(id: string): Observable<TrabajoDto>;
  cancelJob(id: string): Observable<TrabajoDto>;
}

/** Implementación nula (pruebas o despliegue sin backend): no calcula nada y lo dice. */
export class NotConnectedSeatingEngine implements SeatingEnginePort {
  readonly connected = false;
  private fail<T>(): Observable<T> {
    return throwError(() => new EngineNotConnectedError());
  }
  health() { return this.fail<SaludMotor>(); }
  validate() { return this.fail<{ hallazgos: readonly HallazgoDto[] }>(); }
  solve() { return this.fail<RespuestaMotor>(); }
  reorganize() { return this.fail<RespuestaMotor>(); }
  validateSolution() { return this.fail<InformeValidacionDto>(); }
  startJob() { return this.fail<TrabajoDto>(); }
  job() { return this.fail<TrabajoDto>(); }
  cancelJob() { return this.fail<TrabajoDto>(); }
}

export const SEATING_ENGINE = new InjectionToken<SeatingEnginePort>('SEATING_ENGINE', {
  providedIn: 'root',
  factory: () => new NotConnectedSeatingEngine(),
});

/** Textos de estado en español, sin exagerar lo que el motor demostró. */
export const ESTADO_TEXTO: Record<EstadoResultado, string> = {
  SOLUCION_ENCONTRADA: 'Primera solución válida encontrada',
  OPTIMO_DEMOSTRADO: 'Solución óptima demostrada',
  SOLUCION_SIN_OPTIMALIDAD: 'Mejor solución hasta el límite (optimalidad no demostrada)',
  SIN_SOLUCION: 'Ni el algoritmo pudo con esta familia: no existe distribución válida',
  LIMITE_SIN_SOLUCION: 'Se alcanzó el límite sin encontrar solución (no significa que no exista)',
  CANCELADO: 'Búsqueda cancelada',
  ENTRADA_INVALIDA: 'Los datos enviados no son válidos',
  ERROR_INTERNO: 'Error interno del motor',
};

export function haySolucion(r: RespuestaMotor): boolean {
  return r.distribucion !== null && ['SOLUCION_ENCONTRADA', 'OPTIMO_DEMOSTRADO', 'SOLUCION_SIN_OPTIMALIDAD'].includes(r.estado);
}
