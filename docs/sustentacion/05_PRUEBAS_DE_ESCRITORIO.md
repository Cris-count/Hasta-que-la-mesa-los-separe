# 05 · Pruebas de escritorio

Una prueba de escritorio es ejecutar el código **a mano**, línea por línea, anotando cómo cambian las variables.
Aquí hay cinco:

| # | Versión | Qué muestra | ¿Para la pizarra? |
|---|---|---|---|
| 0 | Académica | Poda, retroceso, restauración **y** solución, con 3 invitados | **Sí: es la recomendada** |
| 1 | Académica | Solución con una poda, sin retroceso | Sí |
| 2 | Académica | Sin solución: retrocede hasta la raíz | Larga (27 pasos) |
| 3 | Académica | Conflicto grave y mesas vecinas | Sí |
| 4 | Definitiva | Reorganización con mínimos movimientos | Sí, si preguntan por la optimización |

**Todas son reales.**
- Las pruebas 1 a 4 están en `docs/DESKTOP_TRACE.md` y la prueba automática `PruebaEscritorioTest` comprueba cada
  contador. Si el código cambiara, esa prueba fallaría.
- La prueba 0 se ejecutó con el motor real (`motor-1.0.0.jar`, el 4 de diciembre de 2026). Dio: `sol = [0, 1, 0]`,
  5 llamadas, 6 opciones, 4 asignaciones, 2 podas y 1 retroceso.

## Cómo leer las tablas

| Columna | Significado |
|---|---|
| Llamada | `bt(k)` es `backtracking(pos = k)`. Cada llamada es un nodo del árbol |
| `pos` | Posición que se está decidiendo. En la versión académica es también el índice del invitado |
| Mesa | m0, m1…: índice Java. En pantalla, m0 es la «Mesa 1» |
| `sol[]` | Mesa de cada invitado; `·` significa −1 (sin mesa) |
| ocupación | `ocupacion[]`: puestos usados en cada mesa |
| Poda | `esValida` dijo que no: se prueba la siguiente mesa sin elegir nada |
| Retroceso | La llamada recursiva devolvió `false`: se deshace la elección |
| Restauración | Al deshacer, `ocupacion` y `sol` vuelven a su valor anterior |

Orden de las comprobaciones de `esValida` en la versión académica: capacidad → zona → por cada invitado ya sentado:
incompatibilidad, conflicto grave en mesa vecina, unión.

---

## Prueba 0 — La recomendada para la exposición

### Estado inicial y restricciones

- Invitados: A (0), B (1), C (2).
- Dos mesas, m0 y m1, de **2** puestos. No hay vecindad ni zonas.
- Única restricción: **A y C deben compartir mesa** (unión).
- `sol = [·, ·, ·]`, `ocupacion = [0, 0]`.
- Opciones de cada invitado: m0 y m1, en ese orden.

### Ejecución

| Paso | Llamada | `pos` | Invitado | Mesa | Qué pasa | `sol[]` | ocupación |
|---|---|---|---|---|---|---|---|
| 1 | bt(0) | 0 | A | m0 | Válida (mesa vacía, nadie sentado) → **elegir** | [0,·,·] | [1,0] |
| 2 | | | | | **Llamada recursiva** `bt(1)` | | |
| 3 | bt(1) | 1 | B | m0 | Válida (cabe; B no tiene conflictos) → elegir | [0,0,·] | [2,0] |
| 4 | | | | | Llamada recursiva `bt(2)` | | |
| 5 | bt(2) | 2 | C | m0 | **Poda 1 (capacidad):** m0 tiene 2 de 2 | | |
| 6 | | | C | m1 | **Poda 2 (unión):** A está en m0, no en m1 | | |
| 7 | | | | | No quedan mesas: `bt(2)` devuelve `false` | | |
| 8 | bt(1) | 1 | B | — | **Retroceso 1:** se deshace B. **Restauración:** `ocupacion[0]--`, `sol[1] = -1` | [0,·,·] | [1,0] |
| 9 | | | B | m1 | Válida → elegir | [0,1,·] | [1,1] |
| 10 | | | | | Llamada recursiva `bt(2)` | | |
| 11 | bt(2) | 2 | C | m0 | Válida: cabe (1 de 2) y está con A → elegir | [0,1,0] | [2,1] |
| 12 | | | | | Llamada recursiva `bt(3)` | | |
| 13 | bt(3) | 3 | — | — | **Caso base:** `pos == 3` → `true` | | |
| 14 | | | | | Cada llamada devuelve `true` hacia arriba, sin deshacer | [0,1,0] | [2,1] |

