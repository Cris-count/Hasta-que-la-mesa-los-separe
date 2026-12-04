import { CodeAnchor, TemplateId } from './edu-types';

/**
 * Moldes Java educativos (no son programas completos).
 * Cada paso de la traza indica un «ancla»; aquí se traduce a líneas.
 */
export interface CodeTemplate {
  readonly id: TemplateId | 'cuenta';
  readonly title: string;
  readonly lines: readonly string[];
  /** Ancla → líneas (desde 1) que se resaltan. */
  readonly anchors: Partial<Record<CodeAnchor | RecursionAnchor, readonly number[]>>;
  /** Explicación de cada línea, en el mismo orden. */
  readonly notes: readonly string[];
  /** Número de línea real de lines[0] (código Java real); 1 en los moldes educativos. */
  readonly firstLine?: number;
  /** Archivo real del que se copió el código (si no es un molde). */
  readonly file?: string;
}

export type RecursionAnchor = 'r-firma' | 'r-if' | 'r-return' | 'r-print' | 'r-call' | 'r-end';

export const TEMPLATE_TODAS: CodeTemplate = {
  id: 'todas',
  title: 'Recorrido que enumera todas las soluciones',
  lines: [
    'static void backtracking(int pos, int[] sol,',
    '                         int[] ocupacion) {',
    '    if (pos == sol.length) {',
    '        imprimirSolucion(sol);',
    '        return;',
    '    }',
    '    for (int mesa = 0; mesa < ocupacion.length; mesa++) {',
    '        if (esValida(pos, mesa, sol, ocupacion)) {',
    '            sol[pos] = mesa;',
    '            ocupacion[mesa]++;',
    '            backtracking(pos + 1, sol, ocupacion);',
    '            ocupacion[mesa]--;',
    '            sol[pos] = -1;',
    '        }',
    '    }',
    '}',
  ],
  anchors: {
    firma: [1, 2],
    'caso-base': [3],
    imprimir: [3, 4],
    'retorno-base': [5],
    for: [7],
    'es-valida': [8],
    'asignar-sol': [9, 10],
    llamada: [11],
    deshacer: [12, 13],
    'fin-for': [15, 16],
  },
  notes: [
    'Firma: pos es el invitado actual; sol y ocupacion son arreglos compartidos por todas las llamadas.',
    'ocupacion[m] cuenta cuántas personas hay en la mesa m.',
    'Caso base: si pos llegó al largo de sol, todos tienen mesa.',
    'Se registra la solución completa.',
    'Se vuelve a la llamada anterior para seguir buscando otras soluciones.',
    '',
    'Opciones: se prueban las mesas en orden, desde la 0.',
    'Restricciones: solo se continúa si la mesa es válida para el invitado pos.',
    'Se anota la decisión: el invitado pos va a la mesa elegida.',
    'La mesa tiene una persona más.',
    'Llamada recursiva: se decide el siguiente invitado.',
    'Al volver, se libera el puesto…',
    '…y la casilla vuelve a -1 para probar la siguiente mesa.',
    '',
    'Fin del for: ya se probaron todas las mesas para este invitado.',
    'La llamada termina y devuelve el control a la anterior.',
  ],
};

export const TEMPLATE_PRIMERA: CodeTemplate = {
  id: 'primera',
  title: 'Variante que se detiene en la primera solución',
  lines: [
    'static boolean backtracking(int pos, int[] sol, int[] ocupacion) {',
    '    if (pos == sol.length) {',
    '        return true;            // caso base: todos tienen mesa',
    '    }',
    '    for (int mesa = 0; mesa < ocupacion.length; mesa++) {',
    '        if (esValida(pos, mesa, sol, ocupacion)) {',
    '            sol[pos] = mesa;',
    '            ocupacion[mesa]++;',
    '            if (backtracking(pos + 1, sol, ocupacion)) {',
    '                return true;    // se conserva la solución',
    '            }',
    '            ocupacion[mesa]--;  // retroceso: deshacer',
    '            sol[pos] = -1;',
    '        }',
    '    }',
    '    return false;               // ninguna mesa sirve',
    '}',
  ],
  anchors: {
    firma: [1],
    'caso-base': [2, 3],
    for: [5],
    'es-valida': [6],
    'asignar-sol': [7, 8],
    llamada: [9],
    exito: [9, 10],
    deshacer: [12, 13],
    'fin-for': [16],
  },
  notes: [
    'Devuelve true si logró sentar desde pos hasta el final.',
    'Caso base: pos == sol.length.',
    'Avisa a la llamada anterior que ya hay solución.',
    '',
    'Opciones: mesas 0, 1, 2… en orden.',
    'Restricciones: capacidad, incompatibilidades, distancia y uniones (ver esValida).',
    'Decisión: sol[pos] guarda el índice de la mesa (desde 0).',
    'Se ocupa un puesto.',
    'Se intenta sentar al siguiente invitado con esta decisión.',
    'Si lo logró, se propaga el éxito sin deshacer nada.',
    '',
    'Si falló, se libera el puesto: esto es el retroceso.',
    'La casilla vuelve a -1 y el for prueba la siguiente mesa.',
    '',
    '',
    'Ninguna mesa sirvió: la llamada anterior tendrá que cambiar su decisión.',
    '',
  ],
};

export const TEMPLATE_CUENTA: CodeTemplate = {
  id: 'cuenta',
  title: 'Recursividad desde cero',
  lines: [
    'static void cuenta(int n) {',
    '    if (n == 0) {',
    '        return;',
    '    }',
    '',
    '    System.out.println(n);',
    '    cuenta(n - 1);',
    '}',
  ],
  anchors: { 'r-firma': [1], 'r-if': [2], 'r-return': [3], 'r-print': [6], 'r-call': [7], 'r-end': [8] },
  notes: [
    'Cada llamada recibe su propia copia de n (variable local).',
    'Caso base: la condición que detiene la recursividad.',
    'Sin el caso base, el método se llamaría para siempre.',
    '',
    '',
    'Trabajo de esta llamada: imprimir su n.',
    'Llamada recursiva con un problema más pequeño (n - 1).',
    'Al terminar, se regresa a quien hizo la llamada.',
  ],
};

export const TEMPLATES: Record<TemplateId, CodeTemplate> = { todas: TEMPLATE_TODAS, primera: TEMPLATE_PRIMERA };

export function linesFor(t: CodeTemplate, anchor: CodeAnchor | RecursionAnchor): readonly number[] {
  return t.anchors[anchor] ?? (anchor === 'poda' ? t.anchors['es-valida'] : anchor === 'evaluar' ? t.anchors['for'] : undefined) ?? [];
}
