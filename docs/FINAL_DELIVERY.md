# Entrega final — Hasta que la mesa los separe

Fecha: 2026-12-04. Informe pedido en §54 de la «Directiva maestra». Toda cifra remite a un registro o archivo de
evidencia del proyecto. No se hicieron commits, pushes ni publicaciones externas (el proyecto no es un repositorio Git).

## 1. Resumen ejecutivo

La aplicación asigna 40 invitados a 8 mesas de 6 puestos con un motor de **backtracking en Java puro**, detrás de una
API Spring Boot, y una interfaz Angular que nunca calcula asignaciones.

Cuando llega un invitado inesperado, el motor hace dos cosas:
1. comprueba primero si cabe sin mover a nadie;
2. si no cabe, reorganiza con el **mínimo de movimientos demostrado**.

Con Cristina hace falta 1 movimiento: ninguna de las 8 mesas la admite directamente. El salón isométrico solo mueve
a los personajes después de que el validador independiente acepta la distribución.

Estado verificado el 2026-12-04 a las 06:19 (`evidence/definitiva-2026-12-04-0619-*.log`):
- motor: 46/46 pruebas;
- API: 6/6 (una nueva en el cierre de continuidad);
- frontend: 125/125 en 11 archivos (tres nuevas);
- compilaciones de backend y de producción sin errores ni advertencias del proyecto.

Además, una auditoría automática en el navegador superó 14 de 14 comprobaciones de extremo a extremo. En el cierre de
continuidad repetí yo mismo en el navegador el caso inicial, Cristina, el salón y el backend apagado, y encontré y
corregí cuatro defectos (§28).

Siguen pendientes:
- lector de pantalla y Lighthouse;
- navegadores distintos de Chromium;
- una prueba automática del botón «Vaciar el salón».

**Trabajo en paralelo.** Entre las 00:02 y las 00:25 del 2026-12-04, otro proceso de trabajo modificó el proyecto.
Yo no escribí esos cambios:
- implementó `/reglas`;
- creó la auditoría `tools/auditar-cierre.mjs` y su evidencia en `docs/evidence/cierre/`;
- creó `tools/servir-dist.mjs` y `AGENTS.md`;
- amplió `scripts/iniciar.ps1`;
- deshabilitó «Vaciar el salón» mientras la escena está ocupada;
- reescribió varios documentos conservando su contenido.

También cambió `src/app/data/conflicts/conflicts.data.ts` y `salon/model/demo-data.ts`. Como no hay Git, no puedo
mostrar el diff de esos dos archivos. Sí verifiqué que `data-integrity.spec.ts` pasa y que el motor da exactamente las
mismas cifras que antes con la boda (41 llamadas, 154 opciones, 114 podas) y con Cristina (42 llamadas, 287 podas,
1 movimiento). Conservé todo ese trabajo y lo incorporé a los documentos.

## 2. Estado de todas las fases

| Fase | Estado |
|---|---|
| 01 Sistema de diseño | Completada |
| 02 Portada y navegación | Completada |
| 03 / 03.1 Personajes e historia | Completada |
| 04 El algoritmo al rescate (`/aprende`) y `/reglas` | Completada; `/reglas` se completó en la auditoría de cierre |
| 05 Salón isométrico | Completada; FPS caminando medidos (59,2) |
| 06 Simulador | Completada |
| 07 Resultados y visualizador | Completada |
| 08 Calidad | Completada, sin lector de pantalla ni Lighthouse |
| 09 Motor Java | Completada (46 pruebas) |
| 10 API REST | Completada (6 pruebas) |
| 11 Aceptación | Completada: escenarios A–K, además de 14/14 en el navegador |
| 12 Documentación y sustentación | Completada |

Detalle: `IMPLEMENTATION_PLAN.md`, `PROJECT_STATUS.md`.

## 3. Arquitectura final

```
Navegador (Angular 22)
  componentes → SeatingSessionService → SEATING_ENGINE = HttpSeatingEngine → /api
                                                                              │ proxy.conf.json (desarrollo)
                                                                              │ tools/servir-dist.mjs (producción)
Spring Boot 4.1.2 (backend/api): SeatingController · Trabajos (2 hilos, cancelables) · ManejadorErrores
  → Motor Java puro (backend/motor), sin dependencias de Spring:
    problema (ConstructorProblema, análisis previo) · busqueda (BacktrackingBasico, MotorBacktracking, Restricciones,
    OrdenBusqueda, Evento) · validacion (ValidadorSolucion) · aplicacion (ServicioDistribucion, Respuesta) · dominio
```

Detalle en `FRONTEND_ARCHITECTURE.md`, `BACKEND_ARCHITECTURE.md`, `API_CONTRACT.md` y `TRACE_EVENT_CONTRACT.md`.

## 4. Tecnologías utilizadas