### Solución y contadores

- **Solución:** `sol = [0, 1, 0]`: Mesa 1 con A y C; Mesa 2 con B.
- 5 llamadas (bt(0), bt(1), bt(2) dos veces, bt(3)).
- 6 opciones: A probó 1 mesa, B 2, C 2 la primera vez y 1 la segunda.
- 4 asignaciones (A, B en m0, B en m1, C), 2 podas, 1 retroceso, profundidad máxima 3.

### Qué decir al explicarla

- **La poda** (pasos 5 y 6) descarta una mesa sin sentar a nadie.
- **El retroceso** (paso 8) ocurre porque C no tenía ninguna mesa: la culpa era de B, que ocupó el último puesto junto
  a A. Se deshace B y se prueba la siguiente mesa de B.
- **La restauración** devuelve `ocupacion` a `[1, 0]`; si no se hiciera, m0 parecería llena para siempre y C nunca
  podría sentarse con A.
- **El `for` de B continúa donde iba** (m1): la pila de Java lo recuerda.

### La misma prueba con el motor definitivo

El orden heurístico pone a los miembros de un grupo de unión seguidos: el orden es A, C, B. A va a m0; C va a m0 con
A; B prueba m0 (**poda por capacidad**) y luego m1. Resultado: la misma solución, con 4 llamadas, 4 opciones,
3 asignaciones, 1 poda y **0 retrocesos**. Es un ejemplo pequeño de por qué el orden importa.

---

## Prueba 1 — Con solución, sin retroceso

Invitados A(0), B(1), C(2), D(3). Dos mesas de **3** puestos. Conflicto normal A–B. Unión C–D.

| # | Llamada | Invitado | Mesa | Resultado | sol[] | ocupación |
|---|---|---|---|---|---|---|
| 1 | bt(0) | A | m0 | válida → asignar | [0,·,·,·] | [1,0] |
| 2 | bt(1) | B | m0 | **poda**: incompatible con A | | |
| 3 | | B | m1 | válida → asignar | [0,1,·,·] | [1,1] |
| 4 | bt(2) | C | m0 | válida (D aún sin mesa) → asignar | [0,1,0,·] | [2,1] |
| 5 | bt(3) | D | m0 | válida: comparte mesa con C → asignar | [0,1,0,0] | [3,1] |
| 6 | bt(4) | — | — | **caso base**: `pos == 4` → `true` | | |

Solución `[0, 1, 0, 0]`. 5 llamadas, 5 opciones, 4 asignaciones, 1 poda, 0 retrocesos.

---

## Prueba 2 — Sin solución: retrocede hasta la raíz

Las mismas personas y restricciones, con mesas de **2** puestos. A y B deben ir separados y ocupan una silla en cada
mesa; C y D necesitan una mesa con dos sillas libres, que no existe.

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

Resultado `null`: se recorrió todo el árbol sin alcanzar el límite, así que **está demostrado** que no hay solución.
9 llamadas, 18 opciones, 8 asignaciones, 10 podas, 8 retrocesos. Al final `ocupacion = [0, 0]` y `sol` es todo −1:
el estado se restauró por completo.

El mismo caso, enviado a la API real con el motor definitivo, también da `SIN_SOLUCION`, con 7 llamadas,
6 retrocesos y 8 podas (4 de capacidad, 2 de incompatibilidad y 2 de unión). Comprobado el 4 de diciembre de 2026 con
`docs/sustentacion/demo-motor.ps1 -Caso sinsol`.

