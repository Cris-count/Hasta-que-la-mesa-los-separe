// Ejecuta Angular CLI usando el compilador Sass en JavaScript puro.
// Motivo: en Windows, sass-embedded falla con rutas de proyecto muy largas
// (error 122 al canonicalizar su snapshot). El compilador JS no tiene ese límite.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const env = { ...process.env, NG_BUILD_SASS_EMBEDDED: process.env.NG_BUILD_SASS_EMBEDDED ?? '0' };
const cli = createRequire(import.meta.url).resolve('@angular/cli/package.json');
const child = spawn(process.execPath, [join(dirname(cli), 'bin/ng.js'), ...process.argv.slice(2)], { stdio: 'inherit', env });
child.on('exit', (code) => process.exit(code ?? 1));
