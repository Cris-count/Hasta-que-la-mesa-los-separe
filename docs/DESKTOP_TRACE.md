# Pruebas de escritorio

Cuatro ejecuciones paso a paso:

| # | Versión | Qué muestra |
|---|---|---|
| 1 | Básica | Backtracking con solución y una poda |
| 2 | Básica | Poda y retroceso real hasta la raíz (sin solución) |
| 3 | Básica | Conflicto grave y mesas vecinas |
| 4 | **Definitiva**, mínimos movimientos | Reorganización con un invitado inesperado |

- **Pruebas 1–3.** Usan `BacktrackingBasico.java`: orden natural (`pos` = índice del invitado), mesas en orden y
  parada en la primera solución. Se dedujeron a mano.
- **Prueba 4.** Se transcribió de la traza real que imprime la prueba.
- **Verificación.** `PruebaEscritorioTest` (4 pruebas) comprueba cada contador. Si el código cambia, la prueba falla.

## Convenciones

- Las mesas se escriben con su **índice Java** (m0, m1…); en la interfaz se muestran como Mesa 1, Mesa 2…
- `sol[]` usa `·` para −1 (sin asignar).
- **Contadores** (los mismos campos públicos de `BacktrackingBasico`):
  - llamadas: `nodos`, cada entrada a `backtracking`;
  - opciones: mesas evaluadas;
  - asignaciones;
  - podas: `esValida` devolvió `false`;
  - retrocesos: deshacer una asignación tras un `false` recursivo.
- Orden de comprobación de `esValida`:
  1. capacidad;
  2. zona permitida;
  3. por cada invitado ya sentado: incompatibilidad, conflicto grave en mesa vecina y unión obligatoria.

## Prueba 1 — Con solución

Invitados A(0), B(1), C(2), D(3). Dos mesas de **3** puestos, sin vecindad. Conflicto normal A–B. Unión C–D.

| # | Llamada | Invitado | Mesa | Resultado | sol[] | ocupación |
|---|---|---|---|---|---|---|
| 1 | backtracking(0) | A | m0 | válida → asignar | [0,·,·,·] | [1,0] |
| 2 | backtracking(1) | B | m0 | **poda**: incompatible con A | | |
| 3 | | B | m1 | válida → asignar | [0,1,·,·] | [1,1] |
| 4 | backtracking(2) | C | m0 | válida (D aún sin mesa) → asignar | [0,1,0,·] | [2,1] |
| 5 | backtracking(3) | D | m0 | válida: comparte mesa con C → asignar | [0,1,0,0] | [3,1] |
| 6 | backtracking(4) | — | — | **caso base**: `pos == 4` → `true` | | |

**Resultado:** `sol = [0, 1, 0, 0]` (Mesa 1: A, C, D; Mesa 2: B).
Contadores: 5 llamadas, 5 opciones, 4 asignaciones, 1 poda, 0 retrocesos.

## Prueba 2 — Sin solución: retroceso hasta la raíz

Las mismas personas y restricciones, con mesas de **2** puestos. A y B deben ir en mesas distintas y ocupan una silla en
cada una. C y D necesitan una mesa con dos sillas libres, que no existe.