| Capa | Tecnología |
|---|---|
| Frontend | Angular 22.3 (standalone, zoneless, signals, OnPush), TypeScript 6, SCSS con tokens, Vitest, fuentes locales `@fontsource` |
| Backend | Java (objetivo 21, probado con JDK 25.0.4), Spring Boot 4.1.2, Maven 3.9.11, JUnit 5 |
| Escena | SVG + DOM híbrido, sin motor de juego |
| Herramientas | `tools/ng.mjs` (Sass en JS por la ruta larga), `medir-api.mjs`, `auditar-cierre.mjs` (Playwright externo, no es dependencia), `servir-dist.mjs` (Vite, ya incluido por Angular) |

No se añadieron dependencias de ejecución nuevas.

## 5. Archivos creados

Durante las fases 05–12:
- **Backend:**
  - `backend/pom.xml`;
  - `backend/motor`: 29 fuentes en `aplicacion`, `busqueda`, `dominio`, `problema` y `validacion`;
  - pruebas `MotorTest`, `BodaInicialTest`, `RestauracionTest`, `PruebaEscritorioTest`, `Exhaustivo`, `Cfg`;
  - `backend/api`: `ApiApplication`, `SeatingController`, `Solicitudes`, `Trabajos`, `ManejadorErrores` y `ApiTest`.
- **Frontend:**
  - `core/services/http-seating-engine.ts` y `seating-session.service.ts`;
  - `features/salon/**`, `features/simulator/**`, `features/results/**` y `features/behind/**`;
  - `features/rules/**`, creado en la auditoría de cierre.
- **Herramientas y guiones:**
  - `tools/medir-api.mjs` y `scripts/iniciar.ps1`;
  - `tools/auditar-cierre.mjs` y `tools/servir-dist.mjs`, creados en la auditoría.
- **Documentos:**
  - `API_CONTRACT`, `BACKEND_ARCHITECTURE`, `BACKTRACKING_ALGORITHM`, `BACKTRACKING_COMPLEXITY`, `DESKTOP_TRACE`;
  - `ISOMETRIC_SCENE_SPEC`, `SCENE_COORDINATE_SYSTEM`, `SCENE_RENDERING_ARCHITECTURE`, `SCENE_ASSET_CATALOG`;
  - `PERFORMANCE_REPORT`, `TEST_REPORT`, `RUNBOOK`, `USER_MANUAL`;
  - `PROFESSOR_QUESTIONS`, `PRESENTATION_GUIDE` y este `FINAL_DELIVERY`.
- **Evidencia:** `docs/evidence/` (`performance/`, `cierre/` y los registros `verificacion-2026-12-04-*.log`).

## 6. Archivos modificados

- **Frontend:**
  - `app.config.ts`, porque el puerto pasa a `HttpSeatingEngine`;
  - `app.routes.ts` y `core/navigation/program.ts`;
  - `wedding-data.service.ts`, que ahora es editable y se persiste;
  - `relationship-map.scss`, por un desbordamiento en móvil;
  - `shared/components/state-badge`.
  - En la auditoría de cierre cambiaron además `conflicts.data.ts` y `salon/model/demo-data.ts`.
- **Documentos:**
  - `PRODUCT_SPEC`, `IMPLEMENTATION_PLAN`, `PROJECT_STATUS`, `FRONTEND_ARCHITECTURE`;
  - `TRACE_EVENT_CONTRACT`, que ahora incluye el contrato de eventos reales del motor;
  - `WEDDING_RESTRICTIONS`, `RUNBOOK`.
- **Pruebas:** no se eliminó ninguna. Las 86 pruebas de frontend de la Fase 04 siguen dentro de las 125.

## 7. Algoritmo implementado

Las cuatro preguntas de la metodología del profesor:
- en cada casilla va `sol[pos]`, la mesa del invitado `orden[pos]`;
- la solución está completa cuando `pos == n`;
- las opciones son las m mesas, empezando por la anterior al reorganizar;
- las restricciones son las de §8.

Hay dos versiones:
- **`BacktrackingBasico`**, la de pizarra: orden natural y primera solución.
- **`MotorBacktracking`**, la definitiva:
  - orden heurístico: los más restringidos primero;
  - validación parcial antes de la llamada recursiva;
  - unión anticipada;
  - ramificación y poda por costo con la cota inferior `movimientosInevitables`;
  - deshacer exacto, comprobado por `RestauracionTest`;
  - límites de nodos y tiempo, cancelación y traza acotada.

Antes de buscar, `ConstructorProblema` demuestra imposibilidades sin buscar: `CAPACIDAD_INSUFICIENTE`,
`UNION_CONTRADICTORIA`, `GRUPO_DEMASIADO_GRANDE`, `SIN_MESA_PERMITIDA` y `SIN_MESAS`. Después de buscar,
`ValidadorSolucion` revisa la solución sin reutilizar el código de la búsqueda.

Detalle en `BACKTRACKING_ALGORITHM.md` y `DESKTOP_TRACE.md` (4 pruebas de escritorio, la 4.ª con reorganización real).

## 8. Restricciones implementadas

