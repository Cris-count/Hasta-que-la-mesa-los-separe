# Estado del proyecto — 4 de diciembre de 2026

## Fases completadas
- **FASE 01 — Sistema de diseño.** Tokens, paleta aprobada (más 4 tonos de piel documentados), tres familias tipográficas, iconografía propia, botones, formularios, estados con icono + texto, movimiento reducido, monograma y ornamentos. Referencia viva en `/sistema-de-diseno`.
- **FASE 02 — Portada y navegación.** Portada animada, cabecera con actos, menú «Programa», telón entre actos, rutas en diferido y páginas honestas «Reservado · Fase N».
- **FASE 03 — Personajes e historia** (aprobada parcialmente) y **FASE 03.1 — Consolidación.**
  - Todo el contenido está en español.
  - **Mapa dinámico:** disposición calculada sin coordenadas; probado con un invitado 41 y con bajas.
  - **Controles del mapa:** la rueda desplaza la página y Ctrl + rueda hace zoom; además, botones, arrastre, teclado y «Ajustar al espacio». El mapa acepta `?invitado=id`.
  - **Galería:** búsqueda sin tildes; filtros por familia, parentesco, conflictividad, gravedad y uniones; orden por lista, nombre, número de conflictos y gravedad; contador; restablecer; navegación entre expedientes y enlace directo.
  - **Catalina (id 34):** amiga de la familia y expareja de Sebastián, sin parentesco.
  - **Personajes:** rasgos faciales distintos en los 43 personajes.
  - **Fuentes locales** con licencia OFL documentada.
  - **Árbol de `/historia`:** se reemplazó por la traza real del nivel 4.
- **FASE 04 — El algoritmo al rescate** (`/aprende`). Cinco niveles:
  - recursividad;
  - árbol completo;
  - poda;
  - retroceso real;
  - invitado inesperado, con mínimo de 2 movimientos comprobado sobre 2187 asignaciones.

  Incluye código Java resaltado, `sol[]` y `ocupacion[]`, pila, árbol seleccionable, prueba de escritorio, historial, explicación de `esValida`, práctica manual, reorganización y complejidad. Ver `BACKTRACKING_EDUCATIONAL_SPEC.md`, `EDUCATIONAL_SCENARIOS.md` y `TRACE_EVENT_CONTRACT.md`.

## Auditoría de cierre de 03.1 y 04 (comprobaciones de comportamiento)
- **En el navegador (`/relaciones`):**
  - una rueda sin Ctrl no cambia la transformación del lienzo y muestra el aviso «Para ampliar el mapa usa Ctrl + rueda o los botones»;
  - Ctrl + rueda sí la cambia;
  - hay 40 nodos;
  - no hay peticiones a dominios externos;
  - las fuentes son 8 archivos locales (Cormorant Garamond y DM Sans cargadas en esa página; JetBrains Mono, en `/aprende`).
- **En el navegador (`/aprende?nivel=4`, paso 17 de 41):**
  - el tipo es «Retroceso»;
  - las líneas 12–13 están resaltadas;
  - `int[] sol = {0, 0, -1, -1, -1, -1};`;
  - la pila es `backtracking(pos = 2)` activa sobre `pos = 1` y `pos = 0` en espera;
  - el nodo de Fernando en la mesa 2 aparece agotado.

  Corrección: la leyenda del árbol decía «Decisión actual»; ahora dice «Posición actual de la búsqueda», que es lo que representa el nodo tras deshacer.
- **Prueba de escritorio:** 41 filas extraídas de la propia aplicación (copiadas en `EDUCATIONAL_SCENARIOS.md`).
- **Pruebas:** 86 en 8 archivos, todas aprobadas; la compilación de producción no da errores ni advertencias.

## Punto de continuidad: fases 05–12 (Directiva maestra, 2026-12-03)
Todo lo de arriba se conservó. Sobre esa base se completó:
- **05 Salón isométrico** (`/salon`, `/salon/prototipo`): prototipo medido, escena híbrida SVG + DOM, disposición
  calculada, tres capas de estado (búsqueda, reproducción, confirmada) y demostraciones rotuladas.
- **06 Simulador** (`/simulador`): invitados y restricciones editables con ids estables, «Tenemos un pequeño
  problema...», sorpresas Cristina, Estefanía y Vanessa, mesas (hasta 12) y los 9 estados del sistema.
- **07 Resultados** (`/resultados`, `/visualizador`): comparación antes y después, traza real.
- **08 Calidad**: auditoría adaptable, teclado y movimiento reducido.
- **09 Motor Java** (`backend/motor`, 46 pruebas) y **10 API REST** (`backend/api`, 6 pruebas). El frontend usa
  `HttpSeatingEngine`; no hay cálculo de respaldo en TypeScript.
- **11 Aceptación**: escenarios A–K y recorrido en el navegador (`TEST_REPORT.md`).
- **12 Documentación**: «Detrás del algoritmo» con 23 secciones, 4 pruebas de escritorio, guías, informes y
  `scripts/iniciar.ps1`.

Pruebas a 2026-12-04 06:19: motor 46/46, API 6/6, frontend 125/125 en 11 archivos; compilación de producción limpia.
Entrega: `FINAL_DELIVERY.md`.

## Pendientes al iniciar la auditoría (registro histórico)
- Medir los FPS del salón integrado con personajes caminando (las mediciones válidas son en reposo).
- Probar la cancelación y la estrategia básica desde la interfaz (están cubiertas por pruebas del motor y la API).
- Ejecutar el escenario F en el navegador (solo está en `BodaInicialTest`).
- «Las reglas de la boda» (`/reglas`) sigue reservada.

