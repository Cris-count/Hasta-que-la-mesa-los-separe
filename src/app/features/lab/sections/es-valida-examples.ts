import { EduScenario, RuleCheck, RuleId } from '../model/edu-types';
import { NIVEL_4, NIVEL_5 } from '../model/scenarios.data';
import { evaluate } from '../model/validator';

export interface ValidaExample {
  readonly rule: RuleId;
  readonly title: string;
  readonly situation: string;
  readonly call: string;
  readonly checks: readonly RuleCheck[];
  readonly when: string;
  readonly illustrative?: boolean;
}

const ex = (
  rule: RuleId,
  title: string,
  situation: string,
  sc: EduScenario,
  sol: number[],
  pos: number,
  mesa: number,
  when: string,
  illustrative = false,
): ValidaExample => {
  const occ = sc.tables.map((t) => sol.filter((m) => m === t.index).length);
  return {
    rule,
    title,
    situation,
    call: `esValida(${pos}, ${mesa}, {${sol.join(', ')}}, {${occ.join(', ')}})`,
    checks: evaluate(sc, sol, occ, pos, mesa),
    when,
    illustrative,
  };
};

/** Escenario ilustrativo para la restricción especial de zona (no se usa en los niveles). */
const CON_ZONA: EduScenario = {
  ...NIVEL_5,
  id: 'ejemplo-zona',
  rules: ['zona'],
  zones: [{ guest: 'cristina', reason: 'en el caso completo no puede sentarse cerca de la mesa principal' }],
  tables: NIVEL_5.tables.map((t) => (t.index === 0 ? { ...t, nearCouple: true } : t)),
};

/**
 * Ejemplos separados por regla. Los resultados NO están escritos a mano:
 * se obtienen llamando al validador educativo con cada situación.
 */
export const ES_VALIDA_EXAMPLES: readonly ValidaExample[] = [
  ex('capacidad', 'Capacidad', 'Mesa 1 con Roberto, Marcela y Alejandra (3 de 3). Juliana prueba la mesa 1.', NIVEL_4, [0, 0, 2, 2, 0, -1], 5, 0,
    'Se evalúa de inmediato: solo depende de ocupacion[mesa].'),
  ex('incompatibilidad', 'Incompatibilidad', 'Roberto y Marcela están en la mesa 1. Fernando prueba la mesa 1.', NIVEL_4, [0, 0, -1, -1, -1, -1], 2, 0,
    'Se evalúa de inmediato contra los invitados ya ubicados (pos menor).'),
  ex('distancia', 'Distancia por conflicto grave', 'Roberto está en la mesa 1. Patricia prueba la mesa 2, vecina de la 1.', NIVEL_4, [0, 0, 2, -1, -1, -1], 3, 1,
    'Se evalúa de inmediato: mira la mesa de cada enemigo grave ya ubicado y sus vecinas.'),
  ex('union', 'Unión obligatoria incumplida', 'Fernando está en la mesa 2. Patricia, que debe sentarse con él, prueba la mesa 3.', NIVEL_4, [0, 0, 1, -1, -1, -1], 3, 2,
    'Se evalúa de inmediato porque la pareja YA tiene mesa.'),
  ex('union', 'Unión pendiente', 'Nadie tiene mesa todavía. Roberto prueba la mesa 1; Marcela, su pareja, aún no está ubicada.', NIVEL_4, [-1, -1, -1, -1, -1, -1], 0, 0,
    'Queda pendiente: NO se descarta la opción por una pareja sin ubicar. Se revisará cuando Marcela elija mesa.'),
  ex('zona', 'Restricción especial de ubicación', 'Ejemplo ilustrativo: la mesa 1 está junto a la mesa principal y Cristina no puede sentarse allí.', CON_ZONA, [-1, -1, -1, -1, -1, -1, -1], 6, 0,
    'Se evalúa de inmediato: solo depende del invitado y de la mesa.', true),
];

// ---------------------------------------------------------------- Tarjeta interactiva (una regla a la vez)

