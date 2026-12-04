# Informe de pruebas — 2026-12-03

Las cifras de este documento salen de los informes de las propias herramientas (Surefire, Vitest, `ng build`) y de
observaciones en el navegador. Lo que no se probó se dice expresamente en la sección 6.

## 1. Resumen

| Conjunto | Pruebas | Resultado | Cómo ejecutarlo |
|---|---|---|---|
| Motor Java (`backend/motor`) | 46 | 46 aprobadas, 0 fallos | `mvn -f backend/pom.xml test` |
| API Spring Boot (`backend/api`) | 6 | 6 aprobadas, 0 fallos | ídem |
| Frontend (Vitest, 11 archivos) | 125 | 125 aprobadas, 0 omitidas | `npm test -- --watch=false` |
| Compilación de producción Angular | — | sin errores ni advertencias | `npm run build` |

El backend se ejecutó por última vez con `mvn install` (BUILD SUCCESS) después de añadir la prueba de escritorio 4.
El frontend se volvió a probar y compilar el 2026-12-04, después de ampliar «Detrás del algoritmo» a 23 secciones:
122/122 en 10 archivos y compilación limpia (inicial 325,87 kB; `behind-page` 28,82 kB).

**Última verificación completa (2026-12-04 04:04, después de la auditoría de cierre y de `/reglas`).** Frontend
122/122, compilación de producción sin errores (inicial 326,01 kB), motor 46/46, API 5/5, BUILD SUCCESS. Registros en
`docs/evidence/verificacion-2026-12-04-{angular-test,angular-build,maven}.log`.

**Verificación definitiva (2026-12-04 06:19, cierre de continuidad).** Frontend 125/125 en 11 archivos, compilación
de producción con 0 errores y 0 advertencias (inicial 326,00 kB), motor 46/46, API 6/6, `mvn install` BUILD SUCCESS.
Registros en `docs/evidence/definitiva-2026-12-04-0619-{angular-test,angular-build,maven-install}.log`. Las pruebas
nuevas son 3 en `guest-dossier.spec.ts` (mesa vigente en el expediente) y 1 en `ApiTest` (404 y 405). No se eliminó
ninguna.

Avisos no bloqueantes del log de Maven:
- `sun.misc.Unsafe`, de Maven 3.9 con el JDK 25;
- Mockito pide cargarse como agente del JDK, en `ApiTest`.

## 2. Motor Java (46)

| Clase | Pruebas | Qué cubre |
|---|---|---|
| `MotorTest` › Casos básicos | 5 | Problema vacío, sin mesas, 1 invitado / 1 mesa, una mesa con varios, capacidad insuficiente demostrada sin buscar |
| `MotorTest` › Restricciones | 14 | Incompatibles, conflicto grave y mesas vecinas, unión obligatoria, unión contradictoria directa y transitiva, unión que no cabe, reglas de zona, invitado sin mesa permitida, menor con y sin responsable, ids duplicados, referencias inexistentes, incompatibles sin alternativa (sin solución tras buscar) |
| `MotorTest` › Reorganización | 7 | Invitado ubicable sin mover a nadie, invitado que obliga a 1 movimiento, varios movimientos, conflicto nuevo que invalida la distribución anterior, mesa nueva que hace posible resolver, invitado imposible (se conserva la anterior), retirado que no cuenta como movimiento |
| `MotorTest` › Control de ejecución y eventos | 5 | Cancelación, límite de nodos que no se confunde con «sin solución», límite en reorganización (`SOLUCION_SIN_OPTIMALIDAD`), integridad de eventos y métricas, traza acotada con métricas exactas |
| `MotorTest` › Validación independiente | 2 | Capacidad excedida, mesa inexistente y ausencias |
| `MotorTest` › Comparación con enumeración exhaustiva | 1 | 120 casos (4–7 invitados, 2–3 mesas). Para cada caso compara existencia (básica y definitiva) y mínimo de movimientos con `Exhaustivo.java`. Casos generados con `Random(20261203)`: semilla fija y reproducible |
| `BodaInicialTest` | 5 | Boda real: escenarios A (optimizada y básica), B, D y F |
| `RestauracionTest` | 3 | Estado restaurado tras búsqueda sin solución, copia de la mejor solución, básica y definitiva coinciden |
| `PruebaEscritorioTest` | 4 | Los contadores exactos de `DESKTOP_TRACE.md`. La 4.ª es una reorganización con el motor definitivo: orden, distribución, 1 movimiento demostrado y 35 eventos |

