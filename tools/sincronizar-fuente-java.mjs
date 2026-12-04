// Copia el código Java REAL del motor al frontend, con sus números de línea.
//
//   node tools/sincronizar-fuente-java.mjs
//
// Genera src/app/features/lab/model/java-fuente.generated.ts. Las «marcas»
// (caso base, for, esValida, elegir…) se localizan buscando el texto real de
// cada línea; si una no aparece, el script falla en lugar de inventar un número.
// La prueba JUnit FuenteSincronizadaTest compara el SHA-256 de cada archivo
// .java con el que quedó registrado aquí: si el código cambia sin regenerar,
// la prueba falla.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = join(raiz, 'backend/motor/src/main/java/co/hastaquelamesa/motor/busqueda');
const salida = join(raiz, 'src/app/features/lab/model/java-fuente.generated.ts');

function leer(nombre) {
  const texto = readFileSync(join(base, nombre), 'utf8').replace(/\r\n/g, '\n');
  return { nombre, texto, lineas: texto.split('\n'), sha: createHash('sha256').update(readFileSync(join(base, nombre))).digest('hex') };
}

/** Método completo: desde la línea que contiene `firma` hasta la llave que lo cierra. */
function metodo(archivo, firma) {
  const i = archivo.lineas.findIndex((l) => l.includes(firma));
  if (i < 0) throw new Error(`${archivo.nombre}: no se encontró «${firma}»`);
  let prof = 0;
  for (let j = i; j < archivo.lineas.length; j++) {
    for (const ch of archivo.lineas[j]) {
      if (ch === '{') prof++;
      if (ch === '}') prof--;
    }
    if (prof === 0 && j > i) return { inicio: i + 1, lineas: archivo.lineas.slice(i, j + 1) };
  }
  throw new Error(`${archivo.nombre}: método sin cierre`);
}

/** Número de línea REAL (en el archivo) de la primera línea del método que contiene `texto`. */
function linea(archivo, m, texto, desde = 0) {
  const k = m.lineas.findIndex((l, idx) => idx >= desde && l.includes(texto));
  if (k < 0) throw new Error(`${archivo.nombre}: no se encontró la marca «${texto}»`);
  return m.inicio + k;
}