| Restricción | Dónde se poda |
|---|---|
| Capacidad | `CAPACIDAD` |
| Zona (evitar / solo) | `UBICACION` |
| Conflicto normal | `INCOMPATIBILIDAD` |
| Conflicto grave: tampoco en mesas vecinas | `VECINDAD` |
| Unión obligatoria y menor con responsable, incluida la unión transitiva | `UNION` |
| Reorganización: la rama no mejora la mejor conocida | `COSTO` |

La lista viva de la boda se consulta en `/reglas` y se documenta en `WEDDING_RESTRICTIONS.md`.

## 9. Estrategias de optimización

- Orden heurístico: en la boda, 19 885 llamadas de la versión básica contra 41 de la definitiva.
- Al reorganizar, probar primero la mesa anterior de cada invitado.
- Unión anticipada: si el grupo no cabe en la mesa, se poda en el momento.
- Ramificación y poda con una cota inferior válida.
- Análisis previo sin búsqueda.
- «Primer intento» de ubicación directa para cada invitado nuevo.

La optimalidad se comprobó en 120 casos generados con `Random(20261203)`, una semilla fija y reproducible, contra una
enumeración exhaustiva independiente.

## 10. Resultados del caso inicial

`BodaInicialTest` y, en el navegador, `evidence/cierre/boda.json`:
- estado `SOLUCION_ENCONTRADA`;
- 41 llamadas, 154 opciones, 40 asignaciones y 114 podas (capacidad 93, incompatibilidad 7, unión 5, ubicación 4,
  vecindad 5);
- 0 retrocesos y 431 eventos;
- validación independiente: válida y completa (`validacion-boda.json`).

La versión básica encuentra la primera solución en 19 885 llamadas con 19 844 retrocesos.

**Universo completo (petición real de Angular, `boda.json`):** 40 invitados, 8 mesas de 6 sillas (48 puestos), 26
conflictos (22 normales y 4 graves), 10 uniones (8 parejas y 2 menores con su adulto) y 2 reglas de zona (evitar
«cerca de los novios»). Tiempo del motor: 4 ms en esa corrida y 3 ms cuando la repetí yo en el navegador el 2026-12-04
(entre las 06:10 y las 06:15), con las mismas llamadas, opciones y podas. No se quitó ninguna restricción.

| Mesa | Zona | Ocupación | Invitados |
|---|---|---|---|
| 1 | Cerca de los novios | 6/6 | Roberto, Marcela, Daniela, Andrés, Jorge, Sandra |
| 2 | Cerca de los novios | 6/6 | Camila, Teresa, Eduardo, Sofía, Isabella, Martín |
| 3 | Centro | 6/6 | Nicolás, Mariana, Gloria, Alberto, Samuel, Juliana |
| 4 | Fondo | 6/6 | Patricia, Fernando, Mauricio, Beatriz, Óscar, Manuela |
| 5 | Centro | 6/6 | Claudia, Ricardo, Lucía, Salomé, Catalina, Gabriela |
| 6 | Fondo | 6/6 | Felipe, Verónica, Valeria, Alejandra, Daniel, Viviana |
| 7 | Fondo | 4/6 | Esteban, Santiago, Carolina, Hernán |
| 8 | Fondo | 0/6 | — |

## 10 bis. Auditoría del motor (cierre de continuidad)

Revisé `MotorBacktracking`, `Restricciones` y `BacktrackingBasico`. El código completo, con números de línea y
explicación, está en `CODIGO_ALGORITMO.md`.

| Elemento | Dónde | Resultado de la revisión |
|---|---|---|
| Caso base | `pos == p.n` (línea 126) | Correcto; al minimizar guarda una copia y sigue buscando |
| Ciclo de opciones | `for k < p.m` + `mesaCandidata` | Correcto; con «mesa anterior primero» es una permutación de las m mesas |
| Validación | `Restricciones.esValida` antes de bajar | Parcial y segura: solo usa invitados ya sentados |
| Asignación y retroceso | líneas 176–181 y 195–200 | Las 5 estructuras se deshacen en orden inverso; `RestauracionTest` lo comprueba |
| Capacidad, incompatibilidad, vecindad, unión, zona | `esValida`, líneas 34–52 | Correctas |
| Menores | Uniones de tipo `MENOR` | Entran en `juntos` como cualquier unión; un menor sin adulto da `MENOR_SIN_RESPONSABLE` antes de buscar |
| Poda por costo en la opción | `costo + costoOpcion ≥ mejorCosto` | Segura: los costos no son negativos |
| Poda por costo en el nodo | `costo + movimientosInevitables ≥ mejorCosto` | Segura: cada invitado contado se moverá en toda completación (argumento de monotonía en `BACKTRACKING_ALGORITHM.md` §4.3) |
| Límites y cancelación | `debeDetener` | Un límite da `LIMITE_SIN_SOLUCION` o `SOLUCION_SIN_OPTIMALIDAD`, nunca `SIN_SOLUCION` |
| Validación independiente | `ValidadorSolucion` | No reutiliza `Restricciones` |

