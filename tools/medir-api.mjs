// Mide tiempos reales de la API Java (debe estar encendida en el puerto 8080).
// Uso: node tools/medir-api.mjs [repeticiones] > docs/evidence/performance/api-AAAA-MM-DD.txt
// No usa números aleatorios: siempre la misma configuración (boda inicial + Cristina).
const BASE = process.env.API ?? 'http://localhost:8080/api';
const N = Number(process.argv[2] ?? 30);

async function post(path, body) {
  const t0 = performance.now();
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const json = await r.json();
  return { ms: performance.now() - t0, status: r.status, json };
}

function resumen(nombre, xs, extra) {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p) => s[Math.min(s.length - 1, Math.floor(s.length * p))];
  const media = s.reduce((a, b) => a + b, 0) / s.length;
  console.log(`${nombre.padEnd(34)} n=${s.length}  mín=${s[0].toFixed(1)}  mediana=${q(0.5).toFixed(1)}  media=${media.toFixed(1)}  p95=${q(0.95).toFixed(1)}  máx=${s.at(-1).toFixed(1)} ms  ${extra}`);
}

const sample = await (await fetch(BASE + '/seating/sample')).json();
const salud = await (await fetch(BASE + '/health')).json();
console.log(`Fecha: ${new Date().toISOString()}  Motor: ${salud.motor} ${salud.version}  Node ${process.version}  repeticiones=${N}`);
console.log('Tiempos de ida y vuelta HTTP (cliente Node en la misma máquina), en ms. «motor» = metricas.milisegundos de Java.\n');

const cristina = structuredClone(sample);
const idC = Math.max(...sample.invitados.map((i) => i.id)) + 1;
cristina.invitados.push({ id: idC, nombre: 'Cristina', esMenor: false });
for (const b of [0, 1, 2]) cristina.conflictos.push({ a: idC, b, gravedad: 'NORMAL', motivo: 'medición' });
cristina.uniones.push({ a: idC, b: 35, tipo: 'FAMILIA', motivo: 'medición' });
cristina.reglasUbicacion.push({ invitado: idC, modo: 'EVITAR', zona: 'CERCA_NOVIOS', motivo: 'medición' });

// Calentamiento (JIT): 5 llamadas descartadas, declaradas aquí.
for (let i = 0; i < 5; i++) await post('/seating/solve', { configuracion: sample, estrategia: 'OPTIMIZADO' });
console.log('Calentamiento: 5 llamadas a /seating/solve descartadas.\n');

const casos = [
  ['solve OPTIMIZADO (40 invitados)', () => post('/seating/solve', { configuracion: sample, estrategia: 'OPTIMIZADO' })],
  ['solve BASICO (40 invitados)', () => post('/seating/solve', { configuracion: sample, estrategia: 'BASICO' })],
];
let anterior = null;
for (const [nombre, f] of casos) {
  const ms = [], motor = [];
  let r;
  for (let i = 0; i < N; i++) {
    r = await f();
    ms.push(r.ms);
    motor.push(r.json.metricas?.milisegundos ?? NaN);
  }
  if (!anterior && r.json.distribucion) anterior = r.json.distribucion;
  resumen(nombre, ms, `estado=${r.json.estado} llamadas=${r.json.metricas?.llamadasRecursivas} motor(mediana)=${[...motor].sort((a, b) => a - b)[Math.floor(N / 2)]} ms`);
}
{
  const ms = [];
  let r;
  for (let i = 0; i < N; i++) {
    r = await post('/seating/reorganize', { configuracion: cristina, distribucionAnterior: anterior });
    ms.push(r.ms);
  }
  resumen('reorganize + Cristina', ms, `estado=${r.json.estado} movimientos=${r.json.movimientos} llamadas=${r.json.metricas?.llamadasRecursivas}`);
}
{
  const r = await post('/seating/solve', { configuracion: sample, estrategia: 'OPTIMIZADO', limites: { maxEventos: 20000 } });
  const bytes = JSON.stringify(r.json).length;
  console.log(`\nTamaño de la respuesta con traza completa (${r.json.eventos?.length} eventos): ${(bytes / 1024).toFixed(1)} KiB`);
}
