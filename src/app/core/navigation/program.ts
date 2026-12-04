/**
 * Programa de la velada: estructura narrativa de tres actos.
 * Fuente única para la navegación, el menú «Programa» y las rutas.
 */

export type ActNumber = 0 | 1 | 2 | 3;
export type ScreenStatus = 'disponible' | 'en-preparacion';

export interface ProgramScreen {
  readonly path: string;
  readonly title: string;
  readonly summary: string;
  readonly act: ActNumber;
  readonly status: ScreenStatus;
  /** Fase del plan en la que se construye. */
  readonly phase: number;
  /** Qué incluirá (se muestra en la página de preparación). */
  readonly includes: readonly string[];
}

export interface Act {
  readonly number: ActNumber;
  readonly numeral: string;
  readonly title: string;
  readonly tagline: string;
}

export const ACTS: readonly Act[] = [
  { number: 1, numeral: 'I', title: 'La boda perfecta', tagline: 'Los novios, la historia y una lista de invitados que da miedo.' },
  { number: 2, numeral: 'II', title: 'La familia imposible', tagline: 'Las reglas, las restricciones y la idea detrás del backtracking.' },
  { number: 3, numeral: 'III', title: 'Que comience el caos', tagline: 'El salón, los invitados inesperados y la reorganización.' },
];

export const PROGRAM: readonly ProgramScreen[] = [
  {
    path: '', title: 'Portada', act: 0, status: 'disponible', phase: 2,
    summary: 'La invitación que esconde una comedia familiar.',
    includes: [],
  },
  {
    path: 'historia', title: 'Historia del problema', act: 1, status: 'disponible', phase: 3,
    summary: 'Cómo una boda se convierte en un problema de restricciones.',
    includes: ['Narrativa visual en cinco escenas', 'Presentación de Valentina y Sebastián', 'Por qué hace falta retroceder'],
  },
  {
    path: 'familia', title: 'La familia imposible', act: 1, status: 'disponible', phase: 3,
    summary: 'Galería de los 40 invitados con sus expedientes.',
    includes: ['Retratos de los 40 invitados', 'Buscador y filtros por familia, parentesco y conflictividad', 'Expediente detallado de cada personaje'],
  },
  {
    path: 'relaciones', title: 'Mapa de relaciones', act: 1, status: 'disponible', phase: 3,
    summary: 'Quién no soporta a quién, en un grafo navegable.',
    includes: ['Un nodo por invitado', 'Uniones, incompatibilidades y conflictos graves', 'Zoom, desplazamiento y foco por personaje'],
  },
  {
    path: 'reglas', title: 'Las reglas de la boda', act: 2, status: 'disponible', phase: 4,
    summary: 'Capacidad, conflictos, uniones, menores y ubicaciones.',
    includes: ['Mesa disponible frente a mesa llena', 'Conflicto normal frente a grave', 'Menores con sus responsables'],
  },
  {
    path: 'aprende', title: 'El algoritmo al rescate', act: 2, status: 'disponible', phase: 4,
    summary: 'Cinco niveles: de la recursividad al invitado inesperado.',
    includes: ['Árbol de decisiones paso a paso', 'Arreglo sol[] y variable pos', 'Pila de llamadas y código Java resaltado'],
  },
  {
    path: 'salon', title: 'El salón', act: 3, status: 'disponible', phase: 5,
    summary: 'El salón de fiestas en perspectiva isométrica.',
    includes: ['Ocho mesas redondas y la mesa de los novios', 'Pista de baile, DJ y entrada', 'Mesas e invitados seleccionables'],
  },
  {
    path: 'simulador', title: 'Panel del simulador', act: 3, status: 'disponible', phase: 6,
    summary: 'Invitados, salón, estado del algoritmo e historial.',
    includes: ['Lista de invitados y pendientes', 'Controles de reproducción', 'Formulario «Tenemos un pequeño problema...»'],
  },
  {
    path: 'visualizador', title: 'Visualizador del algoritmo', act: 3, status: 'disponible', phase: 6,
    summary: 'Árbol, pila de llamadas, sol[] y solAnterior[].',
    includes: ['Rama activa y caminos descartados', 'Restricción que provoca cada poda', 'Código Java sincronizado'],
  },
  {
    path: 'resultados', title: '¡Que vivan los novios!', act: 3, status: 'disponible', phase: 7,
    summary: 'Antes y después de la reorganización.',
    includes: ['Invitados reubicados y conflictos resueltos', 'Métricas reportadas por el motor Java', 'Estado «Ni el algoritmo pudo con esta familia»'],
  },
  {
    path: 'detras-del-algoritmo', title: 'Detrás del algoritmo', act: 3, status: 'disponible', phase: 12,
    summary: 'Enunciado, pseudocódigo, complejidad y equipo.',
    includes: ['Representación con arreglos y matrices', 'Prueba de escritorio', 'Complejidad temporal y espacial'],
  },
];

export const DESIGN_SYSTEM_SCREEN: ProgramScreen = {
  path: 'sistema-de-diseno', title: 'Sistema de diseño', act: 0, status: 'disponible', phase: 1,
  summary: 'Colores, tipografía, iconos y componentes de «Romance y caos».',
  includes: [],
};

export function screensOfAct(act: ActNumber): ProgramScreen[] {
  return PROGRAM.filter((s) => s.act === act);
}

export function screenByPath(path: string): ProgramScreen | undefined {
  const clean = path.replace(/^\//, '').split(/[?#]/)[0];
  if (clean === DESIGN_SYSTEM_SCREEN.path) return DESIGN_SYSTEM_SCREEN;
  return PROGRAM.find((s) => s.path === clean);
}