**Cristina: por qué 0 movimientos es imposible.** Con 0 movimientos, Alejandra sigue en la mesa 6, que está llena, y la
unión obliga a Cristina a sentarse con ella. Las mesas 1 y 2 están en la zona que Cristina debe evitar, las 3 a 6 están
llenas y las 7 y 8, que tienen 8 puestos libres, la separan de Alejandra. Así que el mínimo es al menos 1. La solución
validada mueve exactamente a una persona (Viviana, de la mesa 6 a la 7), así que el mínimo es 1. Este argumento directo
no depende de la ramificación y poda, que llega al mismo resultado.

**Retrocesos de Cristina.** Son reales, pero hay que contarlos bien. La mejor solución aparece en el evento 187 de 823
y antes no hay ningún retroceso. Los 41 retrocesos y las 109 podas por costo son de la fase que demuestra el mínimo. No
se manipuló nada para que aparecieran. Los callejones sin salida antes de una solución se ven en la estrategia básica
(19 844 retrocesos) y en las pruebas de escritorio 2 y 3.

**Complejidad corregida.** La de tiempo al reorganizar decía O(mⁿ · m · n²), una cota correcta pero no ajustada. Ahora
dice O(mⁿ · n · (m + n)). La espacial lista todas las estructuras: O(n² + m² + n·m + E·n), con E = `maxEventos`
(`BACKTRACKING_COMPLEXITY.md`).

## 11. Resultados del invitado inesperado

**Cristina** (`cristina.json`):
- «Primer intento»: las 8 mesas no son válidas;
- resultado `OPTIMO_DEMOSTRADO` con 1 movimiento;
- 42 llamadas, 328 opciones, 287 podas (de ellas 109 por costo) y 41 retrocesos;
- validación correcta;
- en el salón, la mesa de cada invitado coincide con `cambios`.

Por qué el mínimo es 1 y dónde están los retrocesos: ver §10 bis.

**Invitada creada desde el formulario: «Leonor del Arrayán»** (`personalizada.json`):
- un conflicto grave, uno normal, una unión y una regla de zona;
- resultado `OPTIMO_DEMOSTRADO` con 1 movimiento y 43 llamadas;
- aparece en la galería, el expediente, el mapa y el salón.

**Invitado sin conflictos** (escenario B): 0 movimientos, con el óptimo demostrado.

## 12. Resultado de los escenarios sin solución

| Caso | Estado | Cómo se supo |
|---|---|---|
| 8 mesas de 4 sillas (32 puestos, 42 invitados) | `SIN_SOLUCION` | Sin buscar: `CAPACIDAD_INSUFICIENTE` |
| Unión que encadena personas en conflicto | `SIN_SOLUCION` | Sin buscar: `UNION_CONTRADICTORIA` |
| Roberto evita las tres zonas | `SIN_SOLUCION` | Sin buscar: `SIN_MESA_PERMITIDA` |
| 3 personas mutuamente incompatibles que solo pueden ocupar 2 mesas | `SIN_SOLUCION` | Buscando: árbol recorrido completo (5 llamadas, 4 retrocesos) |
| Básica con 1000 nodos | `LIMITE_SIN_SOLUCION` | «No está demostrado que no exista» |
| Búsqueda cancelada por el usuario | `CANCELADO` | 15 735 llamadas antes de cancelar |

El límite y la cancelación nunca se presentan como «sin solución».

## 13. Métricas reales

Todas las métricas salen de `Metricas` del motor y son exactas aunque la traza esté truncada:
- llamadas, opciones, asignaciones y retrocesos;
- podas por tipo;
- profundidad máxima, soluciones, mejor costo y milisegundos.

La traza guarda hasta 3000 eventos; `eventosTotales` y `trazaTruncada` indican si faltan. Ver §10–12 y
`TEST_REPORT.md` §2.

## 14. Resultados de frontend

- Vitest: 125/125 en 11 archivos, 0 omitidas y 0 advertencias (`evidence/definitiva-2026-12-04-0619-angular-test.log`).
  Antes del cierre eran 122/122 en 10 archivos; las 3 nuevas están en `guest-dossier.spec.ts`.
- Auditoría en el navegador: 14/14 comprobaciones, 0 peticiones a otros orígenes y 0 errores de página
  (`evidence/cierre/verificaciones.json`).

## 15. Resultados de backend

- Motor: 46/46.
- API: 6/6; la nueva, `rutaInexistenteDevuelve404YMetodoNoAdmitido405`.
- 0 fallos, 0 errores y 0 omitidas; BUILD SUCCESS con `mvn install`
  (`evidence/definitiva-2026-12-04-0619-maven-install.log`).

Las 9 líneas `WARNING` del registro vienen del JDK, no del código:
- `sun.misc.Unsafe`, de Maven 3.9 con el JDK 25;
- Mockito se carga como agente dinámico del JDK.

## 16. Pruebas ejecutadas

- Unitarias e integración: Java 46 + 6 y Vitest 125.
- Escenarios de aceptación A–K, todos cumplidos (`TEST_REPORT.md` §5).
- Auditoría de extremo a extremo, 14 comprobaciones (`TEST_REPORT.md` §7).
- 4 pruebas de escritorio con contadores comprobados por `PruebaEscritorioTest`.

