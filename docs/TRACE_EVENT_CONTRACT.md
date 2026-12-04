# Contrato de trazas educativas

Código: `src/app/features/lab/model/` (`edu-types.ts`, `trace-builder.ts`, `validator.ts`).

## Principio
La traza es la **única fuente de verdad** del laboratorio. Cada `TraceStep` es una fotografía inmutable y completa; el árbol, las mesas, `sol[]`, `ocupacion[]`, la pila, el código resaltado, la prueba de escritorio y el historial se derivan del paso mostrado. «Paso anterior» solo cambia el índice: muestra exactamente la fotografía anterior. No ejecuta ningún retroceso del algoritmo.

## De dónde sale la traza
1. Cada escenario (`EduScenario`) trae un **guion** (`ScriptOp[]`) con las operaciones `poda`, `asignar`, `base`, `fin` y `deshacer`.
2. `buildTrace(sc)` reproduce el guion y **verifica cada operación** con la `esValida` educativa (`evaluate`). Lanza `ScriptError` si encuentra cualquiera de estos casos:
   - una poda sin motivo, o con una regla o un invitado que no son los que realmente fallan;
   - una mesa saltada en el for, o una mesa que no existe;
   - una asignación inválida o una capacidad superada;
   - una ocupación negativa;
   - un caso base con `pos != sol.length`;
   - un `fin` sin haber probado todas las mesas;
   - llamadas pendientes al terminar.
3. La prueba `scenarios.spec.ts` contiene un oráculo (recorrido en profundidad que sigue la plantilla Java mostrada) y exige que el guion sea **idéntico** al recorrido. El oráculo vive solo en la prueba: la aplicación no tiene un algoritmo de búsqueda de producción.

## TraceStep
| Campo | Significado |
|---|---|
| `index` | Posición en la traza (desde 0; en pantalla, paso `index + 1`) |
| `kind` | `inicio`, `llamada`, `eleccion`, `poda`, `asignacion`, `solucion`, `retorno-exito`, `retorno`, `sin-opciones`, `retroceso`, `deshacer`, `fin` |
| `anchor` | Ancla de código: `firma`, `caso-base`, `imprimir`, `retorno-base`, `for`, `es-valida`, `asignar-sol`, `llamada`, `exito`, `deshacer`, `fin-for`. Se traduce a líneas con `linesFor(plantilla, ancla)` |
| `text` | Explicación en español del paso |
| `pos` | Posición en el orden de búsqueda del invitado afectado (índice de `sol[]`) |
| `mesa` | Índice de mesa (desde 0) evaluado o deshecho, o `null` |
| `depth` | Profundidad de la llamada activa (`stack.length - 1`) |
| `sol` | Copia de `sol[]`; -1 = sin mesa |
| `ocupacion` | Copia de `ocupacion[]` |
| `stack` | Marcos `{pos, mesa}` de la más antigua a la activa; `mesa` es la variable local del for |
| `checks` | Resultado de `esValida` por regla: `cumple`, `incumple` o `pendiente` |
| `failed` | Regla que provocó la poda (`rule`, `detail`, `against`) |
| `node` | Identificador del nodo del árbol: camino de mesas desde la raíz, por ejemplo `"0.0.1"` |
| `counters` | Llamadas, podas, asignaciones, retrocesos y soluciones acumulados hasta este paso |
| `solutions` | Soluciones completas encontradas hasta este paso |

## Secuencia de eventos
- Asignar: `eleccion` (línea de `esValida`) → `asignacion` (`sol[pos] = mesa; ocupacion[mesa]++`) → `llamada` (nuevo marco).
- Podar: `poda` en la línea de `esValida`. **Nunca** va seguida de una llamada con `pos + 1`.
- Plantilla `primera` (se detiene en la primera solución): caso base → `solucion`, un `retorno-exito` por marco y `fin`. Con el for agotado → `sin-opciones` (el nodo queda «agotado») y, en la llamada anterior, `retroceso` (`ocupacion[mesa]--; sol[pos] = -1`).
- Plantilla `todas` (enumera todas): caso base → `solucion` y `retorno`; al volver de cada llamada → `deshacer`; for agotado → `retorno`.

## Árbol
`TreeNode {id, parent, depth, mesa, bornAt, closedAt, outcome, failed}`. Hay un nodo por mesa probada (elegida o podada) más la raíz. `nodeStateAt(nodo, paso)` deriva el estado visible: `oculto`, `visitado`, `actual`, `podado`, `solucion` o `agotado`. El estado no se guarda en el nodo.

## Recursividad (nivel 1)
`buildRecursionTrace(n)` produce `RecursionStep {anchor, kind, text, stack, output}` para `cuenta(n)`. No hay decisiones: es una simulación línea por línea del método de ejemplo.

