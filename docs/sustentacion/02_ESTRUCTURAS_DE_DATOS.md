# 02 · Las estructuras de datos

Todo el problema se guarda en **arreglos y matrices** dentro de la clase `Problema`
(`backend/motor/src/main/java/co/hastaquelamesa/motor/problema/Problema.java`). El motor no usa listas ni mapas mientras
busca: solo índices enteros, para que cada consulta cueste O(1).

Notación: **n** = invitados (40), **m** = mesas (8).

## 1. Índices e ids: no confundirlos

| Concepto | Rango | Ejemplo |
|---|---|---|
| Índice de invitado `g` | 0 … n−1 | Roberto es `g = 0` |
| Id estable del invitado | el que viene de la interfaz | `idInvitado[g]` |
| Índice de mesa `t` | 0 … m−1 | La «Mesa 1» es `t = 0` |
| Número visible de la mesa | 1 … m | `numeroMesa[t]` |
| Posición `pos` | 0 … n | El nivel del árbol: el invitado que se está decidiendo |

**Regla de oro:** en el código Java las mesas empiezan en 0; en pantalla empiezan en 1. «Mesa 6» es `t = 5`.

El índice `g` es la **posición en la lista** que llega a la API, no el id. En la boda, Roberto, Patricia y Marcela son
`g = 0, 1, 2` y también tienen los ids 0, 1, 2, pero no siempre coinciden: Viviana tiene id 37 e índice `g = 19`.
`ConstructorProblema` hace la traducción y el motor nunca renumera los ids.

## 2. Los datos fijos (no cambian durante la búsqueda)

| Estructura | Tipo | Qué guarda | Ejemplo en la boda |
|---|---|---|---|
| `capacidad[t]` | `int[m]` | Puestos de la mesa `t` | `capacidad[0] = 6` |
| `conflictos[g][h]` | `int[n][n]` | 0 = sin conflicto, 1 = normal, 2 = grave. Simétrica | `conflictos[0][1] = 2` (Roberto–Patricia, grave) |
| `juntos[g][h]` | `boolean[n][n]` | `true` si deben compartir mesa. Simétrica | `juntos[0][2] = true` (Roberto–Marcela) |
| `mesasVecinas[t][u]` | `boolean[m][m]` | `true` si las mesas son vecinas. Simétrica | `mesasVecinas[0][1] = true` (mesas 1 y 2) |
| `permitida[g][t]` | `boolean[n][m]` | `true` si la zona de la mesa está permitida para el invitado | Juliana: `false` en las mesas 1 y 2 |
| `componente[g]` | `int[n]` | Número del grupo de unión al que pertenece `g` | Roberto y Marcela tienen el mismo número |
| `miembros[c]` | `int[][]` | Lista de invitados del grupo `c` | El grupo de Roberto: {Roberto, Marcela} |

**¿Por qué matrices?** Para saber si Roberto y Patricia están en conflicto basta leer `conflictos[0][1]`: una sola
lectura, O(1). Con listas habría que recorrerlas en cada validación. Con 40 invitados la matriz tiene 1 600 casillas
(unos 6 KB), así que el costo en memoria es pequeño.

**¿Qué es un grupo de unión?** Si A debe ir con B y B debe ir con C, entonces A, B y C deben ir juntos aunque nadie
haya escrito «A con C». El constructor de `Problema` calcula ese **cierre transitivo** con una pila
(`Problema.java`, líneas 53–78) y guarda el resultado en `componente` y `miembros`.

## 3. El estado de la búsqueda (cambia y se deshace)

### Versión académica (`BacktrackingBasico.java`)

| Estructura | Tipo | Qué guarda |
|---|---|---|
| `sol[pos]` | `int[n]` | Mesa del invitado `pos`; −1 = todavía sin mesa. Aquí `pos` es también el índice del invitado |
| `ocupacion[t]` | `int[m]` | Cuántos puestos están ocupados en la mesa `t` |

### Versión definitiva (`MotorBacktracking.java`, líneas 37–47)

| Estructura | Tipo | Qué guarda |
|---|---|---|
| `orden[pos]` | `int[n]` | **Qué invitado** se decide en la posición `pos` (el orden ya no es 0, 1, 2…) |
| `sol[pos]` | `int[n]` | Mesa elegida en la posición `pos` |
| `mesaDe[g]` | `int[n]` | Mesa del invitado `g` (la misma información que `sol`, pero indexada por invitado) |
| `ocupacion[t]` | `int[m]` | Puestos ocupados |
| `sinMesa[c]` | `int[grupos]` | Cuántos miembros del grupo de unión `c` faltan por sentar |
| `anterior[g]` | `int[n]` | Mesa que tenía `g` antes de reorganizar (−1 si no tenía) |
| `estabaUbicado[g]` | `boolean[n]` | Si `g` tenía mesa antes |
| `costo` | `int` | Movimientos acumulados en la rama actual |
| `mejor`, `mejorCosto` | `int[]`, `int` | **Copia** de la mejor solución encontrada y su costo |

**¿Por qué `sol` y `mesaDe` a la vez?** `sol` sigue el orden del árbol (la metodología); `mesaDe` permite preguntar
«¿dónde está Alejandra?» directamente, sin buscar en qué posición quedó.

## 4. Ejemplo pequeño, dibujado

Tres invitados A(0), B(1), C(2); dos mesas de 2 puestos; A y C deben ir juntos.

```
juntos            capacidad      sol (al empezar)   ocupacion
     A  B  C      m0  m1         [-1, -1, -1]       [0, 0]
A  [ .  .  T ]    [2,  2]
B  [ .  .  . ]
C  [ T  .  . ]
```

Al terminar la búsqueda: `sol = [0, 1, 0]` (A y C en la Mesa 1, B en la Mesa 2) y `ocupacion = [2, 1]`.
Este ejemplo se resuelve paso a paso en el documento 05.

## 5. Qué se copia y qué no

- El estado (`sol`, `ocupacion`, …) **no se copia** en cada llamada recursiva: se modifica al elegir y se restaura al
  deshacer. Por eso la recursión solo gasta O(n) de memoria (un marco de pila por nivel).
- La mejor solución sí se guarda como **copia** (`mejor = mesaDe.clone()`, línea 130 de `MotorBacktracking.java`). Si
  se guardara la referencia, al deshacer se borraría también la «mejor solución».

## 6. Cuánta memoria ocupa

| Grupo | Tamaño |
|---|---|
| Matrices `conflictos` y `juntos` | n² cada una (1 600 casillas) |
| `permitida` | n · m (320) |
| `mesasVecinas` | m² (64) |
| Arreglos del estado | O(n + m) |
| Pila de recursión | n + 1 marcos (41 o 42 en la boda) |
| Traza de eventos | hasta E = 3 000 eventos |

Total: **O(n² + m² + n·m + E·n)**. Ver el documento 08.