## 17. Compilaciones

| Compilación | Resultado |
|---|---|
| `mvn -f backend/pom.xml install` | BUILD SUCCESS en 8,0 s; `api-1.0.0.jar` recompilado en `backend/api/target` |
| `npm run build` | 0 errores y 0 advertencias. Carga inicial 326,00 kB (87,56 kB transferidos); `behind-page` 28,98 kB |

## 18. Capturas reales

Son 61 imágenes en `docs/evidence/`. Entre ellas:
- las 13 vistas en 1440 y 375 px (`cierre/*-1440.png`, `*-375.png`), incluidas `/reglas`, el salón, el simulador,
  los resultados y «Detrás del algoritmo»;
- `salon-cristina.png`, `formulario.png`, `expediente.png` y `backend-apagado.png`.

Todas las generó un navegador real; ninguna se editó.

`revision-final/` tiene 13 capturas más, tomadas por mí en el panel del navegador (unos 800 px de ancho y 375 px en
modo móvil) durante el cierre de continuidad. Incluyen el antes y el después de dos de las correcciones: el expediente
de Cristina y la ayuda del salón en móvil.

## 19. Mediciones de rendimiento

| Medición | Valor | Fuente |
|---|---|---|
| API, mediana (3 casos) | 15,0 / 14,8 / 14,8 ms | `evidence/performance/api-2026-12-03.txt` |
| Salón en reposo | 59,9 fps | `PERFORMANCE_REPORT.md` §3 |
| Salón con 40 personajes caminando, producción, Chrome visible | 59,2 fps (1018 fotogramas en 17,2 s) | `evidence/cierre/animacion.json` |
| Prototipo SVG frente a híbrido | Tabla original | `evidence/performance/prototipo-salon-2026-12-03.md` |

Hay tres salvedades:
- **Rondas perdidas.** Las rondas descartadas del prototipo no conservaron sus cifras; se informa la pérdida y no se
  reconstruyen.
- **Corridas inválidas.** Las corridas de 3,5 fps fueron inválidas porque la pestaña estaba oculta.
- **Medición única.** La de 59,2 fps es una sola corrida.

## 20. Documentación

Hay 27 documentos en `docs/`. El nuevo es `CODIGO_ALGORITMO.md`, con el código del motor, sus números de línea y la
explicación de cada bloque:
- **Producto y estado:** `PRODUCT_SPEC`, `IMPLEMENTATION_PLAN`, `PROJECT_STATUS`.
- **Arquitectura:** `FRONTEND_ARCHITECTURE`, `BACKEND_ARCHITECTURE`, `API_CONTRACT`, `TRACE_EVENT_CONTRACT`.
- **Algoritmo:** `BACKTRACKING_ALGORITHM`, `CODIGO_ALGORITMO`, `BACKTRACKING_COMPLEXITY`, `DESKTOP_TRACE`,
  `BACKTRACKING_EDUCATIONAL_SPEC`, `EDUCATIONAL_SCENARIOS`.
- **Escena:** `ISOMETRIC_SCENE_SPEC`, `SCENE_COORDINATE_SYSTEM`, `SCENE_RENDERING_ARCHITECTURE`, `SCENE_ASSET_CATALOG`.
- **Diseño y datos:** `DESIGN_SYSTEM`, `CHARACTER_CATALOG`, `WEDDING_RESTRICTIONS`.
- **Calidad:** `TEST_REPORT`, `PERFORMANCE_REPORT`.
- **Uso:** `RUNBOOK`, `USER_MANUAL`.
- **Sustentación:** `PRESENTATION_GUIDE`, `PROFESSOR_QUESTIONS`.
- **Entrega:** `FINAL_DELIVERY`.

En la aplicación, `/detras-del-algoritmo` tiene las 23 secciones de §44.

## 21. Comandos de inicio

```powershell
powershell -ExecutionPolicy Bypass -File scripts\iniciar.ps1
```

| Opción | Efecto |
|---|---|
| `-Compilar` | Recompila el backend |
| `-SoloApi` | Arranca solo la API |
| `-Produccion` | Sirve `dist` (requiere `npm run build`) |
| `-PuertoWeb` y `-PuertoApi` | Cambian los puertos; solo junto con `-Produccion` |

Arranque manual y resolución de problemas: `RUNBOOK.md`.

## 22. URL del frontend

http://localhost:4200, el servidor de desarrollo. Con `-Produccion` es http://127.0.0.1:4200 o el puerto elegido.

## 23. URL del backend

http://localhost:8080/api. Las rutas son:
- `GET /api/health`;
- `POST /api/seating/validate`, `/solve`, `/reorganize` y `/validate-solution`;
- `POST /api/seating/jobs`, `GET /api/seating/jobs/{id}` y `DELETE /api/seating/jobs/{id}`.

## 24. Guía de sustentación

`PRESENTATION_GUIDE.md` contiene:
- el reparto entre los 4 integrantes;
- el guion de 18 pasos de §48 y una demostración reducida;
- el reto del profesor que inventa una persona.