### Cifras impresas por `BodaInicialTest` (boda de 40 invitados, 8 mesas)

| Caso | Estado | Mov. | Llamadas | Opciones | Asign. | Podas | Retrocesos | Eventos |
|---|---|---|---|---|---|---|---|---|
| A optimizado | SOLUCION_ENCONTRADA | — | 41 | 154 | 40 | 114 | 0 | 431 |
| A básico | SOLUCION_ENCONTRADA | — | 19 885 | 158 906 | 19 884 | 139 022 | 19 844 | sin traza |
| B invitado sin conflictos | OPTIMO_DEMOSTRADO | 0 | 42 | 328 | 41 | 287 | 41 | 823 |
| D Cristina | OPTIMO_DEMOSTRADO | 1 | 42 | 328 | 41 | 287 | 41 | 823 |

**Desglose de podas.**
- A optimizado: capacidad 93, incompatibilidad 7, unión 5, ubicación 4, vecindad 5.
- D Cristina: capacidad 90, incompatibilidad 9, unión 67, ubicación 6, vecindad 6, costo 109.
- Cristina **no** cabe directamente (`ubicación directa posible = false`), por eso hace falta 1 movimiento.

## 3. API (6)

`ApiTest` levanta Spring Boot completo y prueba:
- `/api/health`;
- `/seating/solve` y `/seating/reorganize` con la boda inicial;
- JSON inválido → 400 `ENTRADA_INVALIDA`;
- un trabajo asíncrono hasta terminar;
- ruta inexistente → 404 `NO_ENCONTRADO` y método no admitido → 405 `ENTRADA_INVALIDA` (cierre de continuidad).

## 4. Frontend (125)

| Archivo | Pruebas |
|---|---|
| `lab/model/scenarios.spec.ts` | 45 |
| `core/services/wedding-data.service.spec.ts` | 18 |
| `salon/model/salon-model.spec.ts` | 18 |
| `data/data-integrity.spec.ts` | 9 |
| `relationships/map-layout.spec.ts` | 8 |
| `lab/lab-page.spec.ts` | 8 |
| `characters/gallery/gallery-query.spec.ts` | 7 |
| `lab/model/lab-player.spec.ts` | 4 |
| `lab/sections/sections.spec.ts` | 3 |
| `data/appearance-diversity.spec.ts` | 2 |
| `characters/guest-dossier/guest-dossier.spec.ts` | 3 (cierre de continuidad) |

`wedding-data.service.spec.ts` es nuevo en esta fase. Cubre:
- ids estables que no se reutilizan;
- conflictos simétricos y rechazo de duplicados y contradicciones;
- menor con adulto;
- borrado en cascada;
- aviso de capacidad;
- agregar y quitar mesas con el anillo restaurado;
- `tableNumber` por índice;
- exportación de «preferir» como `SOLO`;
- persistencia y restablecer;
- la sorpresa Cristina;
- el mapeo de errores HTTP (`toEngineError`).

## 5. Escenarios de aceptación (Fase 11)