function rango(a, b) {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

const basico = leer('BacktrackingBasico.java');
const motor = leer('MotorBacktracking.java');
const restr = leer('Restricciones.java');

const bt = metodo(basico, 'private boolean backtracking(int pos)');
const bv = metodo(basico, 'private boolean esValida(int pos, int mesa)');
const L = (t, d) => linea(basico, bt, t, d);
const basicoMarcas = {
  firma: [L('private boolean backtracking')],
  'caso-base': [L('// caso base'), L('traza.solucion'), L('return true;')],
  for: [L('// opciones')],
  'es-valida': [L('// restricciones')],
  poda: [L('// restricciones'), L('// poda'), L('traza.poda')],
  'asignar-sol': rango(L('// elegir'), L('traza.asignacion')),
  llamada: [L('// llamada recursiva')],
  exito: [L('// llamada recursiva'), L('traza.retorno'), L('return true;', L('traza.retorno') - bt.inicio)],
  deshacer: rango(L('// deshacer'), L('traza.deshacer')),
  'fin-for': [L('// ninguna mesa sirvió'), L('return false;', L('// ninguna mesa sirvió') - bt.inicio)],
};

const mt = metodo(motor, 'private boolean backtracking(int pos, long padre)');
const M = (t, d) => linea(motor, mt, t, d);
const motorMarcas = {
  firma: [M('private boolean backtracking')],
  'caso-base': [M('if (pos == p.n)'), M('mejor = mesaDe.clone()')],
  for: [M('for (int k = 0; k < p.m; k++)'), M('int mesa = mesaCandidata(g, k);')],
  evaluar: [M('int mesa = mesaCandidata(g, k);'), M('met.opcionesEvaluadas++;')],
  'es-valida': [M('Rechazo rechazo = restricciones.esValida')],
  poda: [M('Rechazo rechazo = restricciones.esValida'), M('if (rechazo != null) {'), M('continue;')],
  'asignar-sol': rango(M('sol[pos] = mesa;'), M('met.asignaciones++;')),
  llamada: [M('if (backtracking(pos + 1, nodo))')],
  exito: [M('if (backtracking(pos + 1, nodo))'), M('return true;', M('if (backtracking(pos + 1, nodo))') - mt.inicio)],
  deshacer: rango(M('costo -= costoOpcion;'), M('met.retrocesos++;')),
  'fin-for': [M('// Ninguna mesa sirvió'), M('return false;', M('// Ninguna mesa sirvió') - mt.inicio)],
};

const rv = metodo(restr, 'public Rechazo esValida(');
const R = (t) => linea(restr, rv, t);
const restriccionesMarcas = {
  ubicacion: rango(R('if (!p.permitida[g][mesa])'), R('if (!p.permitida[g][mesa])') + 1),
  capacidad: rango(R('if (ocupacion[mesa] >= p.capacidad[mesa])'), R('if (ocupacion[mesa] >= p.capacidad[mesa])') + 1),
  recorrido: rango(R('for (int h = 0; h < p.n; h++)'), R('int c = p.conflictos[g][h];')),
  incompatibilidad: rango(R('if (c > 0 && t == mesa)'), R('if (c > 0 && t == mesa)') + 1),
  vecindad: rango(R('if (c == 2 && p.mesasVecinas[mesa][t])'), R('if (c == 2 && p.mesasVecinas[mesa][t])') + 1),
  union: rango(R('if (p.juntos[g][h] && t != mesa)'), R('if (p.juntos[g][h] && t != mesa)') + 1),
  'union-anticipada': rango(R('int grupo = p.componente[g];'), R('if (mesaDe[g] < 0 && ocupacion[mesa] + necesarios') + 1),
};
const V = (t) => linea(basico, bv, t);
const basicoValidaMarcas = {
  capacidad: [V('// capacidad')],
  ubicacion: [V('// ubicación')],
  recorrido: [V('// ya sentados'), V('int c = p.conflictos[pos][otro];')],
  incompatibilidad: [V('// incompatibilidad')],
  vecindad: [V('// conflicto grave en mesa vecina')],
  union: [V('// unión obligatoria')],
};

const bloque = (archivo, m, marcas) => ({
  archivo: `backend/motor/src/main/java/co/hastaquelamesa/motor/busqueda/${archivo.nombre}`,
  inicio: m.inicio,
  lineas: m.lineas,
  marcas,
});

const datos = {
  basico: bloque(basico, bt, basicoMarcas),
  basicoValida: bloque(basico, bv, basicoValidaMarcas),
  motor: bloque(motor, mt, motorMarcas),
  restricciones: bloque(restr, rv, restriccionesMarcas),
};

const ts = `// ARCHIVO GENERADO por tools/sincronizar-fuente-java.mjs. No editar a mano.
// Copia literal de los métodos del motor Java con sus números de línea reales.
// SHA-256 de los archivos copiados (los comprueba FuenteSincronizadaTest.java):
//   BacktrackingBasico.java ${basico.sha}
//   MotorBacktracking.java ${motor.sha}
//   Restricciones.java ${restr.sha}

export interface JavaBloque {
  readonly archivo: string;
  /** Número de línea real (en el archivo) de lineas[0]. */
  readonly inicio: number;
  readonly lineas: readonly string[];
  /** Marca semántica → números de línea reales. */
  readonly marcas: Readonly<Record<string, readonly number[]>>;
}

export const JAVA_FUENTE: Readonly<Record<'basico' | 'basicoValida' | 'motor' | 'restricciones', JavaBloque>> = ${JSON.stringify(datos, null, 2)};
`;
writeFileSync(salida, ts, 'utf8');
console.log(`Generado ${salida}`);
for (const [k, b] of Object.entries(datos)) console.log(`  ${k}: ${b.archivo.split('/').pop()} líneas ${b.inicio}–${b.inicio + b.lineas.length - 1}`);
