import { GuestAppearance } from '../../core/models';
import { GUESTS } from '../../data/guests/guests.data';
import { SURPRISE_GUESTS } from '../../data/demonstration-scenarios/surprise-guests.data';
import { IconName } from '../../shared/components/icon/icons';
import { EduGuest, StepKind } from './model/edu-types';

/** Presentación de cada tipo de paso: icono + texto + color (nunca solo color). */
export const KIND_META: Record<StepKind, { label: string; icon: IconName; tone: string }> = {
  inicio: { label: 'Inicio', icon: 'demostracion', tone: 'neutro' },
  evaluar: { label: 'Mesa evaluada', icon: 'mesa', tone: 'eleccion' },
  llamada: { label: 'Llamada', icon: 'pila', tone: 'eleccion' },
  eleccion: { label: 'Elección válida', icon: 'eleccion', tone: 'eleccion' },
  poda: { label: 'Poda', icon: 'poda', tone: 'conflicto' },
  asignacion: { label: 'Asignación', icon: 'valido', tone: 'valido' },
  solucion: { label: 'Solución', icon: 'anillos', tone: 'solucion' },
  'retorno-exito': { label: 'Retorno con éxito', icon: 'valido', tone: 'valido' },
  retorno: { label: 'Retorno', icon: 'flecha-izquierda', tone: 'neutro' },
  'sin-opciones': { label: 'Sin opciones', icon: 'grave', tone: 'retroceso' },
  retroceso: { label: 'Retroceso', icon: 'retroceso', tone: 'retroceso' },
  deshacer: { label: 'Deshacer', icon: 'reiniciar', tone: 'neutro' },
  fin: { label: 'Fin', icon: 'sello', tone: 'neutro' },
};

const byId = new Map(GUESTS.map((g) => [g.id, g]));

export function appearanceOf(g: EduGuest): GuestAppearance {
  if (g.guestId !== null) return byId.get(g.guestId)!.appearance;
  return SURPRISE_GUESTS.find((s) => s.key === g.surpriseKey)!.appearance;
}

export function solLiteral(sol: readonly number[]): string {
  return `int[] sol = {${sol.join(', ')}};`;
}
