# El algoritmo de backtracking

Este documento cubre las dos versiones que conviven en `backend/motor`:

- **Básica** (`BacktrackingBasico`): la que se escribe en la pizarra. Orden natural, mesas en orden, primera solución.
- **Definitiva** (`MotorBacktracking`): la que usa la aplicación. Tiene el mismo esqueleto, un orden de búsqueda
  heurístico, una validación más informada, ramificación y poda para minimizar movimientos, límites y traza.

Las dos coinciden en la existencia de solución en 120 casos generados. Ver `TEST_REPORT.md`.

## 1. Las cuatro preguntas de la metodología

| Pregunta | Respuesta en el proyecto |
|---|---|
| ¿Qué representa cada casilla? | `sol[pos]` representa la mesa asignada al invitado situado en la posición `pos` del orden de búsqueda. |
| ¿Cuándo está completa? | El caso base ocurre cuando todos los invitados están asignados (`pos == n`). |
| ¿Qué opciones hay en cada casilla? | Las opciones son las mesas disponibles: un ciclo `for` sobre las `m` mesas. |
| ¿Qué restricciones? | Las restricciones se evalúan antes de realizar la llamada recursiva (`esValida`). |

En la versión básica el orden es el natural, así que `pos` coincide con el índice del invitado. En la definitiva,
`orden[pos]` dice qué invitado se decide en la posición `pos`, y `mesaDe[g]` guarda la mesa por invitado para
consultarla en tiempo constante.

## 2. Representación

| Estructura | Tipo | Por qué |
|---|---|---|
| `sol[]` | `int[n]`, −1 = sin asignar | Una casilla por decisión: es el vector solución de la metodología |
| `ocupacion[]` | `int[m]` | Comprobar la capacidad en O(1) sin recorrer `sol` |
| `capacidad[]` | `int[m]` | Dato fijo por mesa |
| `conflictos[][]` | `int[n][n]`: 0, 1 (normal) o 2 (grave), simétrica | Consultar «¿A y B se llevan mal?» en O(1) |
| `juntos[][]` | `boolean[n][n]`, simétrica | Uniones obligatorias (pareja, menor con su adulto, familia) |
| `mesasVecinas[][]` | `boolean[m][m]`, simétrica | Para el conflicto grave, que prohíbe también la mesa de al lado |
| `permitida[][]` | `boolean[n][m]` | Reglas de zona (evitar «cerca de los novios», solo «fondo», …) calculadas una vez |
| `componente[]`, `miembros[][]` | grupos de unión (cierre transitivo) | Mantener juntos a todos los miembros de un grupo |
| `sinMesa[]` | `int[grupos]` | Cuántos miembros de cada grupo faltan por sentar (unión anticipada) |

¿Por qué una **matriz** y no listas? Con 40 invitados, `40 × 40` enteros son 1 600 casillas (unos 6 KB) y cada consulta
cuesta O(1). Las listas de adyacencia ahorrarían memoria, pero en cada validación habría que recorrerlas.

## 3. Versión básica (pizarra)

```java
boolean backtracking(int pos) {
    if (pos == sol.length) return true;              // caso base
    for (int mesa = 0; mesa < m; mesa++) {           // opciones
        if (esValida(pos, mesa)) {                   // restricciones ANTES de bajar
            sol[pos] = mesa; ocupacion[mesa]++;      // elegir
            if (backtracking(pos + 1)) return true;  // llamada recursiva
            ocupacion[mesa]--; sol[pos] = -1;        // deshacer (retroceso)
        }                                            // si no es válida: poda
    }
    return false;                                    // ninguna mesa sirvió
}
```

`esValida(pos, mesa)` comprueba, contra los invitados ya sentados (`0..pos-1`), en este orden:

1. capacidad;
2. zona;
3. incompatibilidad en la misma mesa;
4. conflicto grave en una mesa vecina;
5. unión obligatoria (el compañero ya sentado debe estar en esta mesa).

Pruebas de escritorio paso a paso en `DESKTOP_TRACE.md`: tres con esta versión y una cuarta de reorganización con el
motor definitivo.

### 3.1 Explicación línea por línea (versión de pizarra)

| Línea | Qué hace | Concepto |
|---|---|---|
| `boolean backtracking(int pos)` | Decide la mesa del invitado `pos`. Devuelve `true` si encontró una distribución completa | Recursividad |
| `if (pos == sol.length) return true;` | Todos tienen mesa: no queda nada por decidir | Caso base |
| `for (int mesa = 0; mesa < m; mesa++)` | Recorre las `m` opciones de la casilla `pos` | Ciclo de opciones |
| `if (esValida(pos, mesa))` | Comprueba las restricciones contra los ya sentados **antes** de bajar | Validación |
| `sol[pos] = mesa; ocupacion[mesa]++;` | Escribe la decisión en el arreglo solución y actualiza la ocupación | Asignación |
| `if (backtracking(pos + 1)) return true;` | Baja un nivel. Si abajo hubo éxito, lo propaga sin deshacer | Llamada recursiva |
| `ocupacion[mesa]--; sol[pos] = -1;` | La rama falló: deja el estado como estaba antes de elegir | Retroceso y restauración |
| *(rama `else` implícita)* | Si `esValida` es falso, esa mesa ni siquiera se intenta | Poda |
| `return false;` | Ninguna mesa sirvió: la decisión anterior debe cambiar | Retroceso al nivel anterior |

