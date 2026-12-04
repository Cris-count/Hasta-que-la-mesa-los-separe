# 03 · Backtracking desde cero

## La idea con una imagen

Imaginen que sientan a los invitados **uno por uno**. Para cada invitado prueban la mesa 1; si se puede, lo sientan
y pasan al siguiente. Si llegan a un invitado que no cabe en **ninguna** mesa, la culpa es de una decisión anterior:
**se levantan** del último invitado que sentaron, le prueban la siguiente mesa y siguen. Eso es backtracking:

> **Elegir → explorar → deshacer.**

## Las cuatro preguntas de la metodología

| Pregunta | Respuesta en este proyecto |
|---|---|
| 1. ¿Qué representa cada casilla del vector solución? | `sol[pos]` = la mesa del invitado de la posición `pos` |
| 2. ¿Cuándo está completa la solución? (caso base) | Cuando `pos == n`: todos los invitados tienen mesa |
| 3. ¿Qué opciones tiene cada casilla? | Las `m` mesas: un ciclo `for` de 0 a m−1 |
| 4. ¿Qué restricciones se revisan? | Capacidad, zona, incompatibilidad, conflicto grave en mesa vecina y unión. Se revisan con `esValida` **antes** de la llamada recursiva |

Si saben responder estas cuatro preguntas, saben explicar el algoritmo.

## El código real que se escribe en la pizarra

Es el método `backtracking` de `BacktrackingBasico.java` (líneas 39–67). Sin quitar ni añadir nada:

```java
    private boolean backtracking(int pos) {
        nodos++;
        profundidadMaxima = Math.max(profundidadMaxima, pos);
        if (maxNodos > 0 && nodos > maxNodos) {
            limiteAlcanzado = true;
            return false;
        }
        if (pos == sol.length) {                       // caso base
            return true;
        }
        for (int mesa = 0; mesa < ocupacion.length; mesa++) {   // opciones
            opciones++;
            if (esValida(pos, mesa)) {                 // restricciones
                sol[pos] = mesa;                       // elegir
                ocupacion[mesa]++;
                asignaciones++;
                if (backtracking(pos + 1)) {           // llamada recursiva
                    return true;
                }
                ocupacion[mesa]--;                     // deshacer
                sol[pos] = -1;
                retrocesos++;
                if (limiteAlcanzado) return false;
            } else {
                podas++;                               // poda
            }
        }
        return false;
    }
```

Para la pizarra, lo esencial son estas líneas: el caso base, el `for`, `esValida`, elegir, la llamada recursiva,
deshacer y el `return false` final. Los contadores (`nodos++`, `opciones++`…) y el límite de nodos solo sirven para
medir y para no quedarse colgado; el algoritmo funciona igual sin ellos.

## Cómo se lee, de arriba abajo

1. **Caso base.** Si `pos == sol.length` ya se decidieron todos: hay solución y se devuelve `true`.
2. **Ciclo de opciones.** Para el invitado `pos`, se prueba cada mesa en orden.
3. **Restricciones.** `esValida(pos, mesa)` mira solo a los invitados **ya sentados** (0 … pos−1).
4. **Poda.** Si la mesa no es válida, no se baja por esa rama: se cuenta una poda y se prueba la siguiente mesa.
5. **Elegir.** Si es válida, se anota `sol[pos] = mesa` y se ocupa un puesto.
6. **Llamada recursiva.** Se pasa al siguiente invitado: `backtracking(pos + 1)`.
7. **Éxito.** Si la llamada devolvió `true`, la solución está completa: se devuelve `true` hacia arriba sin deshacer.
8. **Retroceso.** Si devolvió `false`, esa elección no llevó a ninguna solución: se **deshace** en orden inverso
   (`ocupacion[mesa]--`, `sol[pos] = -1`) y el ciclo prueba la siguiente mesa.
9. **Fracaso.** Si se acaban las mesas, se devuelve `false` y el invitado anterior tendrá que cambiar de mesa.

## La recursión como pila

Cada llamada es un «piso» de la pila. Con 3 invitados:

```
backtracking(3)  ← caso base: devuelve true
backtracking(2)  ← decidiendo a C
backtracking(1)  ← decidiendo a B
backtracking(0)  ← decidiendo a A
```

Cuando un piso devuelve `false`, se vuelve al piso de abajo, que continúa su ciclo `for` exactamente donde lo dejó.
Eso es el retroceso: **no hay que guardar nada especial**, la pila de Java recuerda en qué mesa iba cada invitado
(la variable `mesa` del `for`).

## El árbol de búsqueda

Cada nivel del árbol es un invitado; cada rama, una mesa. Con 2 mesas:

```
                     (inicio)
             A→m0                A→m1
        B→m0     B→m1        B→m0     B→m1
       ...       ...         ...       ...
```

- El árbol completo tiene mⁿ hojas (con 3 invitados y 2 mesas, 8).
- **Podar** es no entrar en una rama porque ya viola una regla: todas las hojas debajo desaparecen de golpe.
- **Retroceder** es volver hacia arriba después de que una rama, ya explorada, no dio solución.

## Poda y retroceso no son lo mismo

| | Poda | Retroceso |
|---|---|---|
| Cuándo | Antes de elegir: `esValida` dice que no | Después de elegir y explorar: la llamada recursiva devolvió `false` |
| Qué se hace | Nada que deshacer: se pasa a la siguiente mesa | Se deshace la asignación (`ocupacion--`, `sol = -1`) |
| Contador | `podas++` | `retrocesos++` |

El documento 06 lo explica con ejemplos reales.

## Por qué se valida antes de llamar

Si se validara al llegar al caso base, se recorrerían las 8⁴⁰ asignaciones completas. Al validar **antes**, en cuanto
una decisión rompe una regla se descartan de una vez todas las asignaciones que empiezan así. En la boda, la versión
académica encuentra la solución en 19 885 llamadas; el árbol completo tiene más de 10³⁶ hojas.

## Lo que hay que poder decir sin computador

1. `sol[pos]` es la mesa del invitado `pos`.
2. Caso base: `pos == n`.
3. Opciones: las `m` mesas, con un `for`.
4. Restricciones: `esValida`, antes de la llamada recursiva.
5. Si es válida: elegir, llamar con `pos + 1`, y si falla, deshacer en orden inverso.
6. Si no hay mesa válida: `return false`, y decide de nuevo el invitado anterior.