/** Escenario mínimo para «menor y responsable»: Sofía (menor) debe sentarse con Camila. */
const MENORES: EduScenario = {
  id: 'ejemplo-menor',
  title: 'Menor y responsable',
  template: 'primera',
  guests: [
    { pos: 0, key: 'camila', name: 'Camila', guestId: 4 },
    { pos: 1, key: 'sofia', name: 'Sofía', guestId: 14 },
  ],
  tables: [
    { index: 0, capacity: 3, neighbors: [] },
    { index: 1, capacity: 3, neighbors: [] },
  ],
  conflicts: [],
  unions: [{ a: 'camila', b: 'sofia', reason: 'Sofía es menor y está a cargo de Camila' }],
  zones: [],
  rules: ['capacidad', 'union'],
  declared: [],
  script: [],
};

export type CardId = 'capacidad' | 'normal' | 'grave' | 'union' | 'vecindad' | 'ubicacion' | 'menor';

export interface ValidaCard {
  readonly id: CardId;
  readonly label: string;
  readonly explanation: string;
  readonly data: readonly string[];
  /** Marcas de Restricciones.java (OPTIMIZADO) y de BacktrackingBasico.esValida (BASICO). */
  readonly javaOpt: readonly string[];
  readonly javaBasico: readonly string[];
  readonly scenario: EduScenario;
  readonly valid: ValidaExample;
  readonly invalid: ValidaExample;
  readonly reason: string;
  readonly note?: string;
}

const card = (
  id: CardId,
  label: string,
  explanation: string,
  data: string[],
  javaOpt: string[],
  javaBasico: string[],
  sc: EduScenario,
  valid: [string, number[], number, number],
  invalid: [string, number[], number, number],
  reason: string,
  note?: string,
): ValidaCard => ({
  id,
  label,
  explanation,
  data,
  javaOpt,
  javaBasico,
  scenario: sc,
  valid: ex(sc.rules[0], label, valid[0], sc, valid[1], valid[2], valid[3], ''),
  invalid: ex(sc.rules[0], label, invalid[0], sc, invalid[1], invalid[2], invalid[3], ''),
  reason,
  note,
});

/**
 * Las siete reglas de la tarjeta interactiva. Los resultados «válido» e
 * «inválido» se CALCULAN con el validador educativo (no están escritos a mano);
 * el código que se muestra es el Java real del motor.
 */