---

## Prueba 3 — Conflicto grave y mesas vecinas

Invitados A(0), B(1), C(2). Tres mesas de **1** puesto en línea: m0–m1–m2 (m0 y m2 no son vecinas). Conflicto
**grave** A–B.

| # | Llamada | Invitado | Mesa | Resultado | sol[] |
|---|---|---|---|---|---|
| 1 | bt(0) | A | m0 | válida → asignar | [0,·,·] |
| 2 | bt(1) | B | m0 | poda (capacidad: m0 llena) | |
| 3 | | B | m1 | poda (conflicto grave: m1 es vecina de m0, donde está A) | |
| 4 | | B | m2 | válida: m2 no es vecina de m0 → asignar | [0,2,·] |
| 5 | bt(2) | C | m0 | poda (capacidad) | |
| 6 | | C | m1 | válida → asignar | [0,2,1] |
| 7 | bt(3) | — | — | caso base → `true` | |

Solución `[0, 2, 1]`. 4 llamadas, 6 opciones, 3 asignaciones, 3 podas, 0 retrocesos. Con un conflicto **normal**, B
habría podido sentarse en m1.

---

## Prueba 4 — Reorganización con mínimos movimientos (motor definitivo)

- Dos mesas de **2**. Antes: A y B en m0, C en m1. Conflictos normales A–C y D–C. **Llega D.**
- Sin mover a nadie, D no cabe: m0 está llena y en m1 está C, con quien tiene conflicto.
- Orden heurístico: `[C, A, D, B]`. La mesa anterior se prueba primero.

| Paso | pos | Invitado | Mesa | Validación | Acción | sol[] (C, A, D, B) | ocupación | costo |
|---|---|---|---|---|---|---|---|---|
| 1 | 0 | C | m1 (anterior) | válida | asignar | [1,·,·,·] | [0,1] | 0 |
| 2 | 1 | A | m0 (anterior) | válida | asignar | [1,0,·,·] | [1,1] | 0 |
| 3 | 2 | D | m0 | válida (B aún sin mesa) | asignar; D es nuevo: no suma | [1,0,0,·] | [2,1] | 0 |
| 4 | 3 | B | m0 (anterior) | **poda** capacidad | — | | | |
| 5 | 3 | B | m1 | válida | asignar; **B cambia de mesa** | [1,0,0,1] | [2,2] | **1** |
| 6 | 4 | — | — | **caso base** | guarda una **copia**: mejor = 1. Devuelve `false` para seguir | | | 1 |
| 7 | 3 | B | — | — | deshacer B | [1,0,0,·] | [2,1] | 0 |
| 8 | 2 | D | — | — | deshacer D | [1,0,·,·] | [1,1] | 0 |
| 9 | 2 | D | m1 | **poda** incompatibilidad (C) | — | | | |
| 10 | 1 | A | — | — | deshacer A | [1,·,·,·] | [0,1] | 0 |
| 11 | 1 | A | m1 | **poda** incompatibilidad (C) | — | | | |
| 12 | 0 | C | — | — | deshacer C | [·,·,·,·] | [0,0] | 0 |
| 13 | 0 | C | m0 | **poda por costo**: moverlo cuesta 1 y ya hay una solución con 1 | — | | | |
| 14 | — | — | — | fin del árbol | **OPTIMO_DEMOSTRADO** | | | |

Resultado: Mesa 1 con A y D, Mesa 2 con B y C. **1 movimiento**, demostrado mínimo. 5 llamadas, 8 opciones,
4 asignaciones, 4 podas (capacidad 1, incompatibilidad 2, costo 1), 4 retrocesos, 35 eventos.

Los pasos 7 a 13 son exactamente lo que pasa con Cristina a gran escala: los retrocesos ocurren **después** de
encontrar la solución, para demostrar que no existe otra mejor (documento 07).
