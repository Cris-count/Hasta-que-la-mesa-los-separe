// Exporta el universo de la boda (fuente de verdad: src/app/data) al formato
// JSON de la API Java. Uso: node tools/export-wedding.mjs
// Genera:
//   backend/motor/src/test/resources/boda-inicial.json  (pruebas del motor)
//   backend/api/src/main/resources/boda-inicial.json    (ejemplo de la API)
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';

const entry = `
import { GUESTS } from './src/app/data/guests/guests.data';
import { CONFLICTS } from './src/app/data/conflicts/conflicts.data';
import { MANDATORY_UNIONS, PLACEMENT_RULES } from './src/app/data/relationships/relationships.data';
import { TABLES } from './src/app/data/tables/tables.data';
import { SURPRISE_GUESTS } from './src/app/data/demonstration-scenarios/surprise-guests.data';
globalThis.__boda = { GUESTS, CONFLICTS, MANDATORY_UNIONS, PLACEMENT_RULES, TABLES, SURPRISE_GUESTS };
`;
const out = await build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'iife', platform: 'node' });
new Function(out.outputFiles[0].text)();
const d = globalThis.__boda;
const zona = { 'cerca-novios': 'CERCA_NOVIOS', centro: 'CENTRO', fondo: 'FONDO' };
const json = {
  invitados: d.GUESTS.map((g) => ({ id: g.id, nombre: g.name, esMenor: g.isMinor })),
  mesas: d.TABLES.map((t) => ({ id: t.index, numero: t.number, capacidad: t.capacity, zona: zona[t.zone], vecinas: [...t.neighbors] })),
  conflictos: d.CONFLICTS.map((c) => ({ a: c.a, b: c.b, gravedad: c.severity === 'grave' ? 'GRAVE' : 'NORMAL', motivo: c.reason })),
  uniones: d.MANDATORY_UNIONS.map((u) => ({ a: u.a, b: u.b, tipo: u.kind.toUpperCase(), motivo: u.reason })),
  reglasUbicacion: d.PLACEMENT_RULES.map((p) => ({ invitado: p.guestId, modo: p.mode === 'evitar' ? 'EVITAR' : 'SOLO', zona: zona[p.zone], motivo: p.reason })),
  sorpresas: d.SURPRISE_GUESTS.map((s) => ({ clave: s.key, nombre: s.name, conflictos: s.conflictsWith, juntos: s.mustSitWith, evitarZonas: s.avoidZones.map((z) => zona[z]) })),
};
const text = JSON.stringify(json, null, 2) + '\n';
for (const p of ['backend/motor/src/test/resources/boda-inicial.json', 'backend/api/src/main/resources/boda-inicial.json']) writeFileSync(p, text);
console.log(`Exportados ${json.invitados.length} invitados, ${json.mesas.length} mesas, ${json.conflictos.length} conflictos, ${json.uniones.length} uniones, ${json.reglasUbicacion.length} reglas.`);