El código completo de la versión definitiva, copiado del fuente con sus números de línea, está en `CODIGO_ALGORITMO.md`.

## 4. Versión definitiva

El esqueleto es el mismo (caso base, ciclo de mesas, validar, elegir, llamada, deshacer). Cambia lo siguiente.

### 4.1 Orden de búsqueda (`OrdenBusqueda.heuristico`)

1. Los miembros de un grupo de unión van **consecutivos**: al sentarse el primero, los demás solo tienen una mesa posible.
2. Los grupos se ordenan por:
   - menos mesas permitidas para el grupo completo;
   - después, grupos más grandes;
   - después, más conflictos;
   - por último, el menor índice, para desempatar de forma determinista.

El orden no cambia el conjunto de soluciones, solo el recorrido. Con él, los fallos aparecen arriba del árbol, donde una
poda elimina más ramas.

### 4.2 Validación parcial (`Restricciones.esValida`)

Comprueba lo mismo que la básica, con dos diferencias:

- **Unión pendiente.** No rechaza una unión con alguien que aún no tiene mesa; se comprueba cuando ese compañero se
  sienta.
- **Unión anticipada.** El invitado y los miembros de su grupo que siguen sin mesa deben **caber juntos** en esa mesa;
  si no caben, se poda ya.

Todas estas comprobaciones son **seguras**: solo descartan asignaciones parciales que ninguna completación podría
arreglar. Por eso no se pierde ninguna solución.

Cada poda devuelve un `Rechazo` con la restricción (`UBICACION`, `CAPACIDAD`, `INCOMPATIBILIDAD`, `VECINDAD`, `UNION` o
`COSTO`) y un motivo en español. La interfaz los muestra tal cual.

### 4.3 Reorganización con mínimos movimientos (ramificación y poda)

Al reorganizar, el motor recibe la distribución anterior `anterior[g]`. Un **movimiento** es un invitado que ya tenía mesa
y termina en otra. Si su mesa anterior desapareció, `anterior[g] = −1` y también cuenta como movimiento. Los invitados
nuevos y los retirados no cuentan.

- **Valor de cada opción.** `costoDe(g, mesa)` vale 1 si el invitado estaba ubicado y la mesa no es la anterior; 0 en
  otro caso. La mesa anterior se prueba **primero** (`mesaCandidata`), así la primera solución encontrada ya suele mover
  a pocos invitados.
- **Recorrido.** No se detiene en el caso base: guarda una **copia** (`mesaDe.clone()`) si mejora el costo y sigue
  buscando.
- **Poda por costo.** Se poda cuando el costo ya no puede mejorar la mejor solución conocida:
  - en la opción: `costo + costoOpcion ≥ mejorCosto`;
  - en el nodo: `costo + movimientosInevitables(pos) ≥ mejorCosto`.

  `movimientosInevitables` cuenta los invitados aún sin decidir que estaban ubicados y cuya mesa anterior ya **no** es
  válida con la asignación parcial actual. Cualquier completación tendrá que moverlos, así que es una cota inferior
  válida y no descarta el óptimo (fundamento abajo).

**Fundamento de la cota (auditoría de cierre).** Sea `h` un invitado pendiente y `t = anterior[h]`. Si
`esValida(h, t, …)` falla ahora, falla en toda completación de la rama, porque cada comprobación es una condición
necesaria que solo puede empeorar al sentar a más personas:

| Comprobación | Por qué no puede volver a ser válida más abajo en la rama |
|---|---|
| Zona (`permitida`) | Es un dato fijo |
| Capacidad | `ocupacion[t]` solo crece mientras se baja por la rama |
| Incompatibilidad y vecindad | Los ya sentados no se mueven dentro de la rama; solo se añaden personas |
| Unión directa | El compañero ya sentado en otra mesa sigue ahí |
| Unión anticipada | Por sí sola no es monótona: si otro miembro del grupo se sienta en otra mesa, `sinMesa` baja. Pero entonces el grupo ya no puede terminar entero en `t`. Si termina en `t`, la ocupación final de `t` es al menos `ocupacion[t] + sinMesa[grupo]`, que ya supera la capacidad. En ambos casos `h` no acaba en `t` en ninguna solución válida |

Por tanto, cada invitado contado se moverá con seguridad, `costo + movimientosInevitables` nunca supera el costo de
ninguna completación, y una poda con `≥ mejorCosto` solo descarta ramas que no pueden ser **estrictamente** mejores.
La poda por opción (`costo + costoOpcion ≥ mejorCosto`) es segura porque los costos nunca son negativos.

#### Caso Cristina: por qué 0 movimientos es imposible