| # | Llamada (nodo) | Invitado | Mesa | Resultado | sol[] | ocupación |
|---|---|---|---|---|---|---|
| 1 | bt(0) n1 | A | m0 | válida → asignar | [0,·,·,·] | [1,0] |
| 2 | bt(1) n2 | B | m0 | poda (incompatibilidad) — poda 1 | | |
| 3 | | B | m1 | válida → asignar | [0,1,·,·] | [1,1] |
| 4 | bt(2) n3 | C | m0 | válida → asignar | [0,1,0,·] | [2,1] |
| 5 | bt(3) n4 | D | m0 | poda (capacidad: m0 llena) — 2 | | |
| 6 | | D | m1 | poda (unión: C está en m0) — 3 | | |
| 7 | | | | n4 devuelve `false` | | |
| 8 | bt(2) n3 | C | — | **deshacer** C — retroceso 1 | [0,1,·,·] | [1,1] |
| 9 | | C | m1 | válida → asignar | [0,1,1,·] | [1,2] |
| 10 | bt(3) n5 | D | m0 | poda (unión: C está en m1) — 4 | | |
| 11 | | D | m1 | poda (capacidad) — 5 | | |
| 12 | bt(2) n3 | C | — | deshacer C — retroceso 2; no quedan mesas → `false` | [0,1,·,·] | [1,1] |
| 13 | bt(1) n2 | B | — | deshacer B — retroceso 3; no quedan mesas → `false` | [0,·,·,·] | [1,0] |
| 14 | bt(0) n1 | A | — | deshacer A — retroceso 4 | [·,·,·,·] | [0,0] |
| 15 | | A | m1 | válida → asignar | [1,·,·,·] | [0,1] |
| 16 | bt(1) n6 | B | m0 | válida → asignar | [1,0,·,·] | [1,1] |
| 17 | bt(2) n7 | C | m0 | válida → asignar | [1,0,0,·] | [2,1] |
| 18 | bt(3) n8 | D | m0 | poda (capacidad) — 6 | | |
| 19 | | D | m1 | poda (unión) — 7 | | |
| 20 | bt(2) n7 | C | — | deshacer C — retroceso 5 | [1,0,·,·] | [1,1] |
| 21 | | C | m1 | válida → asignar | [1,0,1,·] | [1,2] |
| 22 | bt(3) n9 | D | m0 | poda (unión) — 8 | | |
| 23 | | D | m1 | poda (capacidad) — 9 | | |
| 24 | bt(2) n7 | C | — | deshacer C — retroceso 6 → `false` | [1,0,·,·] | [1,1] |
| 25 | bt(1) n6 | B | — | deshacer B — retroceso 7 | [1,·,·,·] | [0,1] |
| 26 | | B | m1 | poda (incompatibilidad: A está en m1) — 10 → `false` | | |
| 27 | bt(0) n1 | A | — | deshacer A — retroceso 8; no quedan mesas → `false` | [·,·,·,·] | [0,0] |

**Resultado:** `null`. El árbol se recorrió **completo** sin alcanzar ningún límite (`limiteAlcanzado = false`), así que
queda demostrado que no existe distribución.
Contadores: 9 llamadas, 18 opciones (2 por llamada), 8 asignaciones, 10 podas, 8 retrocesos.
Al terminar, `ocupacion = [0, 0]` y `sol` vuelve a −1: el estado se restauró por completo.

## Prueba 3 — Conflicto grave y mesas vecinas

Invitados A(0), B(1), C(2). Tres mesas de **1** puesto en línea: m0–m1–m2 (m0 y m2 no son vecinas). Conflicto **grave** A–B.

| # | Llamada | Invitado | Mesa | Resultado | sol[] |
|---|---|---|---|---|---|
| 1 | bt(0) | A | m0 | válida → asignar | [0,·,·] |
| 2 | bt(1) | B | m0 | poda (capacidad: m0 llena) | |
| 3 | | B | m1 | poda (conflicto grave: m1 es vecina de m0, donde está A) | |
| 4 | | B | m2 | válida: m2 no es vecina de m0 → asignar | [0,2,·] |
| 5 | bt(2) | C | m0 | poda (capacidad) | |
| 6 | | C | m1 | válida → asignar | [0,2,1] |
| 7 | bt(3) | — | — | caso base → `true` | |

**Resultado:** `sol = [0, 2, 1]`.
Contadores: 4 llamadas, 6 opciones, 3 asignaciones, 3 podas, 0 retrocesos.

Con un conflicto **normal**, B habría podido sentarse en m1. El conflicto grave elimina además la mesa vecina.

## Prueba 4 — Reorganización con invitado inesperado (motor definitivo)

**Situación.**
- Dos mesas de **2** puestos, sin vecindad.
- Distribución anterior: A y B en m0 (Mesa 1), C en m1 (Mesa 2).
- Conflictos normales A–C y D–C.
- **Llega D.**

