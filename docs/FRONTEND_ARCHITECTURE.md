# Arquitectura frontend

**Stack:** Angular 22.3 (standalone, zoneless, signals, control flow nativo), TypeScript 6, SCSS con tokens CSS, Vitest. Sin dependencias adicionales.

```
src/app/
  core/
    models/          Guest, Conflict, MandatoryUnion, PlacementRule, WeddingTable, AlgorithmEvent…
    services/        WeddingDataService (datos editables y persistidos, cifras derivadas)
                     HttpSeatingEngine (adaptador HTTP del puerto) · SeatingSessionService (estado de la distribución)
    interfaces/      seating-engine.port.ts  (puerto hacia el motor Java + DTOs + ESTADO_TEXTO)
    navigation/      program.ts (actos, pantallas, fases → rutas y menús)
  data/              Única fuente de verdad del caso
    guests/ conflicts/ relationships/ tables/ demonstration-scenarios/
  shared/
    components/      icon, monogram, ornament, frame, escort-card, state-badge, character
    animations/      reveal.directive.ts
    styles/          _tokens, _mixins, _base, _typography, _buttons, _forms, _chips, _motion
  layout/            site-header, program-menu, act-curtain, site-footer
  features/
    landing/         landing + hero-scene, family-lineup, acts-program, algorithm-teaser
    design-system/   referencia viva de la Fase 01
    coming-soon/     página honesta para pantallas de fases futuras
public/branding/     favicon.svg
tools/ng.mjs         lanza Angular CLI con Sass en JS puro (ver Limitaciones)
```

## Decisiones
1. **Separación dominio / representación / algoritmo.** `data/` y `core/models` no conocen componentes; `hq-character` solo recibe `appearance` + `expression`; el algoritmo vive tras `SeatingEnginePort`.
2. **Puerto del motor.** `SEATING_ENGINE` (InjectionToken) se resuelve en `app.config.ts` a `HttpSeatingEngine` (`{ provide: SEATING_ENGINE, useExisting: HttpSeatingEngine }`). La fábrica por defecto del token sigue siendo `NotConnectedSeatingEngine`, que lanza `EngineNotConnectedError`; solo se usa si no hay proveedor (por ejemplo, en pruebas aisladas). Los componentes nunca importan el adaptador: piden el puerto. Los DTOs (`ConfiguracionDto`, `RespuestaMotor`, `DistribucionDto`, `TrabajoDto`…) reflejan el contrato de `API_CONTRACT.md`.
3. **Rutas derivadas del programa.** `app.routes.ts` genera las rutas de `PROGRAM`; cada pantalla se carga en diferido. `withComponentInputBinding` pasa la pantalla a `ComingSoon`.
4. **Identificadores estables.** Invitados 0–39 (índices del motor), mesas 0–7 (número visible 1–8), conflictos `conf-a-b` y uniones `union-a-b` con `a < b`.
5. **Sin motor de juego.** No se instaló Phaser ni ningún otro. En la Fase 05 se midió un prototipo SVG puro frente al híbrido SVG + DOM y se eligió el híbrido (`SCENE_RENDERING_ARCHITECTURE.md`, `PERFORMANCE_REPORT.md`). No se probó ningún motor de juego.
6. **Fuentes** locales con `@fontsource` (ver `DESIGN_SYSTEM.md`); `index.html` ya no carga Google Fonts.

## Integración con el motor Java
```
Componente → SeatingSessionService → SEATING_ENGINE (HttpSeatingEngine) → /api (proxy.conf.json → :8080)
           → Spring Boot (backend/api) → motor Java puro (backend/motor)
```
- `HttpSeatingEngine` (`core/services/http-seating-engine.ts`): `health`, `validate`, `solve`, `reorganize`,
  `validateSolution` y los trabajos asíncronos `startJob` / `job` / `cancelJob` (`/api/seating/jobs`). Toda
  respuesta pasa por `toEngineError`, que traduce el error HTTP a un `EngineError` con mensaje en español:
  estado 0, 502, 503 o 504 → `BACKEND_CAIDO`; 400 → `ENTRADA_INVALIDA` con el mensaje de la API; 404 (trabajo
  caducado) y el resto → `ERROR_INTERNO`.
- `SeatingSessionService` (`core/services/seating-session.service.ts`): guarda la distribución vigente y la anterior,
  calcula la huella de la configuración (`huellaDe`) para detectar que los datos cambiaron, expone los 9
  `SystemState` con su texto (`SYSTEM_STATE_LABEL`) y persiste en `localStorage` (`hqlms.distribucion.v1`).
- `WeddingDataService` deja de ser de solo lectura: el simulador edita invitados, restricciones y mesas (hasta
  `MAX_WEDDING_TABLES` = 12) y lo persiste en `localStorage` (`hqlms.boda.v1`).
- Si la API no responde, la interfaz lo dice («Motor Java no disponible»); no hay cálculo de respaldo en TypeScript.