`PROFESSOR_QUESTIONS.md` responde todas las preguntas de §46.

## 25. Limitaciones pendientes

- **Accesibilidad:** no se probó con lector de pantalla ni se hizo una auditoría Lighthouse.
- **Navegadores:** solo se probó Chromium.
- **«Vaciar el salón»:** el botón ya se deshabilita con la escena ocupada, pero no hay una prueba automática que lo
  cubra.
- **Cancelación:** su comprobación en el navegador depende del tiempo. Si el motor terminara antes del clic, fallaría.
- **Evidencia del navegador:** la auditoría de 14 comprobaciones es una sola corrida en una máquina y no pude repetirla,
  porque Playwright no está instalado y no lo añadí como dependencia. Repetí a mano en el navegador el caso inicial,
  Cristina, el salón y el backend apagado, con las mismas cifras. No repetí a mano la invitada personalizada, la
  cancelación, el límite ni los casos sin solución desde la interfaz; para esos cuento con la auditoría y las pruebas
  Java.
- **Móvil:** a 375 px el salón y el mapa de relaciones caben, pero se ven pequeños: hay que ampliar para leer nombres.
- **Rótulos del salón:** algunos rótulos de mesa tapan en parte la cabeza de los personajes de la fila de atrás.
- **Aleatoriedad:** solo hay tres fuentes, todas declaradas:
  - la semilla fija `Random(20261203)` de la prueba exhaustiva;
  - los ids de trabajo `UUID.randomUUID()` de la API;
  - el xorshift con semilla fija de las vetas decorativas del mármol.

  Ninguna interviene en las decisiones del motor.
- **Ruta larga en Windows:** obliga a usar los guiones npm, que pasan por `tools/ng.mjs`.

## 26. Decisiones tomadas

- El motor está separado de Spring y la API es delgada. Así las pruebas del algoritmo no levantan servidor.
- Los trabajos son asíncronos y cancelables, en lugar de peticiones bloqueantes.
- El costo es «quien ya estaba sentado cambia de mesa». El invitado nuevo y los retirados no cuentan.
- La optimalidad solo se declara si el árbol podado se recorrió completo; con un límite, el estado es
  `SOLUCION_SIN_OPTIMALIDAD`.
- La escena es híbrida SVG + DOM y no usa motor de juego, tras medir un prototipo. Los personajes solo se mueven en
  la capa confirmada.
- Ningún cálculo de respaldo en TypeScript: si la API cae, la interfaz lo dice.
- Las demostraciones están agrupadas y rotuladas «no usan el motor».
- Se conservó todo el trabajo previo y el de la auditoría de cierre, aunque yo no lo hubiera escrito.

## 27. Criterios de aceptación (§51)

