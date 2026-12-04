import { CodeTemplate } from './code-templates';
import { CodeAnchor } from './edu-types';
import { JAVA_FUENTE, JavaBloque } from './java-fuente.generated';

/**
 * Plantillas con el código Java REAL del motor (copiado por
 * tools/sincronizar-fuente-java.mjs). Los números de línea son los del archivo.
 */

const NOTAS_BASICO: Partial<Record<CodeAnchor, string>> = {
  firma: 'Cada llamada decide la mesa del invitado pos. sol y ocupacion son atributos compartidos por todas las llamadas.',
  'caso-base': 'Caso base: pos == sol.length significa que todos tienen mesa. Se devuelve true y la solución se conserva.',
  for: 'Opciones: se prueban las mesas en orden natural 0, 1, 2…',
  'es-valida': 'Restricciones: esValida revisa capacidad, ubicación y a cada invitado ya sentado (pos menores).',
  poda: 'Poda: la mesa no es válida y NO se hace la llamada recursiva. Se cuenta una poda.',
  'asignar-sol': 'Elegir: se anota la mesa en sol[pos] y se ocupa un puesto. La línea traza.… solo registra el evento.',
  llamada: 'Llamada recursiva: se intenta sentar al invitado siguiente con esta decisión tomada.',
  exito: 'La llamada siguiente devolvió true: se propaga el éxito sin deshacer nada.',
  deshacer: 'Retroceso: la llamada siguiente falló. Se libera el puesto y sol[pos] vuelve a -1 (restauración).',
  'fin-for': 'Ninguna mesa sirvió: esta llamada devuelve false y la anterior tendrá que cambiar su decisión.',
};

const NOTAS_MOTOR: Partial<Record<CodeAnchor, string>> = {
  firma: 'Llamada del motor optimizado: decide la mesa del invitado orden[pos] (orden heurístico).',
  'caso-base': 'Caso base: todos tienen mesa. Se guarda una COPIA de la solución (clone).',
  for: 'Opciones: cada mesa; mesaCandidata puede poner primero la mesa anterior al reorganizar.',
  evaluar: 'Se evalúa una mesa: cuenta como opción evaluada.',
  'es-valida': 'Restricciones.esValida devuelve null si la mesa sirve, o el motivo (Rechazo) si no.',
  poda: 'Poda: se registra la restricción que falló y se continúa con la mesa siguiente, sin llamada recursiva.',
  'asignar-sol': 'Elegir: se actualizan sol, mesaDe, ocupacion, sinMesa y el costo.',
  llamada: 'Llamada recursiva con pos + 1.',
  exito: 'La llamada devolvió true: se propaga hacia arriba.',
  deshacer: 'Deshacer: se restauran exactamente los cinco valores modificados al elegir.',
  'fin-for': 'Ninguna mesa más: la llamada devuelve false (retroceso a la decisión anterior).',
};

function desdeBloque(id: 'primera', title: string, b: JavaBloque, notas: Partial<Record<CodeAnchor, string>>): CodeTemplate {
  const rel = (lines: readonly number[]) => lines.map((n) => n - b.inicio + 1);
  const anchors: Partial<Record<CodeAnchor, readonly number[]>> = {};
  const notes: string[] = b.lineas.map(() => '');
  for (const [k, v] of Object.entries(b.marcas)) {
    anchors[k as CodeAnchor] = rel(v);
    const nota = notas[k as CodeAnchor];
    if (nota && !notes[v[0] - b.inicio]) notes[v[0] - b.inicio] = nota;
  }
  return { id, title, lines: b.lineas, anchors, notes, firstLine: b.inicio, file: b.archivo };
}

export const JAVA_BASICO: CodeTemplate = desdeBloque(
  'primera',
  'BacktrackingBasico.backtracking (estrategia BASICO)',
  JAVA_FUENTE.basico,
  NOTAS_BASICO,
);

export const JAVA_MOTOR: CodeTemplate = desdeBloque(
  'primera',
  'MotorBacktracking.backtracking (estrategia OPTIMIZADO)',
  JAVA_FUENTE.motor,
  NOTAS_MOTOR,
);

/** Fragmento real de un archivo: líneas [desde, hasta] con su número. */
export function fragmento(b: JavaBloque, lineas: readonly number[]): { n: number; texto: string }[] {
  if (!lineas.length) return [];
  const desde = Math.min(...lineas);
  const hasta = Math.max(...lineas);
  return Array.from({ length: hasta - desde + 1 }, (_, i) => ({ n: desde + i, texto: b.lineas[desde + i - b.inicio] }));
}