export const ES_VALIDA_CARDS: readonly ValidaCard[] = [
  card('capacidad', 'Capacidad',
    'Una mesa no puede recibir a más personas que sus puestos. Solo mira ocupacion[mesa]: es la comprobación más barata y va primero.',
    ['ocupacion[mesa]: puestos usados', 'capacidad[mesa]: puestos totales'],
    ['capacidad'], ['capacidad'], NIVEL_4,
    ['Juliana prueba la mesa 2, que tiene sus 2 puestos libres.', [0, 0, 2, 2, 0, -1], 5, 1],
    ['Juliana prueba la mesa 1, que ya tiene 3 de 3.', [0, 0, 2, 2, 0, -1], 5, 0],
    'ocupacion[0] == capacidad[0] (3 de 3): la mesa está llena.'),
  card('normal', 'Incompatibilidad normal',
    'Dos personas en conflicto no comparten mesa. Se compara SOLO con quienes ya están sentados (posiciones menores que pos).',
    ['conflictos[pos][otro] = 1 (normal)', 'sol[otro]: mesa de cada invitado ya ubicado'],
    ['recorrido', 'incompatibilidad'], ['recorrido', 'incompatibilidad'], NIVEL_4,
    ['Fernando prueba la mesa 3, donde no está Roberto.', [0, 0, -1, -1, -1, -1], 2, 2],
    ['Fernando prueba la mesa 1, donde ya está Roberto (rivalidad).', [0, 0, -1, -1, -1, -1], 2, 0],
    'Roberto ya está en la mesa 1 y tiene un conflicto con Fernando.'),
  card('grave', 'Incompatibilidad grave',
    'Un conflicto grave también prohíbe compartir mesa (igual que el normal) y además prohíbe las mesas vecinas.',
    ['conflictos[pos][otro] = 2 (grave)', 'mesasVecinas[mesa][sol[otro]]'],
    ['incompatibilidad', 'vecindad'], ['incompatibilidad', 'vecindad'], NIVEL_4,
    ['Patricia prueba la mesa 3: Roberto está en la 1, que no es vecina.', [0, 0, 2, -1, -1, -1], 3, 2],
    ['Patricia prueba la mesa 1, donde está Roberto (divorcio conflictivo).', [0, 0, 1, -1, -1, -1], 3, 0],
    'Comparten mesa con un conflicto (grave): se rechaza por incompatibilidad antes de mirar la vecindad.'),
  card('union', 'Unión obligatoria',
    'Si el compañero de unión YA tiene mesa, hay que sentarse en esa misma mesa. Si todavía no tiene mesa, la opción NO se descarta: queda pendiente.',
    ['juntos[pos][otro]', 'sol[otro] de la pareja (si ya está sentada)'],
    ['union', 'union-anticipada'], ['union'], NIVEL_4,
    ['Nadie tiene mesa. Roberto prueba la mesa 1; Marcela, su pareja, aún no se ubica.', [-1, -1, -1, -1, -1, -1], 0, 0],
    ['Fernando está en la mesa 2. Patricia, su pareja, prueba la mesa 3.', [0, 0, 1, -1, -1, -1], 3, 2],
    'Patricia debe sentarse con Fernando, que ya está en la mesa 2.',
    'La versión optimizada añade la «unión anticipada»: comprueba que todo el grupo que falta por sentar quepa en la mesa.'),
  card('vecindad', 'Vecindad',
    'Con un conflicto grave, tampoco sirve una mesa VECINA de la mesa del otro. La vecindad es un dato del salón (mesasVecinas).',
    ['mesasVecinas[a][b]: mesas contiguas', 'solo aplica a conflictos graves'],
    ['vecindad'], ['vecindad'], NIVEL_4,
    ['Patricia prueba la mesa 3, que no es vecina de la 1.', [0, 0, 2, -1, -1, -1], 3, 2],
    ['Roberto está en la mesa 1. Patricia prueba la mesa 2, vecina de la 1.', [0, 0, 2, -1, -1, -1], 3, 1],
    'La mesa 2 es vecina de la mesa 1, donde está Roberto (conflicto grave).'),
  card('ubicacion', 'Restricción de ubicación',
    'Algunas personas no pueden estar en una zona (EVITAR) o solo pueden estar en una (SOLO, obligatoria). Solo depende del invitado y de la mesa.',
    ['permitida[pos][mesa], precalculada a partir de las reglas y las zonas'],
    ['ubicacion'], ['ubicacion'], CON_ZONA,
    ['Cristina prueba la mesa 2, que no está junto a los novios.', [-1, -1, -1, -1, -1, -1, -1], 6, 1],
    ['Cristina prueba la mesa 1, junto a la mesa principal.', [-1, -1, -1, -1, -1, -1, -1], 6, 0],
    'La zona de la mesa 1 no está permitida para Cristina (ejemplo ilustrativo).',
    'En la boda, «preferir una zona» se guarda como SOLO: es obligatorio, no una preferencia.'),
  card('menor', 'Menor y responsable',
    'Un menor debe sentarse con su adulto responsable. En el motor es una unión obligatoria de tipo MENOR; además, Java rechaza la entrada si un menor no tiene responsable.',
    ['Unión MENOR: juntos[menor][adulto]', 'ConstructorProblema valida que exista el adulto'],
    ['union'], ['union'], MENORES,
    ['Camila está en la mesa 1. Sofía prueba la mesa 1.', [0, -1], 1, 0],
    ['Camila está en la mesa 1. Sofía prueba la mesa 2.', [0, -1], 1, 1],
    'Sofía es menor y Camila, su responsable, ya está en la mesa 1.'),
];