## Fase 03
- `features/story`: pantalla de historia. Desde la Fase 04, `BacktrackSketch` dibuja el árbol de la traza verificada del nivel 4 (7 podas con invitado, mesa, regla y causa; 1 retroceso).
- `features/characters`: `Gallery` (filtros con señales) y `GuestDossier` (reutilizable). El expediente se abre por parámetro de consulta `invitado`, enlazado con `withComponentInputBinding`, dentro de un `<dialog>` nativo.
- `features/relationships`: `RelationshipMap` dibuja aristas en SVG y nodos como botones HTML sobre un mismo lienzo transformado (zoom y desplazamiento con `transform`), así los nodos son enfocables sin `foreignObject`. `map-layout.ts` contiene la disposición genealógica.
- Las rutas del programa tienen componentes explícitos con carga diferida. `/reglas` lee mesas, conflictos, uniones y zonas desde WeddingDataService.


## Fase 03.1
- `map-layout.ts`: disposición **calculada** (sin coordenadas manuales). Infiere generaciones (relación + propagación por parentesco), separa zonas novia / externos / novio, coloca a los hijos por baricentro de sus padres y deja a las parejas adyacentes. Ancho y alto crecen con los datos; probado con un invitado 41 y con bajas.
- Mapa: la rueda normal desplaza la página; Ctrl/⌘ + rueda hace zoom (aviso si se usa sin Ctrl); botones, arrastre, teclado y «Ajustar al espacio».
- Galería: lógica pura en `gallery-query.ts` (`filterCards`, `sortCards`, `neighborsOf`, `normalize`), probada sin interfaz.

## Fase 04 — `features/lab`
```
lab/
  model/            edu-types, validator (esValida educativa), trace-builder, scenarios.data,
                    code-templates, recursion-trace, levels, reorganization.data, lab-player
  lab-page          /aprende?nivel=n (selector de niveles, preguntas, declaración del escenario)
  recursion-lab     nivel 1
  backtrack-lab     niveles 2–5: estado + controles, invitados, mesas, código, pestañas inferiores
  player-controls · code-panel · sol-array · call-stack · decision-tree (tree-layout)
  tables-view · guests-panel · desk-check
  sections/         es-valida-explainer, complexity, reorganization, practice
```
- **Máquina de pasos tipada como única fuente de verdad:** `buildTrace` produce `TraceStep[]` inmutables y `TreeNode[]`; los componentes reciben el paso y derivan su vista con `computed`. `LabPlayer` solo mueve un índice (contrato en `TRACE_EVENT_CONTRACT.md`).
- **Sin algoritmo de producción en TypeScript:** los recorridos son guiones verificados; el oráculo de búsqueda vive solo en `scenarios.spec.ts`. La práctica manual solo valida decisiones.
- Los componentes son pequeños (el de mayor lógica, `backtrack-lab`, tiene unas 100 líneas de TypeScript). El laboratorio se carga en diferido (103 kB, 23 kB transferidos); el modelo de trazas se comparte con `/historia`.

## Fases 05–12 — Acto III
```
salon/
  model/        iso (proyección dimétrica 2:1), iso-shapes, hall-layout (disposición calculada de mesas y sillas),
                scene-config, config-edit, scene-state (capas A búsqueda / B reproducción / C confirmada),
                engine-events (eventos del motor → pasos de escena), motion (rutas), demo-data (demostraciones rotuladas)
  scene/        hall-scene, hall-floor, hall-decor, scene-table, scene-chair, scene-figure, camera, scene-geometry
  prototype/    render-prototype (/salon/prototipo: comparación medida SVG puro frente a híbrido)
  salon-store   estado de la escena (selección, cámara, reproducción, movimiento reducido)
  salon-page    /salon
simulator/
  simulator-page      /simulador: invitados, restricciones, motor, comparación y traza; modos simulación y educativo
  guest-form          crear y editar invitados; «Tenemos un pequeño problema...» y las sorpresas
  restrictions-panel  conflictos, uniones, zonas, capacidades, vecindad y mesas
  engine-panel        estrategia, límites, salud de la API, cancelación, «Primer intento»
  trace-view          tabla de la traza real
  visualizer-page     /visualizador
results/
  results-page · comparison-view   /resultados: antes y después, invitado por invitado
behind/
  behind-page   /detras-del-algoritmo: 23 secciones académicas
```
- **Una sola fuente del resultado.** El salón, el visualizador y los resultados leen la distribución de
  `SeatingSessionService`; ninguno calcula asignaciones. Los personajes solo se mueven en la capa C (distribución
  confirmada por el motor y aceptada por su validador); las capas A y B muestran la búsqueda sin mover a nadie.
- **Demostraciones aparte.** Los botones que no usan el motor están agrupados bajo «Demostraciones (no usan el motor)».
- **Determinismo.** No hay `Math.random` en el frontend; las vetas del mármol usan un generador xorshift con semilla
  fija (`scene-geometry`), solo decorativo.
- Pruebas: `salon-model.spec.ts` (18) cubre proyección, profundidad, disposición, rutas y eventos del motor.