Datos de `evidence/cierre/cristina.json`. Hay 8 puestos libres (2 en la mesa 7 y 6 en la mesa 8), pero:

| Mesa | Motivo por el que Cristina no puede sentarse sin mover a nadie |
|---|---|
| 1 y 2 | Zona «cerca de los novios», que Cristina debe evitar |
| 3, 4, 5 y 6 | Llenas (6/6) |
| 7 y 8 | Unión obligatoria con Alejandra, que está en la mesa 6 |

Con 0 movimientos, Alejandra sigue en la mesa 6, que está llena, y Cristina tiene que sentarse con ella: es imposible.
El mínimo es, por tanto, al menos 1. La solución devuelta mueve exactamente a una persona (Viviana pasa de la mesa 6 a la
7, lo que deja sitio a Cristina junto a Alejandra) y `ValidadorSolucion` la acepta. Así que el mínimo es 1 por este
argumento directo, independiente de la ramificación y poda, que llega a lo mismo (`OPTIMO_DEMOSTRADO`).

**Dónde ocurren los retrocesos.** En la traza real (823 eventos, sin truncar), la mejor solución aparece en el evento 187
y **no hay retrocesos antes**. El orden heurístico y «mesa anterior primero» bajan directo a la solución de 1
movimiento. Los 41 retrocesos y las 109 podas por costo ocurren **después**, mientras el motor recorre las alternativas
para demostrar que no hay otra con 0 movimientos. Son retrocesos reales del motor, pero de la fase de demostración, no
callejones sin salida antes de la primera solución. Los callejones sin salida reales se ven con la estrategia básica
(19 844 retrocesos en la boda) y en las pruebas de escritorio 2 y 3 (`DESKTOP_TRACE.md`).
- **Óptimo demostrado.** Si el recorrido termina sin límite ni cancelación, la mejor solución guardada es la de menos
  movimientos: el estado es `OPTIMO_DEMOSTRADO`.
- **Límite alcanzado.** Si se alcanzó un límite, se devuelve la mejor conocida como `SOLUCION_SIN_OPTIMALIDAD`, sin
  afirmar que sea mínima.

La prueba `existenciaYOptimalidadEnProblemasAleatorios` compara el número de movimientos con una enumeración exhaustiva
independiente (`Exhaustivo.java`, que prueba las mᴺ asignaciones) en 120 casos. Así se comprueba la optimalidad en
problemas pequeños.

### 4.4 Ubicación directa

Antes de buscar, `analizarUbicacionDirecta` responde para cada invitado nuevo: «¿en qué mesas podría sentarse **sin
mover a nadie**?», con el motivo de cada mesa rechazada. La interfaz lo muestra en el bloque «Primer intento: ubicar a
los nuevos sin mover a nadie».

### 4.5 Estado compartido y retroceso

`sol`, `mesaDe`, `ocupacion`, `sinMesa` y `costo` se modifican al elegir y se restauran **en orden inverso** al deshacer.
`RestauracionTest` comprueba que, tras una búsqueda completa sin solución, todos vuelven a su valor inicial, y que la
mejor solución se guarda como copia y no como referencia.

**¿Qué pasa si no se deshace?** `ocupacion` quedaría inflada: mesas vacías parecerían llenas y se perderían soluciones.
`sol` conservaría asignaciones de ramas abandonadas y el validador vería «fantasmas». El algoritmo podría responder «sin
solución» cuando sí la hay.

### 4.6 Límites y cancelación

`debeDetener()` se consulta al entrar en cada llamada:

- cancelación: siempre;
- número de nodos: siempre;
- tiempo: cada 256 llamadas, para no leer el reloj en cada nodo.

Un límite nunca se traduce en «sin solución». Ver los estados en `API_CONTRACT.md`.

### 4.7 Traza

Cada decisión emite un `Evento` (`TRACE_EVENT_CONTRACT.md`). Solo se guardan los primeros `maxEventos` (3 000 por
defecto); `eventosTotales` y las métricas siguen siendo exactas, y `trazaTruncada` lo indica.

## 5. Análisis previo (sin buscar)

`ConstructorProblema` declara `SIN_SOLUCION` **sin buscar** cuando puede demostrarlo directamente:

- capacidad total insuficiente;
- invitado sin ninguna mesa permitida;
- grupo de unión que no cabe en ninguna mesa;
- unión entre dos personas en conflicto, incluso de forma transitiva.

Declara `ENTRADA_INVALIDA` cuando hay ids repetidos, referencias inexistentes o un menor sin adulto responsable. Nunca
modifica restricciones.

## 6. Comparación medida (boda inicial)

| | Básica | Definitiva |
|---|---|---|
| Llamadas recursivas hasta la primera solución | 19 885 | 41 |
| Mediana del motor (`metricas.milisegundos`) | 1 ms | 0 ms |

Medido con `tools/medir-api.mjs`; datos en `docs/evidence/performance/api-2026-12-03.txt`. Ver `PERFORMANCE_REPORT.md`.