| Esc. | Descripción | Evidencia | Resultado |
|---|---|---|---|
| A | Boda inicial, todas las restricciones comprobadas | `BodaInicialTest`, validador independiente; también en el navegador | Cumplido |
| B | Invitado sin conflictos: nadie se mueve | `BodaInicialTest.escenarioB` (0 movimientos, óptimo demostrado) | Cumplido |
| C | Hay sillas libres pero el invitado no cabe directamente; al menos 1 movimiento | `MotorTest.invitadoQueObligaAReorganizarConUnMovimiento`; en la boda real lo cumple Cristina (D) | Cumplido |
| D | Cristina, sin suponer que obliga a reorganizar | `escenarioD_cristina`: se comprueba la ubicación directa (falsa) y luego el mínimo (1). Repetido en el navegador desde `/simulador` | Cumplido |
| E | Invitado imposible: informar sin retirar a nadie ni cambiar reglas | `MotorTest.invitadoImposibleConservaLaAnterior`, `invitadoSinMesaPermitida` | Cumplido (Java) |
| F | Capacidad agotada | `escenarioF_capacidadAgotada`; prueba de frontend «32 sillas para 40 invitados»; en el navegador (auditoría de cierre), las 8 mesas a 4 sillas → `SIN_SOLUCION` con `CAPACIDAD_INSUFICIENTE` («Hay 42 invitados y solo 32 puestos.»), sin llamadas recursivas, y el salón no sienta a nadie (`evidence/cierre/capacidad.json`) | Cumplido |
| G | Mesa nueva y nueva ejecución | Navegador, 2026-12-04 04:25 UTC: «Se agregó la mesa 9» → 54 sillas para 43 invitados → reorganizar: `OPTIMO_DEMOSTRADO`, 0 movimientos, 44 llamadas, 949 eventos, validación independiente correcta. También `MotorTest.nuevaMesaPermiteResolver` | Cumplido |
| H | Conflicto nuevo entre compañeros de mesa invalida la distribución | `MotorTest.conflictoNuevoInvalidaLaDistribucionAnterior` (`anteriorValida = false`) | Cumplido |
| I | Unión contradictoria | Navegador: invitada personalizada «Profesora Ramírez» (id 43) con uniones que encadenan a personas en conflicto → la interfaz avisa al guardar y el motor responde «Demostrado sin buscar» con tres hallazgos `UNION_CONTRADICTORIA`. También `unionContradictoriaSeDetecta` y `unionTransitivaContradictoria` | Cumplido |
| J | Invitado personalizado en galería, expediente, mapa, salón y motor | Navegador: el invitado creado desde «Tenemos un pequeño problema...» apareció en galería, expediente, mapa y salón, y en la configuración enviada a Java (contador «Invitados 44» en el motor) | Cumplido |
| K | Caso pequeño con mínimo igual al de una búsqueda exhaustiva | `existenciaYOptimalidadEnProblemasAleatorios` (120 casos); nivel 5 de `/aprende` (2 movimientos sobre 2 187 asignaciones) | Cumplido |

**Otras comprobaciones en el navegador.**
- **API apagada.** La interfaz muestra «Motor Java no disponible» y «No se pudo contactar con el motor Java. Ninguna
  distribución se calcula en el navegador.», y el resultado queda como «Error de comunicación con el motor».
- **Auditoría adaptable.** 11 rutas × 5 tamaños (1920×1080, 1440×900, 1366×768, 768×1024, 375×812) sin desbordamiento
  horizontal. Se encontró y corrigió un desbordamiento del mapa de relaciones en móvil.

## 6. Pendientes registrados antes de la auditoría de cierre

- **Cancelación desde la interfaz.** No se pulsó «Cancelar» durante una búsqueda real: con la boda, el motor termina en
  milisegundos. La cancelación está cubierta por `MotorTest.cancelacion` y por la ruta `DELETE /jobs/{id}`.
- **Estrategia BÁSICA desde la interfaz.** No se ejecutó; sí por API (`tools/medir-api.mjs`) y en Java.
- **Escenario F en el navegador.** No se repitió; está cubierto en Java y en una prueba unitaria del frontend.
- **FPS del salón con personajes caminando.** No hay una medición válida. Ver `PERFORMANCE_REPORT.md`.
- **Lector de pantalla y Lighthouse.** No se hicieron.
- **Navegadores distintos de Chromium.** No se probaron.
- **Botón «Vaciar el salón».** Sigue habilitado mientras la escena está ocupada (otros botones se deshabilitan). No se
  analizó qué ocurre si se pulsa en ese momento; queda anotado como posible defecto.

Estado de cada punto después de la auditoría (§7):