## Relación con el motor Java
Lo anterior describe las trazas **educativas** del laboratorio (`/aprende`), que son guiones verificados. Las búsquedas
reales las hace el motor Java y su traza sigue el contrato de la sección siguiente. El visualizador (`/visualizador`) y
el botón «Reproducir la traza real» del salón muestran esa traza real, no la educativa.

# Contrato de eventos del motor real

Código: `backend/motor/src/main/java/co/hastaquelamesa/motor/busqueda/` (`Evento.java`, `TipoEvento.java`,
`Restriccion.java`, `MotorBacktracking.java`). La API los devuelve tal cual en `RespuestaMotor.eventos`.

## Evento
| Campo | Significado |
|---|---|
| `paso` | Número de evento, desde 0, en orden de emisión |
| `tipo` | Uno de los 14 `TipoEvento` |
| `pos` | Posición en el orden de búsqueda (−1 si no aplica) |
| `invitadoId` | Id estable del invitado (−1 si no aplica) |
| `mesaId` | Id estable de la mesa (−1 si no aplica) |
| `profundidad` | Profundidad de la llamada recursiva |
| `nodo` / `padre` | Nodo del árbol (una llamada recursiva) y su padre (−1 en la raíz) |
| `restriccion` | En una poda: `CAPACIDAD`, `UBICACION`, `INCOMPATIBILIDAD`, `VECINDAD`, `UNION` o `COSTO`; si no, `null` |
| `motivo` | Explicación en español |
| `referencia` | Método y bloque del código Java que lo produjo, por ejemplo `MotorBacktracking.backtracking › deshacer` |
| `sol` | Copia de `sol[]` por posición, con ids de mesa (solo en asignación, deshacer y solución; si no, `null`) |
| `costo` | Movimientos acumulados en la rama |

## Tipos (`TipoEvento`)
| Tipo | Cuándo se emite |
|---|---|
| `SEARCH_STARTED` | Al empezar `buscar()` |
| `INVITADO_SELECCIONADO` | Al entrar en `backtracking(pos)` con un invitado por decidir |
| `MESA_EVALUADA` | En cada vuelta del `for`, antes de validar |
| `PODA` | `esValida` rechaza la mesa, o la rama no puede mejorar la mejor solución (`COSTO`) |
| `ASIGNACION_VALIDA` | Tras `sol[pos] = mesa; ocupacion[mesa]++` |
| `LLAMADA_RECURSIVA` | Justo antes de `backtracking(pos + 1)` |
| `RETORNO` | La llamada devolvió `true` y se propaga hacia arriba |
| `DESHACER_ASIGNACION` | Al deshacer la elección tras volver de la llamada |
| `RETROCESO` | El `for` se agotó sin éxito: se vuelve a `pos − 1` |
| `SOLUCION_ENCONTRADA` | Caso base en modo primera solución |
| `MEJOR_SOLUCION_ENCONTRADA` | Caso base que mejora el costo al reorganizar |
| `SEARCH_CANCELLED` | La búsqueda se detuvo por cancelación |
| `LIMIT_REACHED` | Se agotó el límite de nodos o de tiempo |
| `SEARCH_FINISHED` | Siempre, al final, con el estado |

## Secuencias
- Asignar: `MESA_EVALUADA` → `ASIGNACION_VALIDA` → `LLAMADA_RECURSIVA` → (eventos de la llamada) → `DESHACER_ASIGNACION`
  o `RETORNO`.
- Podar: `MESA_EVALUADA` → `PODA`; nunca va seguida de una `LLAMADA_RECURSIVA` para esa mesa.
- Poda por costo al entrar en un nodo: `PODA` con `restriccion = COSTO` y sin invitado.
- Al reorganizar, el caso base no detiene la búsqueda: sigue con `DESHACER_ASIGNACION` para demostrar el mínimo.

## Traza acotada
- Se guardan como máximo `maxEventos` eventos (3000 con las opciones por defecto). `eventosTotales` cuenta todos los
  emitidos y `trazaTruncada` es `true` si hubo más de los guardados.
- Las **métricas** (llamadas, opciones, asignaciones, podas por tipo, retrocesos) son siempre exactas, aunque la traza
  esté truncada.
- Si la traza se trunca, los últimos eventos (incluidos `SEARCH_FINISHED`, `LIMIT_REACHED` o `SEARCH_CANCELLED`) no
  se guardan. El estado final se lee de `RespuestaMotor.estado`, nunca del último evento.
- La versión básica (`BacktrackingBasico`) no emite traza.

## En el frontend
`features/salon/model/engine-events.ts` convierte los eventos en pasos de escena (capas A y B) sin mover personajes. Al
final añade la distribución definitiva solo si hay solución y el validador independiente la aceptó; si no, emite
`restaurar` y la escena vuelve a la distribución confirmada.