| Criterio | Clasificación | Evidencia |
|---|---|---|
| **Diseño** | | |
| Identidad «Romance y caos» conservada | Cumplido y verificado | Capturas `cierre/*-1440.png`; tokens de `DESIGN_SYSTEM.md` |
| La navegación funciona | Cumplido y verificado | `pantallas.json`: 13 vistas cargan con su título |
| Personajes diferenciables | Cumplido y verificado | `appearance-diversity.spec.ts` |
| El salón isométrico funciona | Cumplido y verificado | Auditoría: «40 personajes en movimiento», `salon-cristina.png` |
| Mesas e invitados seleccionables | Cumplido y verificado | Lista del salón con un botón por invitado (la usa la auditoría); selección en escena, fase 05 |
| Responsive | Cumplido y verificado | 13 vistas × 5 tamaños sin desbordamiento horizontal |
| **Funcionalidad** | | |
| Crear invitados personalizados | Cumplido y verificado | `personalizada.json` |
| Registrar nuevos conflictos | Cumplido y verificado | «Cambio de conflicto invalida el resultado anterior» |
| Modificar capacidades | Cumplido y verificado | `capacidad.json` |
| Consultar relaciones | Cumplido y verificado | Mapa con `?invitado=` de la invitada nueva |
| Distribución inicial válida | Cumplido y verificado | `boda.json`, `validacion-boda.json` |
| Reorganizar la boda | Cumplido y verificado | `cristina.json` |
| Comparar distribuciones | Cumplido y verificado | `/resultados`; estado «desactualizada» comprobado |
| Visualizar movimientos definitivos | Cumplido y verificado | Mesas del salón iguales a `cambios` |
| Casos sin solución y búsquedas interrumpidas | Cumplido y verificado | §12 |
| **Algoritmo** | | |
| Backtracking en Java | Cumplido y verificado | `backend/motor` |
| Caso base | Cumplido y verificado | `pos == p.n`; `DESKTOP_TRACE.md` |
| Recursividad | Cumplido y verificado | `backtracking(pos + 1, nodo)` |
| Múltiples opciones | Cumplido y verificado | `for` sobre m mesas |
| Restricciones simultáneas | Cumplido y verificado | `MotorTest` › Restricciones (14) |
| Poda | Cumplido y verificado | Podas por tipo en las métricas |
| Retroceso | Cumplido y verificado | Prueba de escritorio 2 (8 retrocesos), Cristina (41) |
| Restauración correcta del estado | Cumplido y verificado | `RestauracionTest` |
| Optimización de movimientos | Cumplido y verificado | Ramificación y poda; 120 casos contra la enumeración exhaustiva |
| Optimalidad comunicada correctamente | Cumplido y verificado | `OPTIMO_DEMOSTRADO` frente a `SOLUCION_SIN_OPTIMALIDAD`; textos de `ESTADO_TEXTO` |
| Validación independiente | Cumplido y verificado | `ValidadorSolucion`; `validate-solution` en la auditoría |
| **Integración** | | |
| Angular se comunica realmente con Java | Cumplido y verificado | Solicitudes `/jobs` guardadas en `cierre/*.json` |
| Métricas de la ejecución real | Cumplido y verificado | Coinciden con las pruebas Java |
| Asignaciones del motor | Cumplido y verificado | No hay búsqueda en TypeScript; la escena lee `SeatingSessionService` |
| Eventos reales | Cumplido y verificado | `Evento` / `TipoEvento`; visualizador y «Reproducir la traza real» |
| Resultados no escritos a mano | Cumplido y verificado | Las cifras de «Detrás» y de los informes remiten a los registros |
| Demostraciones diferenciadas | Cumplido y verificado | Grupo «Demostraciones (no usan el motor)»; `/aprende` rotulado como educativo |
| **Calidad** | | |
| El frontend compila | Cumplido y verificado | `definitiva-2026-12-04-0619-angular-build.log` |
| El backend compila | Cumplido y verificado | `definitiva-2026-12-04-0619-maven-install.log` |
| Las pruebas pasan | Cumplido y verificado | 46 + 6 + 125 |
| Sin regresiones críticas | Cumplido y verificado (dentro de lo que cubren las pruebas y la auditoría) | §14–16 |
| Evidencias reales | Cumplido y verificado | `docs/evidence/` |
| Documentación | Cumplido y verificado | §20 |
| Guía de ejecución | Cumplido y verificado | `RUNBOOK.md`; `iniciar.ps1` sin errores de sintaxis |
| Guía de sustentación | Cumplido y verificado | `PRESENTATION_GUIDE.md`, `PROFESSOR_QUESTIONS.md` |
| **Fuera de §51** | | |
| Lector de pantalla / Lighthouse | Pendiente | — |
| Navegadores distintos de Chromium | Pendiente | — |
| Prueba automática de «Vaciar el salón» deshabilitado | Pendiente | Corrección presente en `salon-page.html` |

## 28. Cierre de continuidad (2026-12-04, 06:00–06:25)

Directiva «Continuidad final». No hubo cambios de otros procesos desde las 04:08: la carpeta de evidencias y los
documentos no tenían archivos posteriores.

### 28.1 Defectos encontrados y corregidos

| Defecto | Cómo se encontró | Corrección | Comprobación |
|---|---|---|---|
| El expediente decía «Mesa asignada: Sin asignar» aunque el motor ya había sentado a la persona | Revisión en el navegador: Cristina en la mesa 6 y el expediente «Sin asignar» (`revision-final/05a`) | `guest-dossier.ts` lee la distribución **vigente** de `SeatingSessionService`; si los datos cambiaron, no la presenta como válida y lo dice | 3 pruebas en `guest-dossier.spec.ts`; `revision-final/05b` muestra «Mesa 6» |
| La API respondía 500 `ERROR_INTERNO` a una ruta inexistente o a un método no admitido | `GET /` en la API | `ManejadorErrores`: 404 `NO_ENCONTRADO` y 405 `ENTRADA_INVALIDA` | `ApiTest.rutaInexistenteDevuelve404YMetodoNoAdmitido405`; 404 observado en el navegador |
| A 375 px, la ayuda del salón se montaba sobre los controles de la cámara | Captura `cierre/salon-375.png` | `hall-scene.scss`: en pantallas estrechas la ayuda pasa arriba | Medido en el navegador: sin intersección (`revision-final/09`) |
| La cabecera «Después» de la tabla de resultados se partía en «Despu/és» a 375 px | Captura `cierre/resultados-375.png` | `comparison-view.scss`: las cabeceras no se parten | Medido: las 4 cabeceras con la misma altura y sin desplazamiento horizontal |

Correcciones de documentación:
- fundamento de la cota inferior y demostración de que Cristina no cabe con 0 movimientos (§10 bis);
- complejidad temporal ajustada y espacial completa, también en «Detrás del algoritmo»;
- `CODIGO_ALGORITMO.md` nuevo;
- comentario desactualizado en `tables.data.ts` («vecindad provisional hasta la fase 05»).

### 28.2 Informe en 24 puntos

