import { EventoDto, RespuestaMotor, haySolucion } from '../../../core/interfaces/seating-engine.port';
import { SceneEvent } from './scene-state';

/**
 * Adaptador del motor Java a la escena. Solo traduce formatos: no decide
 * mesas ni evalúa restricciones. En la boda, el id de mesa del motor es el
 * índice de la mesa en la escena.
 *
 * Correspondencia EventoDto → SceneEvent:
 *  - MESA_EVALUADA        → mesa-evaluada
 *  - ASIGNACION_VALIDA    → asignacion-provisional (capa A: NO mueve personajes)
 *  - PODA                 → poda (con la restricción que la provocó)
 *  - DESHACER_ASIGNACION  → retroceso
 *  - SOLUCION_ENCONTRADA / MEJOR_SOLUCION_ENCONTRADA → solucion
 *  - El resto (llamadas, retornos, inicio y fin) no tiene representación en el salón.
 */
export function fromEngineEvent(e: EventoDto): SceneEvent | null {
  switch (e.tipo) {
    case 'MESA_EVALUADA':
      return e.mesaId < 0 ? null : { type: 'mesa-evaluada', guestId: e.invitadoId, tableIndex: e.mesaId };
    case 'ASIGNACION_VALIDA':
      return e.mesaId < 0 ? null : { type: 'asignacion-provisional', guestId: e.invitadoId, tableIndex: e.mesaId };
    case 'PODA':
      return e.mesaId < 0 ? null : { type: 'poda', guestId: e.invitadoId, tableIndex: e.mesaId, restrictionId: e.restriccion ?? 'sin identificar' };
    case 'DESHACER_ASIGNACION':
      return { type: 'retroceso', guestId: e.invitadoId };
    case 'SOLUCION_ENCONTRADA':
    case 'MEJOR_SOLUCION_ENCONTRADA':
      return { type: 'solucion' };
    default:
      return null;
  }
}

/**
 * Respuesta del motor → eventos de escena. La traza (capa A/B) se reproduce
 * primero; la distribución (capa C) solo se aplica al final, si el motor
 * encontró una solución y la validación independiente la aceptó.
 */
export function fromEngineResponse(r: RespuestaMotor, isReorganization: boolean): SceneEvent[] {
  const trace = (r.eventos ?? []).map(fromEngineEvent).filter((e): e is SceneEvent => e !== null);
  if (!haySolucion(r) || !r.validacion?.valida) return [...trace, { type: 'restaurar' }];
  const assignment = Object.entries(r.distribucion!).map(([id, t]) => [Number(id), t] as const);
  const moved = (r.cambios ?? []).filter((c) => c.tipo === 'CAMBIA').map((c) => c.invitadoId);
  const final: SceneEvent[] = isReorganization
    ? [{ type: 'nueva-distribucion', assignment }, { type: 'reubicados', guestIds: moved }]
    : [{ type: 'distribucion-inicial', assignment }];
  return [...trace, { type: 'solucion' }, ...final];
}