| Punto | Estado |
|---|---|
| Cancelación desde la interfaz | Resuelto: probado en el navegador |
| Estrategia BÁSICA desde la interfaz | Resuelto: probada en el navegador, con límite |
| Escenario F en el navegador | Resuelto |
| FPS con personajes caminando | Resuelto: 59,2 fps, una corrida (`PERFORMANCE_REPORT.md` §3) |
| «Vaciar el salón» habilitado con la escena ocupada | Corregido en el código: `[disabled]="!!store.busy()"` en `salon-page.html`. No hay prueba automática de ese botón |
| Lector de pantalla y Lighthouse | Sigue pendiente |
| Navegadores distintos de Chromium | Sigue pendiente |

## 7. Auditoría de cierre en el navegador (2026-12-04)

`tools/auditar-cierre.mjs` (Playwright, requiere `PLAYWRIGHT_MODULE` o `playwright` instalado aparte; no es
dependencia del proyecto):
- levanta la API en `127.0.0.1:18080` y sirve la compilación de producción en `127.0.0.1:14200`;
- bloquea y registra cualquier petición a otro origen;
- maneja la interfaz como un usuario.

Resultado (`evidence/cierre/verificaciones.json`): **14 de 14 comprobaciones correctas**, 0 peticiones externas y 0
errores de página.

| Comprobación | Qué se verificó | Evidencia |
|---|---|---|
| Boda completa y validación independiente | 40 asignaciones; `validate-solution` → válida y completa | `boda.json`, `validacion-boda.json` |
| 40 personajes en movimiento | «Sentar según el motor» anima la escena; FPS medidos | `animacion.json` |
| Cristina, mínimo y retrocesos | 1 movimiento, `optimalidadDemostrada`, retrocesos > 0, las 8 mesas no válidas en el «Primer intento», validación correcta; el salón coincide con `cambios` | `cristina.json`, `salon-cristina.png` |
| Invitada personalizada desde Angular | «Leonor del Arrayán» con un conflicto grave, uno normal, una unión y una regla de zona → `OPTIMO_DEMOSTRADO`, 1 movimiento; aparece en galería, expediente, mapa y salón | `personalizada.json`, `formulario.png`, `expediente.png` |
| Rutas y resoluciones | 13 vistas × 5 tamaños sin desbordamiento horizontal, incluida `/reglas` | `pantallas.json`, capturas `*-1440.png` y `*-375.png` |
| Estrategia básica y límite | Básica con 1000 nodos → `LIMITE_SIN_SOLUCION` («No está demostrado que no exista») | `limite.json` |
| Capacidad agotada | Escenario F (ver §5) | `capacidad.json` |
| Entradas negativas HTTP | Unión contradictoria y sin zona → `SIN_SOLUCION`; invitado duplicado → `ENTRADA_INVALIDA` | `negativos.json` |
| Backend desconectado | Aviso «Backend apagado»; tras recargar se conservan los datos editados | `backend-apagado.png` |
| Entrada incorrecta y unión contradictoria | Unión consigo mismo rechazada en el formulario; unión 2–3 → `UNION_CONTRADICTORIA` | `union-ui.json` |
| Sin ubicación permitida | Roberto evita las tres zonas → `SIN_MESA_PERMITIDA` | `sin-zona-ui.json` |
| Cambio de conflicto | Un conflicto nuevo deja la distribución «desactualizada» en simulador, resultados y salón | `referencia.json` |
| Cancelación real | 9 personas mutuamente incompatibles en 8 mesas → «Cancelar búsqueda» → `CANCELADO` tras 15 735 llamadas | `cancelacion.json` |
| Árbol agotado con puestos libres | 3 invitados mutuamente incompatibles que solo pueden ocupar las 2 mesas «cerca-novios» → `SIN_SOLUCION` tras recorrer el árbol (5 llamadas, 4 retrocesos) | `arbol-agotado.json` |

En la misma auditoría: frontend 122/122 (`evidence/cierre-angular-test.log`) y backend 46 + 5 compilado desde una copia
de las fuentes (`evidence/cierre-java-desde-fuentes.log`).

**Límites de esta evidencia.**
- Es una sola corrida, en Chromium y en esta máquina.
- No la volví a ejecutar: la doy por buena porque las cifras coinciden con las pruebas Java (41 llamadas para la boda;
  42 llamadas, 287 podas y 1 movimiento para Cristina).
- `CANCELADO` depende del tiempo: si el motor terminara antes del clic, la comprobación fallaría.