**Ubicación directa** (`analizarUbicacionDirecta`, sin mover a nadie):

| Mesa | ¿Posible? | Motivo |
|---|---|---|
| m0 (Mesa 1) | No | Llena: A y B |
| m1 (Mesa 2) | No | Conflicto con C |

D no cabe directamente, así que el motor reorganiza minimizando los movimientos de A, B y C. D es nuevo: su ubicación
no cuenta como movimiento.

**Orden de búsqueda** (heurístico, `OrdenBusqueda`):
- C va primero (2 conflictos), luego A y D (1 cada uno, desempate por índice) y por último B (0).
- `orden = [C, A, D, B]`, así que `sol[pos]` sigue ese orden.
- Al reorganizar, la **mesa anterior se prueba primero**. D no tenía mesa: prueba m0 y luego m1.

| Paso | pos | Invitado | Mesa | Validación | Acción | sol[] (C, A, D, B) | ocupación | costo | Retorno / motivo |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | C | m1 (anterior) | válida | asignar | [1,·,·,·] | [0,1] | 0 | — |
| 2 | 1 | A | m0 (anterior) | válida | asignar | [1,0,·,·] | [1,1] | 0 | — |
| 3 | 2 | D | m0 | válida: B aún no tiene mesa | asignar | [1,0,0,·] | [2,1] | 0 | Nuevo: no suma |
| 4 | 3 | B | m0 (anterior) | **poda** CAPACIDAD | — | | | | m0 llena (A y D) |
| 5 | 3 | B | m1 | válida | asignar | [1,0,0,1] | [2,2] | **1** | B cambia de mesa |
| 6 | 4 | — | — | **caso base** | guardar **copia**: mejor = 1 | | | 1 | Devuelve `false`: sigue buscando para demostrar el mínimo |
| 7 | 3 | B | — | — | **deshacer** B | [1,0,0,·] | [2,1] | 0 | Sin más mesas → `false` |
| 8 | 2 | D | — | — | deshacer D | [1,0,·,·] | [1,1] | 0 | — |
| 9 | 2 | D | m1 | **poda** INCOMPATIBILIDAD | — | | | | Conflicto con C → `false` |
| 10 | 1 | A | — | — | deshacer A | [1,·,·,·] | [0,1] | 0 | — |
| 11 | 1 | A | m1 | **poda** INCOMPATIBILIDAD | — | | | | Conflicto con C → `false` |
| 12 | 0 | C | — | — | deshacer C | [·,·,·,·] | [0,0] | 0 | — |
| 13 | 0 | C | m0 | **poda** COSTO | — | | | | Moverlo ya cuesta 1, y la mejor conocida cuesta 1 → `false` |
| 14 | — | — | — | — | fin | | | | Árbol podado recorrido completo: **OPTIMO_DEMOSTRADO** |

**Resultado.** Mesa 1: A y D. Mesa 2: B y C. **1 movimiento** (B pasa de la Mesa 1 a la Mesa 2), y está demostrado que
no se puede con menos.

**Contadores** (traza real, 35 eventos):
- 5 llamadas, 8 opciones, 4 asignaciones, 4 retrocesos;
- 4 podas: capacidad 1, incompatibilidad 2, costo 1.

**Para explicar en la sustentación.**
- El paso 6 no detiene la búsqueda: con mínimos movimientos, el caso base solo **guarda una copia** y sigue.
- El paso 13 es la poda por costo. Probar C en m0 ya cuesta 1 movimiento, que no mejora la solución conocida, así que
  el resto del árbol se descarta sin explorarlo.
- Si el recorrido termina sin límite ni cancelación, el mínimo queda **demostrado**. Si se hubiera agotado el tiempo
  antes, el estado sería `SOLUCION_SIN_OPTIMALIDAD`.

## Relación con la interfaz

- La prueba 1 está en «Detrás del algoritmo» (tabla y árbol de decisiones).
- La prueba de escritorio del laboratorio `/aprende` (41 pasos, nivel 4) es otra: usa el escenario educativo documentado
  en `EDUCATIONAL_SCENARIOS.md`.
