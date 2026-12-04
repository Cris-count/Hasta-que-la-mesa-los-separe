import { EduConflict, EduGuest, EduScenario, EduTable, EduUnion } from './edu-types';

/**
 * Escenarios educativos del laboratorio «El algoritmo al rescate».
 *
 * Son casos REDUCIDOS del universo de 40 invitados. Cada escenario declara qué
 * restricciones del caso completo utiliza. Los guiones (`script`) son
 * secuencias predefinidas: `buildTrace` las verifica paso a paso y la prueba
 * `scenarios.spec.ts` comprueba que coinciden exactamente con el recorrido en
 * profundidad que haría la plantilla Java mostrada (mesas en orden 0, 1, 2…).
 * Detalle completo en docs/EDUCATIONAL_SCENARIOS.md.
 */

const g = (pos: number, key: string, name: string, guestId: number | null, surpriseKey?: string): EduGuest => ({
  pos,
  key,
  name,
  guestId,
  ...(surpriseKey ? { surpriseKey } : {}),
});

const ROBERTO = (pos: number) => g(pos, 'roberto', 'Roberto', 0);
const PATRICIA = (pos: number) => g(pos, 'patricia', 'Patricia', 1);
const MARCELA = (pos: number) => g(pos, 'marcela', 'Marcela', 2);
const FERNANDO = (pos: number) => g(pos, 'fernando', 'Fernando', 3);
const JULIANA = (pos: number) => g(pos, 'juliana', 'Juliana', 30);
const ALEJANDRA = (pos: number) => g(pos, 'alejandra', 'Alejandra', 35);
const CRISTINA = (pos: number) => g(pos, 'cristina', 'Cristina', null, 'cristina');

/** Tres mesas en fila: la 1 es vecina de la 2 y la 2 de la 3. */
const TRES_MESAS: readonly EduTable[] = [
  { index: 0, capacity: 3, neighbors: [1] },
  { index: 1, capacity: 2, neighbors: [0, 2] },
  { index: 2, capacity: 2, neighbors: [1] },
];

const CONFLICTOS_PRINCIPALES: readonly EduConflict[] = [
  { a: 'roberto', b: 'patricia', severity: 'grave', reason: 'Divorcio conflictivo' },
  { a: 'patricia', b: 'marcela', severity: 'normal', reason: 'Traición entre amigas' },
  { a: 'roberto', b: 'fernando', severity: 'normal', reason: 'Rivalidad personal' },
  { a: 'juliana', b: 'alejandra', severity: 'normal', reason: 'Juntas intentan acercarse al novio' },
];

const UNIONES_PRINCIPALES: readonly EduUnion[] = [
  { a: 'roberto', b: 'marcela', reason: 'Roberto llega con su nueva esposa' },
  { a: 'patricia', b: 'fernando', reason: 'Patricia llega con su nueva pareja' },
];

/** Nivel 2: elegir entre opciones, sin restricciones. Enumera todas las soluciones. */
export const NIVEL_2: EduScenario = {
  id: 'nivel-2',
  title: 'Tres invitados, dos mesas, ninguna regla',
  template: 'todas',
  guests: [ROBERTO(0), MARCELA(1), FERNANDO(2)],
  tables: [
    { index: 0, capacity: 3, neighbors: [] },
    { index: 1, capacity: 3, neighbors: [] },
  ],
  conflicts: [],
  unions: [],
  zones: [],
  rules: [],
  declared: ['Ninguna: este nivel ignora a propósito todos los conflictos para mostrar el árbol completo.'],
  script: [
    { t: 'asignar', mesa: 0 },
    { t: 'asignar', mesa: 0 },
    { t: 'asignar', mesa: 0 },
    { t: 'base' },
    { t: 'deshacer' },
    { t: 'asignar', mesa: 1 },
    { t: 'base' },
    { t: 'deshacer' },
    { t: 'fin' },
    { t: 'deshacer' },
    { t: 'asignar', mesa: 1 },
    { t: 'asignar', mesa: 0 },
    { t: 'base' },
    { t: 'deshacer' },
    { t: 'asignar', mesa: 1 },
    { t: 'base' },
    { t: 'deshacer' },
    { t: 'fin' },
    { t: 'deshacer' },
    { t: 'fin' },
    { t: 'deshacer' },
    { t: 'asignar', mesa: 1 },
    { t: 'asignar', mesa: 0 },
    { t: 'asignar', mesa: 0 },
    { t: 'base' },
    { t: 'deshacer' },
    { t: 'asignar', mesa: 1 },
    { t: 'base' },
    { t: 'deshacer' },
    { t: 'fin' },
    { t: 'deshacer' },
    { t: 'asignar', mesa: 1 },
    { t: 'asignar', mesa: 0 },
    { t: 'base' },
    { t: 'deshacer' },
    { t: 'asignar', mesa: 1 },
    { t: 'base' },
    { t: 'deshacer' },
    { t: 'fin' },
    { t: 'deshacer' },
    { t: 'fin' },
    { t: 'deshacer' },
    { t: 'fin' },
  ],
};

