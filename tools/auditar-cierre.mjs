// Requiere playwright instalado o PLAYWRIGHT_MODULE apuntando a su módulo.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const dir = 'docs/evidence/cierre';
await mkdir(dir, { recursive: true });
const save = (name, value) => writeFile(dir + '/' + name + '.json', JSON.stringify(value, null, 2));
const api = 'http://127.0.0.1:18080';
const base = 'http://127.0.0.1:14200';
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
assert.equal(
  await fetch(api + '/api/health').then(
    () => true,
    () => false,
  ),
  false,
  'Puerto de auditoría ocupado',
);
const java = spawn(
  process.env.JAVA_BIN || 'java',
  ['-Dserver.address=127.0.0.1', '-Dserver.port=18080', '-jar', 'backend/api/target/api-1.0.0.jar'],
  { windowsHide: true, stdio: 'ignore' },
);
let server, browser;
const checks = [],
  external = new Set(),
  errors = [];
try {
  for (let i = 0; i < 80; i++) {
    if (
      await fetch(api + '/api/health').then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    if (java.exitCode !== null) throw Error('Java terminó antes de responder');
    await delay(250);
  }
  assert.ok((await fetch(api + '/api/health')).ok);
  server = await preview({
    configFile: false,
    build: { outDir: 'dist/hasta-que-la-mesa/browser' },
    preview: {
      host: '127.0.0.1',
      port: 14200,
      strictPort: true,
      proxy: { '/api': { target: api, changeOrigin: true, headers: { origin: api } } },
    },
  });
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: !process.env.CHROME_VISIBLE,
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (r.url().includes('/api/') && !r.ok()) console.log(r.status(), r.url());
  });
  await ctx.route(/^https?:/, async (r) => {
    if (new URL(r.request().url()).origin === base) return r.continue();
    external.add(r.request().url());
    await r.abort();
  });
  const go = async (path) => {
    await p.goto(base + '/' + path);
    await p.locator('h1').first().waitFor();
    await p.evaluate(() => document.fonts.ready);
  };
  const btn = (name) => p.getByRole('button', { name, exact: true });
  const shot = async (name) => {
    await p.screenshot({ path: dir + '/' + name + '.png', timeout: 20000 });
  };
  const check = async (name, fn) => {
    try {
      await fn();
      checks.push({ name, ok: true });
    } catch (e) {
      checks.push({ name, ok: false, error: String(e).slice(0, 650) });
    }
    console.log(name, checks.at(-1).ok);
    await save('verificaciones', { checks, external: [...external], errors });
  };
  const job = async (name, button) => {
    const req = p.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/jobs'));
    const done = p.waitForResponse(
      async (r) => r.url().includes('/jobs') && r.ok() && (await r.json()).respuesta,
    );
    const [request, response] = await Promise.all([req, done, button.click()]);
    const payload = request.postDataJSON(),
      result = (await response.json()).respuesta;
    await save(name, { solicitud: payload, respuesta: result });
    return { payload, result };
  };
  const post = async (endpoint, body) =>
    (
      await fetch(api + '/api/seating/' + endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
    ).json();
  let initial, config;
  await go('simulador');
  await check('Boda completa y validación independiente', async () => {
    const { payload, result } = await job('boda', btn('Calcular distribución inicial'));
    config = payload.configuracion;
    initial = result.distribucion;
    assert.equal(Object.keys(initial).length, 40);
    const validation = await post('validate-solution', {
      configuracion: config,
      distribucion: initial,
    });
    await save('validacion-boda', validation);
    assert.equal(validation.valida, true);
  });
  await check('40 personajes en movimiento', async () => {
    await go('salon');
    const button = btn('Sentar según el motor');
    await button.click();
    await p.waitForFunction(() =>
      document.querySelector('hq-scene-figure[data-estado="demostracion"]'),
    );
    const frames = await p.evaluate(
      () =>
        new Promise((resolve) => {
          const times = [];
          function frame(t) {
            times.push(t);
            if (
              document.querySelector('.anuncio')?.textContent.includes('desplazan') &&
              times.length < 1800
            )
              requestAnimationFrame(frame);
            else resolve(times);
          }
          requestAnimationFrame(frame);
        }),
    );
    assert.ok(frames.length > 3);
    await save('animacion', {
      contexto: process.env.CHROME_VISIBLE
        ? 'Chrome visible, producción'
        : 'Chrome headless, producción',
      visibilidad: await p.evaluate(() => document.visibilityState),
      frames: frames.length,
      ms: frames.at(-1) - frames[0],
      fps: ((frames.length - 1) * 1000) / (frames.at(-1) - frames[0]),
    });
  });
  await go('simulador');
  await check('Cristina, mínimo y retrocesos', async () => {
    await btn('Llega Cristina').click();
    await btn('Agregar a la boda').click();
    const { payload, result: r } = await job('cristina', btn('Reorganizar con mínimos cambios'));
    assert.equal(r.movimientos, 1);
    assert.equal(r.optimalidadDemostrada, true);
    assert.ok(r.metricas.retrocesos > 0);
    assert.equal(r.ubicacionDirecta[0].mesas.length, 8);
    assert.ok(r.ubicacionDirecta[0].mesas.every((m) => m.valida === false));
    assert.equal(
      (
        await post('validate-solution', {
          configuracion: payload.configuracion,
          distribucion: r.distribucion,
        })
      ).valida,
      true,
    );
    await go('salon');
    await btn('Sentar según el motor').click();
    await p.waitForFunction(
      () => document.querySelectorAll('hq-scene-figure[data-estado="mesa"]').length === 41,
      {},
      { timeout: 30000 },
    );
    for (const cambio of r.cambios) {
      const numero = payload.configuracion.mesas.find((m) => m.id === cambio.mesaNueva).numero;
      const fila = p
        .locator('li')
        .filter({ has: p.getByRole('button', { name: cambio.nombre, exact: true }) })
        .last();
      assert.equal(await fila.locator('button.mesa strong').innerText(), 'Mesa ' + numero);
    }
    await shot('salon-cristina');
  });
  const name = 'Leonor del Arrayán';
  await check('Invitada personalizada desde Angular', async () => {
    await go('simulador');
    await btn('Agregar invitado').click();
    const f = p.locator('form.tarjeta');
    await f.getByLabel('Nombre', { exact: true }).fill(name);
    await f.getByLabel('Parentesco o relación').fill('Amiga de la familia');
    for (const [idx, id] of ['0', '1'].entries()) {
      await btn('Agregar conflicto').click();
      await f.getByLabel('Persona en conflicto').nth(idx).selectOption(id);
      await f
        .getByLabel('Gravedad')
        .nth(idx)
        .selectOption(idx ? 'normal' : 'grave');
      await f.getByLabel('Motivo del conflicto').nth(idx).fill('Desacuerdo familiar');
    }
    await btn('Agregar unión').click();
    await f.getByLabel('Persona unida').selectOption('35');
    await f.getByLabel('Motivo de la unión').fill('Asisten juntas');
    await btn('Agregar regla').click();
    await f.getByLabel('Zona', { exact: true }).selectOption('cerca-novios');
    await f.getByLabel('Motivo de la regla').fill('Necesita distancia de la cabecera');
    await shot('formulario');
    await btn('Agregar a la boda').click();
    await p.locator('li.invitado').filter({ hasText: name }).waitFor();
    const { payload, result } = await job('personalizada', btn('Reorganizar con mínimos cambios'));
    const id = payload.configuracion.invitados.find((g) => g.nombre === name).id;
    assert.deepEqual(
      payload.configuracion.conflictos
        .filter((c) => c.a === id || c.b === id)
        .map((c) => c.gravedad)
        .sort(),
      ['GRAVE', 'NORMAL'],
    );
    assert.ok(payload.configuracion.uniones.some((u) => u.a === id || u.b === id));
    assert.ok(payload.configuracion.reglasUbicacion.some((u) => u.invitado === id));
    assert.equal(result.validacion?.valida, true);
    assert.ok(Object.hasOwn(result.distribucion, id));
    await go('familia');
    await p.getByText(name, { exact: true }).first().waitFor();
    await go('familia?invitado=' + id);
    await p.locator('dialog[open]').getByText(name, { exact: true }).first().waitFor();
    await shot('expediente');
    await go('relaciones?invitado=' + id);
    await p.locator('.nodo__nombre').getByText(name, { exact: true }).waitFor();
    await go('salon');
    assert.equal(
      await p.locator('hq-scene-figure[data-estado="mesa"]').count(),
      Object.keys(result.distribucion).length,
    );
    await p
      .locator('hq-scene-figure.sentada')
      .filter({ has: p.locator('[aria-label*="Leonor"],title:has-text("Leonor")') })
      .first()
      .waitFor({ state: 'attached' });
  });
  await check('Rutas y resoluciones', async () => {
    const widths = [
        [1920, 1080],
        [1440, 900],
        [1366, 768],
        [768, 1024],
        [375, 812],
      ],
      rows = [];
    for (const path of [
      '',
      'historia',
      'familia',
      'familia?invitado=0',
      'relaciones',
      'reglas',
      'aprende',
      'salon',
      'simulador',
      'visualizador',
      'resultados',
      'detras-del-algoritmo',
      'simulador?formulario',
    ]) {
      await go(path);
      if (path.endsWith('?formulario')) {
        await btn('Agregar invitado').click();
        await p.locator('form.tarjeta').scrollIntoViewIfNeeded();
      }
      for (const [width, height] of widths) {
        await p.setViewportSize({ width, height });
        if (path.endsWith('?formulario'))
          await p
            .locator('#titulo-formulario')
            .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await delay(path === '' ? 1800 : 200);
        const info = await p.evaluate(() => ({
          titulo: document.querySelector('h1')?.textContent,
          ancho: document.documentElement.scrollWidth,
          anchoUtil: document.documentElement.clientWidth,
          secciones: document.querySelectorAll('section[id]').length,
        }));
        rows.push({ path, width, height, ...info });
        if (width === 1440 || width === 375)
          await shot((path || 'portada').replace(/[^a-z0-9-]/gi, '-') + '-' + width);
      }
    }
    await save('pantallas', rows);
    assert.ok(rows.every((r) => r.ancho <= r.anchoUtil), JSON.stringify(rows.filter(r => r.ancho > r.anchoUtil)));
  });
  await p.setViewportSize({ width: 1440, height: 900 });
  await check('Estrategia básica y límite desde el simulador', async () => {
    await go('simulador');
    await p.getByLabel(/Básica \(orden/).check();
    await p.getByLabel('Nodos máximos').fill('1000');
    await p.getByLabel('Nodos máximos').press('Tab');
    const { result } = await job('limite', btn('Calcular distribución inicial'));
    assert.equal(result.estado, 'LIMITE_SIN_SOLUCION');
    await p.locator('[data-estado="LIMITE_SIN_SOLUCION"]').waitFor();
  });
  await check('Capacidad agotada en el simulador', async () => {
    await p.getByRole('tab', { name: /Mesas/ }).click();
    const fields = p.locator('.mesas .mesa input[type=number]');
    await fields.first().waitFor();
    assert.equal(await fields.count(), 8);
    for (let i = 0; i < (await fields.count()); i++) {
      await fields.nth(i).fill('4');
      await fields.nth(i).press('Tab');
    }
    const { result } = await job('capacidad', btn('Calcular distribución inicial'));
    assert.equal(result.estado, 'SIN_SOLUCION');
    await go('salon');
    assert.ok(await btn('Sentar según el motor').isDisabled());
    assert.equal(await p.locator('hq-scene-figure.sentada').count(), 0);
  });
  await check('Entradas negativas HTTP', async () => {
    const cases = [];
    for (const [tipo, edit] of Object.entries({
      contradictoria: (c) => c.uniones.push({ a: 0, b: 1, tipo: 'FAMILIA', motivo: 'auditoría' }),
      sinZona: (c) =>
        ['CENTRO', 'FONDO', 'CERCA_NOVIOS'].forEach((zona) =>
          c.reglasUbicacion.push({ invitado: 0, modo: 'EVITAR', zona, motivo: 'auditoría' }),
        ),
      invalida: (c) => c.invitados.push(c.invitados[0]),
    })) {
      const c = structuredClone(config);
      edit(c);
      const r = await post('solve', { configuracion: c });
      cases.push({ tipo, estado: r.estado, hallazgos: r.hallazgos });
      assert.equal(r.estado, tipo === 'invalida' ? 'ENTRADA_INVALIDA' : 'SIN_SOLUCION');
    }
    await save('negativos', cases);
  });
  await check('Backend desconectado y conservación de datos', async () => {
    await go('simulador');
    await ctx.route('**/api/**', (r) => r.abort('connectionrefused'));
    await btn('Calcular distribución inicial').click();
    await p.getByText('Backend apagado', { exact: false }).first().waitFor();
    await p.reload();
    await p.locator('li.invitado').filter({ hasText: name }).waitFor();
    await ctx.unroute('**/api/**');
  });
  async function reset() {
    await go('simulador');
    await btn('Volver al caso inicial').click();
    await btn('¿Seguro? Volver al caso inicial').click();
  }
  async function pair(a, b) {
    await p.getByLabel('Primera persona').selectOption(String(a));
    await p.getByLabel('Segunda persona').selectOption(String(b));
    await btn('Agregar').click();
  }
  await check('Entrada incorrecta y unión contradictoria en Angular', async () => {
    await reset();
    await p.getByRole('tab', { name: /Uniones/ }).click();
    await pair(0, 0);
    await p.getByText(/restricción consigo misma/).waitFor();
    // 2 debe ir con 0. La nueva unión 2–3 sentaría juntos a 0 y 3, incompatibles.
    await pair(2, 3);
    const { result } = await job('union-ui', btn('Calcular distribución inicial'));
    assert.ok(result.hallazgos.some((h) => h.codigo === 'UNION_CONTRADICTORIA'));
  });
  await check('Sin ubicación permitida desde Angular', async () => {
    await reset();
    await p.getByRole('tab', { name: /Ubicación/ }).click();
    await p.getByLabel('Primera persona').selectOption('0');
    for (const zone of ['fondo', 'centro', 'cerca-novios']) {
      await p.getByLabel('Zona', { exact: true }).selectOption(zone);
      await btn('Agregar').click();
    }
    const { result } = await job('sin-zona-ui', btn('Calcular distribución inicial'));
    assert.ok(result.hallazgos.some((h) => h.codigo === 'SIN_MESA_PERMITIDA'));
  });
  await check('Cambio de conflicto invalida el resultado anterior', async () => {
    await reset();
    await job('referencia', btn('Calcular distribución inicial'));
    await pair(0, 10);
    await p.locator('[data-estado="desactualizado"]').waitFor();
    await go('resultados');
    await p.getByText(/distribución está desactualizada/).waitFor();
    await go('salon');
    assert.ok(await btn('Sentar según el motor').isDisabled());
  });
  await check('Cancelación de búsqueda real desde Angular', async () => {
    await reset();
    // Nueve personas mutuamente incompatibles en ocho mesas. El motor debe explorar el árbol.
    const group = config.invitados
      .filter((g) => !config.uniones.some((u) => u.a === g.id || u.b === g.id))
      .slice(0, 9);
    for (let i = 0; i < group.length; i++)
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i].id,
          b = group[j].id;
        if (!config.conflictos.some((c) => (c.a === a && c.b === b) || (c.a === b && c.b === a)))
          await pair(a, b);
      }
    const response = p.waitForResponse(
      async (r) => r.url().includes('/jobs') && r.ok() && (await r.json()).respuesta,
    );
    const [res] = await Promise.all([
      response,
      (async () => {
        await btn('Calcular distribución inicial').click();
        await btn('Cancelar búsqueda').click();
      })(),
    ]);
    const r = (await res.json()).respuesta;
    await save('cancelacion', { estado: r.estado, metricas: r.metricas });
    assert.equal(r.estado, 'CANCELADO');
  });
  await check('Árbol agotado con puestos libres desde Angular', async () => {
    await reset();
    // Caso reducido independiente de la demostración principal.
    const ids = [5, 8, 9];
    for (const g of config.invitados.filter((g) => !ids.includes(g.id))) {
      await btn('Retirar a ' + g.nombre).click();
      await btn('Confirmar retirar a ' + g.nombre).click();
    }
    for (const [a, b] of [
      [5, 8],
      [5, 9],
      [8, 9],
    ]) {
      if (!config.conflictos.some((c) => c.a === a && c.b === b)) await pair(a, b);
    }
    await p.getByRole('tab', { name: /Ubicación/ }).click();
    for (const id of ids) {
      await p.getByLabel('Primera persona').selectOption(String(id));
      await p.getByLabel('Modo', { exact: true }).selectOption('preferir');
      await p.getByLabel('Zona', { exact: true }).selectOption('cerca-novios');
      await btn('Agregar').click();
    }
    const { result } = await job('arbol-agotado', btn('Calcular distribución inicial'));
    assert.equal(result.estado, 'SIN_SOLUCION');
    assert.ok(result.metricas.llamadasRecursivas > 0);
  });
  assert.ok(
    checks.every((c) => c.ok),
    JSON.stringify(checks.filter((c) => !c.ok)),
  );
} finally {
  await browser?.close();
  await server?.close();
  java.kill();
}
