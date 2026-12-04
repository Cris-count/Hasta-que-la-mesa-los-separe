import { HallLayout } from './hall-layout';
import { SceneEvent } from './scene-state';

/**
 * DATOS DE DEMOSTRACIÓN. Esta secuencia ilustrativa es independiente del motor Java.
 *
 * Distribución ILUSTRATIVA: llena las mesas en orden de id, sin revisar
 * ninguna restricción. NO es un resultado de backtracking y puede sentar
 * juntas a personas incompatibles (la interfaz lo advierte).
 */
export function illustrativeAssignment(layout: HallLayout, guestIds: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  const ids = [...guestIds].sort((a, b) => a - b);
  let i = 0;
  for (const t of layout.tables) {
    for (let k = 0; k < t.capacity && i < ids.length; k++) out.push([ids[i++], t.index]);
  }
  return out;
}

/**
 * Secuencia escrita a mano para mostrar los estados de mesa que podrá
 * producir una traza del motor. Ilustrativa: no proviene de ninguna búsqueda.
 * Cristina (id de escena 100) llega y se prueban mesas para ella.
 */
export const CRISTINA_SCENE_ID = 100;

export const DEMO_STATE_EVENTS: readonly { readonly event: SceneEvent; readonly caption: string }[] = [
  { event: { type: 'invitado-nuevo', guestId: CRISTINA_SCENE_ID }, caption: 'Cristina queda pendiente de ubicación.' },
  { event: { type: 'mesa-evaluada', guestId: CRISTINA_SCENE_ID, tableIndex: 0 }, caption: 'Se evalúa la mesa 1 para Cristina.' },
  { event: { type: 'poda', guestId: CRISTINA_SCENE_ID, tableIndex: 0, restrictionId: 'conflicto con Roberto' }, caption: 'Poda: en la mesa 1 está Roberto.' },
  { event: { type: 'mesa-evaluada', guestId: CRISTINA_SCENE_ID, tableIndex: 7 }, caption: 'Se evalúa la mesa 8.' },
  { event: { type: 'asignacion-provisional', guestId: CRISTINA_SCENE_ID, tableIndex: 7 }, caption: 'Asignación provisional en la mesa 8: Cristina NO se mueve.' },
  { event: { type: 'retroceso', guestId: CRISTINA_SCENE_ID }, caption: 'Retroceso: se deshace la asignación provisional.' },
  { event: { type: 'restaurar' }, caption: 'Se restaura el estado: la distribución confirmada no cambió.' },
];