/** Nivel 3: capacidad e incompatibilidad; las podas evitan ramas sin retroceder. */
export const NIVEL_3: EduScenario = {
  id: 'nivel-3',
  title: 'Cuatro invitados, dos mesas de dos puestos',
  template: 'primera',
  guests: [ROBERTO(0), PATRICIA(1), MARCELA(2), FERNANDO(3)],
  tables: [
    { index: 0, capacity: 2, neighbors: [] },
    { index: 1, capacity: 2, neighbors: [] },
  ],
  conflicts: [
    { a: 'roberto', b: 'patricia', severity: 'normal', reason: 'Divorcio conflictivo' },
    { a: 'patricia', b: 'marcela', severity: 'normal', reason: 'Traición entre amigas' },
    { a: 'roberto', b: 'fernando', severity: 'normal', reason: 'Rivalidad personal' },
  ],
  unions: [],
  zones: [],
  rules: ['capacidad', 'incompatibilidad'],
  declared: [
    'Capacidad: dos puestos por mesa (reducida para el ejemplo).',
    'Incompatibilidades del caso: Roberto–Patricia, Patricia–Marcela y Roberto–Fernando.',
    'Roberto–Patricia es grave en el caso completo; aquí solo se usa como incompatibilidad (la distancia entre mesas llega en el nivel 4).',
    'No se usan uniones obligatorias ni zonas.',
  ],
  script: [
    { t: 'asignar', mesa: 0 },
    { t: 'poda', mesa: 0, regla: 'incompatibilidad', con: 'roberto' },
    { t: 'asignar', mesa: 1 },
    { t: 'asignar', mesa: 0 },
    { t: 'poda', mesa: 0, regla: 'capacidad' },
    { t: 'asignar', mesa: 1 },
    { t: 'base' },
  ],
};

/** Nivel 4: caso educativo principal. Obliga a deshacer una asignación válida. */
export const NIVEL_4: EduScenario = {
  id: 'nivel-4',
  title: 'Caso principal: seis invitados y tres mesas',
  template: 'primera',
  guests: [ROBERTO(0), MARCELA(1), FERNANDO(2), PATRICIA(3), ALEJANDRA(4), JULIANA(5)],
  tables: TRES_MESAS,
  conflicts: CONFLICTOS_PRINCIPALES,
  unions: UNIONES_PRINCIPALES,
  zones: [],
  rules: ['capacidad', 'incompatibilidad', 'distancia', 'union'],
  declared: [
    'Capacidades reducidas: mesa 1 con 3 puestos, mesas 2 y 3 con 2 (7 puestos para 6 personas).',
    'Vecindad reducida: la mesa 1 es vecina de la 2 y la 2 de la 3.',
    'Conflicto grave Roberto–Patricia (ni misma mesa ni mesas vecinas).',
    'Incompatibilidades Patricia–Marcela, Roberto–Fernando y Juliana–Alejandra.',
    'Uniones obligatorias Roberto–Marcela y Patricia–Fernando.',
    'No se usan zonas especiales ni el resto de los 40 invitados.',
  ],
  script: [
    { t: 'asignar', mesa: 0 },
    { t: 'asignar', mesa: 0 },
    { t: 'poda', mesa: 0, regla: 'incompatibilidad', con: 'roberto' },
    { t: 'asignar', mesa: 1 },
    { t: 'poda', mesa: 0, regla: 'incompatibilidad', con: 'roberto' },
    { t: 'poda', mesa: 1, regla: 'distancia', con: 'roberto' },
    { t: 'poda', mesa: 2, regla: 'union', con: 'fernando' },
    { t: 'fin' },
    { t: 'deshacer' },
    { t: 'asignar', mesa: 2 },
    { t: 'poda', mesa: 0, regla: 'incompatibilidad', con: 'roberto' },
    { t: 'poda', mesa: 1, regla: 'distancia', con: 'roberto' },
    { t: 'asignar', mesa: 2 },
    { t: 'asignar', mesa: 0 },
    { t: 'poda', mesa: 0, regla: 'capacidad' },
    { t: 'asignar', mesa: 1 },
    { t: 'base' },
  ],
};

