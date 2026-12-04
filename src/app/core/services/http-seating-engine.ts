import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import {
  ConfiguracionDto,
  DistribucionDto,
  EngineError,
  Estrategia,
  HallazgoDto,
  InformeValidacionDto,
  LimitesDto,
  RespuestaMotor,
  SaludMotor,
  SeatingEnginePort,
  TrabajoDto,
} from '../interfaces/seating-engine.port';

/** Base relativa: en desarrollo, proxy.conf.json la reenvía a http://localhost:8080. */
export const API_BASE = '/api';

/** Adaptador HTTP del puerto: habla con la API Spring Boot. */
@Injectable({ providedIn: 'root' })
export class HttpSeatingEngine implements SeatingEnginePort {
  readonly connected = true;
  private readonly http = inject(HttpClient);

  health(): Observable<SaludMotor> {
    return this.wrap(this.http.get<SaludMotor>(`${API_BASE}/health`));
  }

  validate(cfg: ConfiguracionDto): Observable<{ hallazgos: readonly HallazgoDto[] }> {
    return this.wrap(this.http.post<{ hallazgos: readonly HallazgoDto[] }>(`${API_BASE}/seating/validate`, cfg));
  }

  solve(configuracion: ConfiguracionDto, estrategia: Estrategia, limites?: LimitesDto): Observable<RespuestaMotor> {
    return this.wrap(this.http.post<RespuestaMotor>(`${API_BASE}/seating/solve`, { configuracion, estrategia, limites }));
  }

  reorganize(configuracion: ConfiguracionDto, distribucionAnterior: DistribucionDto, limites?: LimitesDto): Observable<RespuestaMotor> {
    return this.wrap(
      this.http.post<RespuestaMotor>(`${API_BASE}/seating/reorganize`, { configuracion, distribucionAnterior, limites }),
    );
  }

  validateSolution(configuracion: ConfiguracionDto, distribucion: DistribucionDto): Observable<InformeValidacionDto> {
    return this.wrap(this.http.post<InformeValidacionDto>(`${API_BASE}/seating/validate-solution`, { configuracion, distribucion }));
  }

  startJob(
    tipo: 'RESOLVER' | 'REORGANIZAR',
    configuracion: ConfiguracionDto,
    o: { estrategia?: Estrategia; anterior?: DistribucionDto; limites?: LimitesDto },
  ): Observable<TrabajoDto> {
    return this.wrap(
      this.http.post<TrabajoDto>(`${API_BASE}/seating/jobs`, {
        tipo,
        configuracion,
        estrategia: o.estrategia ?? 'OPTIMIZADO',
        distribucionAnterior: o.anterior,
        limites: o.limites,
      }),
    );
  }

  job(id: string): Observable<TrabajoDto> {
    return this.wrap(this.http.get<TrabajoDto>(`${API_BASE}/seating/jobs/${encodeURIComponent(id)}`));
  }

  cancelJob(id: string): Observable<TrabajoDto> {
    return this.wrap(this.http.delete<TrabajoDto>(`${API_BASE}/seating/jobs/${encodeURIComponent(id)}`));
  }

  private wrap<T>(o: Observable<T>): Observable<T> {
    return o.pipe(catchError((e: unknown) => throwError(() => toEngineError(e))));
  }
}

/** Traduce errores HTTP a mensajes comprensibles. */
export function toEngineError(e: unknown): EngineError {
  if (e instanceof EngineError) return e;
  if (e instanceof HttpErrorResponse) {
    // 0: sin conexión; 502/503/504: el proxy de desarrollo no alcanza el backend.
    if (e.status === 0 || e.status === 502 || e.status === 503 || e.status === 504) {
      return new EngineError(
        'BACKEND_CAIDO',
        'No se pudo contactar con el motor Java. Comprueba que la API esté encendida en el puerto 8080 (ver docs/RUNBOOK.md).',
      );
    }
    const body = e.error as { estado?: string; mensaje?: string } | null;
    if (e.status === 400) return new EngineError('ENTRADA_INVALIDA', body?.mensaje ?? 'La solicitud no es válida.');
    if (e.status === 404) return new EngineError('ERROR_INTERNO', 'El recurso solicitado no existe en la API (¿trabajo caducado?).');
    return new EngineError('ERROR_INTERNO', body?.mensaje ?? `Error del servidor (${e.status}).`);
  }
  return new EngineError('ERROR_INTERNO', 'Error inesperado al comunicarse con el motor.');
}