## Auditoría de cierre (2026-12-04)
- `/reglas` implementada: lee capacidad, vecindad, conflictos, uniones, menores, zonas y contradicciones de
  `WeddingDataService`.
- «Vaciar el salón» se deshabilita mientras la escena está ocupada.
- `tools/auditar-cierre.mjs`: 14/14 comprobaciones en el navegador con la compilación de producción. Incluyen
  cancelación, estrategia básica con límite, escenario F, árbol agotado y FPS caminando (59,2). Detalle en
  `TEST_REPORT.md` §7; evidencia en `docs/evidence/cierre/`.
- Verificación posterior (04:04): frontend 122/122, compilación limpia, motor 46/46, API 5/5.

## Cierre de continuidad (2026-12-04, 06:00–06:25)
- Motor auditado: fundamento de la cota inferior y demostración directa de que Cristina no cabe con 0 movimientos
  (`BACKTRACKING_ALGORITHM.md` §4.3). Sus 41 retrocesos son de la fase que demuestra el mínimo, no previos a la
  primera solución.
- Complejidad temporal ajustada a O(mⁿ · n · (m + n)) al reorganizar y espacial completa O(n² + m² + n·m + E·n).
- `CODIGO_ALGORITMO.md`: código del motor copiado del fuente con números de línea y explicación.
- Repetidos por mí en el navegador, con producción y la API real: caso inicial, Cristina, salón y backend apagado.
  Mismas cifras que la evidencia.
- Cuatro defectos corregidos: el expediente no mostraba la mesa asignada; la API daba 500 ante rutas inexistentes; la
  ayuda del salón tapaba la cámara a 375 px; la cabecera «Después» se partía. Detalle en `FINAL_DELIVERY.md` §28.
- Verificación definitiva (06:19): frontend 125/125 en 11 archivos, compilación sin errores ni advertencias, motor
  46/46, API 6/6. Registros en `docs/evidence/definitiva-2026-12-04-0619-*.log`.

## Preparación de la sustentación (2026-12-04, congelación funcional)
- Proyecto congelado: no se cambió código de la aplicación ni del motor.
- Material de estudio en `docs/sustentacion/` (índice en `00_INDICE.md`, documentos 01–12). El código Java citado se
  copió automáticamente del fuente con sus números de línea.
- Nuevo guion de emergencia `docs/sustentacion/demo-motor.ps1`: demuestra el motor por la API sin Angular. No es una
  función de la aplicación; solo envía datos y muestra respuestas.
- Comprobado ese día:
  - `scripts\iniciar.ps1 -SoloApi`, `npm start` conectado a la API, `demo-motor.ps1` (los cuatro casos) y las pruebas
    de Maven de las pruebas de escritorio y la boda;
  - en la compilación de producción: volver al caso inicial, distribución inicial, Cristina y el caso sin solución por
    capacidad (8 mesas de 4 puestos);
  - con el motor real (`jshell`): la prueba de escritorio 0 nueva y la variación «todos en conflicto con todos»
    (`SIN_SOLUCION`, 109 601 llamadas).
- Pruebas: motor 46/46, API 6/6, frontend 125/125 en 11 archivos; 0 fallos, 0 omitidas. Registros en
  `docs/evidence/sustentacion-2026-12-04-*`.
- Después de crear la copia recuperable se corrigió un texto desactualizado del pie de página («el motor de
  backtracking se implementará en Java»). Frontend 125/125 y compilación de producción correctas tras el cambio. La
  copia `hasta-que-la-mesa-final-2026-12-04.zip` conserva el texto anterior.

## Pendiente real
- Lector de pantalla y Lighthouse.
- Navegadores distintos de Chromium.
- Prueba automática del botón «Vaciar el salón» deshabilitado.
- Repetir la auditoría automática `tools/auditar-cierre.mjs` (bloqueado: Playwright no está instalado).

## Limitaciones
- **Ruta larga en Windows:** `sass-embedded` falla con la ruta actual; `tools/ng.mjs` fuerza Sass en JS. Usar `npm start`, `npm run build` y `npm test`.
- Los escenarios educativos de `/aprende` son guiones verificados; las búsquedas reales las hace el motor Java.
- La traza del motor se guarda hasta 3000 eventos; las métricas siempre son exactas (`TRACE_EVENT_CONTRACT.md`).
- No se han hecho pruebas con lector de pantalla ni auditoría Lighthouse, ni en navegadores distintos de Chromium.
- Se perdieron los valores de las rondas descartadas del prototipo del salón (`PERFORMANCE_REPORT.md`).

## Copia recuperable
- Archivo: `hasta-que-la-mesa-final-2026-12-04.zip`, junto a la carpeta del proyecto (no dentro).
- Contiene todo el proyecto **salvo** `node_modules` y `.angular` (caché), que se regeneran con `npm ci`. Sí incluye
  `dist` (frontend compilado), `backend/*/target` (los `.jar`), las pruebas y toda la evidencia.
- Con solo Java, la copia basta para levantar la API y ejecutar `demo-motor.ps1`. Para la interfaz hace falta
  `node_modules` (`npm ci`, con Internet) o el equipo de desarrollo.
- Verificación: se extrajo en una carpeta aparte y se comparó el SHA-256 de cada archivo con el original.
- El `hasta-que-la-mesa.zip` que ya existía junto al proyecto es del 4 de diciembre a las 00:05, **anterior** al cierre
  (no contiene `CODIGO_ALGORITMO.md`, la prueba `guest-dossier.spec.ts` ni este material). No es copia del estado final;
  se dejó sin tocar.
- Las dos copias están en la misma carpeta que el proyecto: hay que copiar el zip final a otro lugar (USB, nube) para que
  sirva como respaldo real.