/** Nivel 5: llega Cristina. La búsqueda continúa desde la distribución del nivel 4. */
export const NIVEL_5: EduScenario = {
  ...NIVEL_4,
  id: 'nivel-5',
  title: 'Llega Cristina: el invitado inesperado',
  guests: [...NIVEL_4.guests, CRISTINA(6)],
  conflicts: [
    ...CONFLICTOS_PRINCIPALES,
    { a: 'cristina', b: 'roberto', severity: 'normal', reason: 'Antigua amante de Roberto' },
    { a: 'cristina', b: 'patricia', severity: 'normal', reason: 'Patricia sabe quién es' },
    { a: 'cristina', b: 'marcela', severity: 'normal', reason: 'Marcela tampoco la quiere cerca' },
  ],
  unions: [...UNIONES_PRINCIPALES, { a: 'cristina', b: 'alejandra', reason: 'Alejandra es su única conocida' }],
  declared: [
    ...NIVEL_4.declared.slice(0, 5),
    'Cristina (escenario sorpresa de ejemplo): incompatible con Roberto, Patricia y Marcela; debe sentarse con Alejandra.',
    'Su restricción de zona del escenario completo no se usa en este caso reducido.',
  ],
  script: [
    { t: 'asignar', mesa: 0 },
    { t: 'asignar', mesa: 0 },
    { t: 'poda', mesa: 0, regla: 'incompatibilidad', con: 'roberto' },
    { t: 'asignar', mesa: 1 },
    { t: 'poda', mesa: 0, regla: 'incompatibilidad', con: 'roberto' },
    { t: 'poda', mesa: 1, regla: 'distancia', con: 'roberto' },
    { t: 'poda', mesa: 2, regla: 'union', con: 'fernando' },
    { t: 'fin' },
    { t: 'deshacer' },
    { t: 'asignar', mesa: 2 },
    { t: 'poda', mesa: 0, regla: 'incompatibilidad', con: 'roberto' },
    { t: 'poda', mesa: 1, regla: 'distancia', con: 'roberto' },
    { t: 'asignar', mesa: 2 },
    { t: 'asignar', mesa: 0 },
    { t: 'poda', mesa: 0, regla: 'capacidad' },
    { t: 'asignar', mesa: 1 },
    { t: 'poda', mesa: 0, regla: 'capacidad' },
    { t: 'poda', mesa: 1, regla: 'union', con: 'alejandra' },
    { t: 'poda', mesa: 2, regla: 'capacidad' },
    { t: 'fin' },
    { t: 'deshacer' },
    { t: 'poda', mesa: 2, regla: 'capacidad' },
    { t: 'fin' },
    { t: 'deshacer' },
    { t: 'asignar', mesa: 1 },
    { t: 'asignar', mesa: 0 },
    { t: 'poda', mesa: 0, regla: 'capacidad' },
    { t: 'asignar', mesa: 1 },
    { t: 'base' },
  ],
};

export const SCENARIOS: readonly EduScenario[] = [NIVEL_2, NIVEL_3, NIVEL_4, NIVEL_5];