| # | Punto | Dónde |
|---|---|---|
| 1 | Resumen ejecutivo | §1 |
| 2 | Estado de cada fase | §2 |
| 3 | Funcionalidades implementadas | §2, §8, §11 y `PRODUCT_SPEC.md` |
| 4 | Arquitectura final | §3 |
| 5 | Motor Java | §7 y §10 bis; `CODIGO_ALGORITMO.md` |
| 6 | Restricciones | §8 y `/reglas` |
| 7 | Caso inicial de 40 invitados | §10: distribución completa, tiempo, opciones, llamadas, podas, retrocesos y validación |
| 8 | Invitado inesperado | §11 |
| 9 | Invitado personalizado | §11 («Leonor del Arrayán»): galería, expediente, mapa, lista, salón, solicitud y resultado |
| 10 | Reorganización mínima | §10 bis: argumento directo y ramificación y poda |
| 11 | Casos sin solución | §12 |
| 12 | Integración real | §27 «Integración»; peticiones `/api/seating/jobs` observadas en el navegador |
| 13 | Resultados de pruebas | §14–16 y la tabla de abajo |
| 14 | Compilaciones | §17 |
| 15 | Rendimiento | §19 |
| 16 | Capturas | §18 |
| 17 | Documentación | §20 |
| 18 | Comandos de ejecución | §21 y la tabla de abajo |
| 19 | URL del frontend | §22 |
| 20 | URL del backend | §23 |
| 21 | Guía de sustentación | §24 |
| 22 | Limitaciones | §25 |
| 23 | Requisitos pendientes | §28.4 |
| 24 | Criterios de aceptación | §27 y §28.4 |

### 28.3 Pruebas y comandos de la verificación definitiva

| Comando | Ejecutadas | Aprobadas | Fallidas | Omitidas | Advertencias | Errores |
|---|---|---|---|---|---|---|
| `npm test -- --watch=false` | 125 (11 archivos) | 125 | 0 | 0 | 0 | 0 |
| `npm run build` | — | — | — | — | 0 | 0 |
| `mvn -f backend/pom.xml install` (motor) | 46 | 46 | 0 | 0 | 9 líneas del JDK en total | 0 |
| `mvn -f backend/pom.xml install` (API) | 6 | 6 | 0 | 0 | (mismas) | 0 |

Ninguna prueba se eliminó. Registros: `evidence/definitiva-2026-12-04-0619-*.log`.

### 28.4 Criterios de esta directiva

| Criterio | Clasificación | Evidencia |
|---|---|---|
| Ninguna pantalla obligatoria reservada; `/reglas` completa con datos reales | Cumplido y verificado | `/reglas` observada; lee `WeddingDataService` |
| Motor auditado: caso base, opciones, validación, recursividad, poda, retroceso, restauración | Cumplido y verificado | §10 bis; `RestauracionTest` |
| La poda por costo no descarta soluciones mejores | Cumplido y verificado | Argumento de monotonía; 120 casos contra la enumeración exhaustiva |
| Cristina: imposibilidad de 0 movimientos demostrada | Cumplido y verificado | §10 bis; las 8 razones del «Primer intento» |
| Universo completo de 40 invitados | Cumplido y verificado | §10; repetido por mí en el navegador |
| Escenario de sustentación repetible con reorganización obligada | Cumplido y verificado | Cristina, repetido con las mismas cifras |
| Retrocesos reales en ese escenario | Cumplido y verificado, con matiz | Solo en la fase que demuestra el mínimo (§10 bis) |
| Invitado personalizado de extremo a extremo desde Angular | Cumplido y verificado (auditoría) | `personalizada.json`; no lo repetí a mano |
| Negativos: capacidad, contradicción, sin zona, sin solución, límite, datos incorrectos | Cumplido y verificado (auditoría y pruebas Java) | §12, `negativos.json` |
| Backend desconectado sin datos perdidos ni resultado sustituto | Cumplido y verificado | Repetido por mí (`revision-final/12`) |
| Distribución invalidada por cambios no se muestra como válida | Cumplido y verificado | Auditoría; ahora también en el expediente (prueba nueva) |
| Revisión visual de las 13 pantallas | Cumplido y verificado | 13 vistas observadas (capturas de la auditoría a 1440 y 375 px; mías a unos 800 y 375 px) |
| Pruebas y compilaciones re-ejecutadas | Cumplido y verificado | §28.3 |
| Funciona sin Internet | Cumplido y verificado | 0 peticiones externas en la auditoría; fuentes locales; ver §21 |
| Documentación académica completa | Cumplido y verificado | `CODIGO_ALGORITMO`, `BACKTRACKING_*`, `DESKTOP_TRACE`, `PROFESSOR_QUESTIONS`, `PRESENTATION_GUIDE` (reparto entre los 4 integrantes) |
| Lector de pantalla / Lighthouse | Pendiente | — |
| Navegadores distintos de Chromium | Pendiente | — |
| Prueba automática de «Vaciar el salón» deshabilitado | Pendiente | — |
| Repetición de la auditoría automática de 14 comprobaciones | Bloqueado | Playwright no está instalado; instalarlo es una descarga y una dependencia nueva |

Ninguno de los pendientes es crítico para la sustentación: el motor, la reorganización, la integración y la
documentación están verificados. Aun así no están hechos y se informan como tales.
