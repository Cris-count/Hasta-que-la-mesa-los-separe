# Material de sustentación — índice

Proyecto «Hasta que la mesa los separe». Estado congelado el 4 de diciembre de 2026: no se cambió código para preparar
este material. Las 177 pruebas automáticas (46 del motor, 6 de la API y 125 del frontend) se volvieron a ejecutar ese día
y están todas aprobadas (`docs/evidence/sustentacion-2026-12-04-*.log`).

## Orden de estudio

| # | Documento | Para qué | Quién debe dominarlo |
|---|---|---|---|
| 01 | [Problema y objetivos](01_PROBLEMA_Y_OBJETIVOS.md) | El enunciado, los datos reales y las cifras clave | Todos (lidera 1) |
| 02 | [Estructuras de datos](02_ESTRUCTURAS_DE_DATOS.md) | Arreglos y matrices, índices e ids, qué se copia y qué no | Todos (lidera 2) |
| 03 | [Backtracking desde cero](03_BACKTRACKING_DESDE_CERO.md) | Las cuatro preguntas y el código de pizarra | **Todos** |
| 04 | [Código Java explicado](04_CODIGO_JAVA_EXPLICADO.md) | Código real con números de línea, explicado instrucción por instrucción | Todos (lideran 2 y 3) |
| 05 | [Pruebas de escritorio](05_PRUEBAS_DE_ESCRITORIO.md) | Cinco ejecuciones a mano; la **prueba 0** es para la pizarra | **Todos** (lidera 3) |
| 06 | [Poda y retroceso](06_PODA_Y_RETROCESO.md) | La diferencia, la restauración y las cifras reales | Todos (lidera 3) |
| 07 | [Reorganización de Cristina](07_REORGANIZACION_DE_CRISTINA.md) | La demostración del mínimo de 1 movimiento | **Todos** (lidera 4) |
| 08 | [Optimización y complejidad](08_OPTIMIZACION_Y_COMPLEJIDAD.md) | Ramificación y poda, cota, complejidad temporal y espacial | Todos (lidera 4) |
| 09 | [Preguntas del profesor](09_PREGUNTAS_DEL_PROFESOR.md) | 58 preguntas con respuesta, incluidas 13 de «¿qué pasaría si…?» | **Todos** |
| 10 | [Guion de sustentación](10_GUION_DE_SUSTENTACION.md) | Reparto, 18 pasos, frases que no se deben decir | Todos |
| 11 | [Guía de ejecución](11_GUIA_DE_EJECUCION.md) | Comandos exactos y pasos de la interfaz | Lidera 4; al menos otro más |
| 12 | [Demostración de emergencia](12_DEMOSTRACION_DE_EMERGENCIA.md) | Qué hacer si falla la interfaz, la API o no hay computador | Lidera 4; al menos otro más |
| — | `demo-motor.ps1` | Guion que demuestra el motor por la API, sin Angular | Lo usa el documento 12 |

Si solo hay tiempo para tres documentos: **03, 05 (prueba 0) y 07**.

## Archivos para compartir con ChatGPT

Para preparar la sustentación con otro asistente, compartan estos archivos en este orden. Ninguno contiene claves ni
datos personales; son código, documentación y resultados de ejecución.

### 1. El motor Java (imprescindible)

Ruta base: `backend/motor/src/main/java/co/hastaquelamesa/motor/`.

| Prioridad | Archivo | Qué es |
|---|---|---|
| ★ Principal | `busqueda/MotorBacktracking.java` | **El archivo principal del motor**: el backtracking definitivo (método `backtracking`, líneas 116–209), la poda por costo y la cota |
| ★ Validación | `busqueda/Restricciones.java` | Su dependencia de validación: `esValida`, la validación parcial que se llama antes de cada llamada recursiva |
| ★ Datos | `problema/Problema.java` | Las matrices y arreglos que usan las dos anteriores |
| ★ Académica | `busqueda/BacktrackingBasico.java` | La versión de pizarra, con su propia `esValida` |
| Necesario | `busqueda/OrdenBusqueda.java` | El orden heurístico de los invitados |
| Necesario | `busqueda/Opciones.java` | Los dos modos (inicial y reorganización) y sus límites |
| Necesario | `validacion/ValidadorSolucion.java` | Validación independiente de la solución final |
| Necesario | `problema/ConstructorProblema.java` | Construye `Problema` y hace el análisis previo («demostrado sin buscar») |
| Necesario | `aplicacion/ServicioDistribucion.java` | Une todo: resolver, reorganizar, ubicación directa y validación |
| Apoyo | `busqueda/Rechazo.java`, `busqueda/Restriccion.java`, `busqueda/Metricas.java`, `busqueda/EstadoBusqueda.java`, `busqueda/ResultadoBusqueda.java` | Tipos pequeños que usan las clases anteriores |
| Apoyo | `dominio/*.java` | Los datos de entrada: `Invitado`, `Mesa`, `Conflicto`, `Union`, `ReglaUbicacion`, `Configuracion` |

### 2. Las pruebas que demuestran las cifras

Ruta base: `backend/motor/src/test/java/co/hastaquelamesa/motor/`.

| Archivo | Qué demuestra |
|---|---|
| `PruebaEscritorioTest.java` | Los contadores exactos de las pruebas de escritorio 1 a 4 |
| `BodaInicialTest.java` | Las cifras de la boda: 41 llamadas, 19 885 de la básica, Cristina con 1 movimiento |
| `busqueda/RestauracionTest.java` | Que el estado se restaura por completo al retroceder |
| `MotorTest.java` | Restricciones, reorganización, límites y la comparación con la enumeración exhaustiva |
| `Exhaustivo.java` | La enumeración de todas las asignaciones con la que se compara el motor |

### 3. Este material

Toda la carpeta `docs/sustentacion/` (los documentos 00 a 12).

### 4. Evidencia real (si piden comprobar cifras)

| Archivo | Contenido |
|---|---|
| `docs/evidence/sustentacion-2026-12-04-demo-motor.txt` | Salida de `demo-motor.ps1` contra la API real |
| `docs/evidence/sustentacion-2026-12-04-maven-motor.log` | Salida de `BodaInicialTest` y `PruebaEscritorioTest` |
| `docs/evidence/sustentacion-2026-12-04-maven-test.log` y `…-angular-test.log` | Las 177 pruebas aprobadas |
| `docs/evidence/cierre/cristina.json` | La solicitud y la respuesta completas de Cristina, con los 823 eventos |

### 5. Documentación técnica previa (opcional, más detallada)

`docs/CODIGO_ALGORITMO.md`, `docs/BACKTRACKING_ALGORITHM.md`, `docs/BACKTRACKING_COMPLEXITY.md`,
`docs/DESKTOP_TRACE.md`, `docs/PROFESSOR_QUESTIONS.md`, `docs/FINAL_DELIVERY.md`.

**No hace falta compartir** el frontend (`src/`), `node_modules`, `dist` ni `target`: no contienen el algoritmo.

## Copia de seguridad

Ver la sección «Copia recuperable» al final de `docs/PROJECT_STATUS.md`.
