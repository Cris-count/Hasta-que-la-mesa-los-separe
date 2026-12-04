# 06 · Poda y retroceso

## Las dos palabras, sin confusión

| | **Poda** | **Retroceso** |
|---|---|---|
| Qué es | Descartar una opción **antes** de elegirla | Deshacer una opción **después** de haberla explorado sin éxito |
| Quién la decide | `esValida` (o la cota de costo) | La llamada recursiva que devolvió `false` |
| ¿Hay algo que deshacer? | No: no se eligió nada | Sí: se restaura el estado |
| En el código académico | `BacktrackingBasico.java`, líneas 62–63 | Líneas 58–60 |
| En el código definitivo | `MotorBacktracking.java`, líneas 141–150 y 166–173 | Líneas 194–202 |
| Contador | `podas` | `retrocesos` |

Una frase para la pizarra: **«podar es no entrar; retroceder es salir».**

## 1. La poda por restricciones

`esValida` mira **solo a los invitados ya sentados**. Si la mesa viola una regla con ellos, la rama entera desaparece:
ninguna forma de sentar al resto podría arreglarlo.

| Tipo | Condición | Ejemplo real de la boda |
|---|---|---|
| Ubicación | La zona de la mesa no está permitida | «Cristina no puede ocupar la zona de la mesa 1» |
| Capacidad | `ocupacion[mesa] >= capacidad[mesa]` | «La mesa 6 está llena» |
| Incompatibilidad | Alguien con quien tiene conflicto ya está en esa mesa | Patricia y Marcela |
| Vecindad | Alguien con quien tiene conflicto **grave** está en una mesa vecina | Roberto y Patricia, mesas 1 y 2 |
| Unión | Su compañero obligatorio ya está en **otra** mesa | «Debe compartir mesa con Alejandra, que está en la mesa 6» |
| Unión anticipada (solo la definitiva) | El grupo de unión que falta por sentar no cabe en esta mesa | Un grupo de 3 frente a una mesa con 2 puestos libres |

**¿Es segura?** Sí: cada comprobación solo puede empeorar al sentar a más personas (la mesa se llena más, aparecen más
vecinos). Si una mesa es inválida ahora, lo seguirá siendo en toda la rama. Por eso la poda **nunca** pierde una
solución válida.

**¿Por qué no se rechaza una unión con alguien que aún no tiene mesa?** Porque todavía puede sentarse en la misma
mesa. Se comprueba cuando le toque a ese compañero (línea 76 de la académica, 46–47 de `Restricciones`).

## 2. La poda por costo (solo al reorganizar)

Al reorganizar no basta una solución: se busca la que **mueve a menos personas**. Cuando ya se conoce una solución
con `mejorCosto` movimientos, se poda cualquier rama que no pueda mejorarla:

| Dónde | Condición | Línea |
|---|---|---|
| En una opción | `costo + costoOpcion >= mejorCosto` | `MotorBacktracking.java`, 166–167 |
| En un nodo completo | `costo + movimientosInevitables(pos) >= mejorCosto` | 141–150 |

Se usa `>=` y no `>` porque una solución **igual** de buena no aporta nada: ya tenemos una.

Ejemplo real (prueba de escritorio 4, paso 13): ya hay una solución con 1 movimiento; probar C en otra mesa cuesta 1;
`0 + 1 >= 1` → se poda sin explorar.

## 3. El retroceso

Cuando un invitado no tiene **ninguna** mesa válida, su llamada devuelve `false`. El invitado anterior recibe ese
`false`, deshace su elección y prueba su siguiente mesa. Si a él tampoco le queda ninguna, devuelve `false` al
anterior, y así sucesivamente.

### La restauración, línea por línea (versión definitiva)

| Elegir (líneas 176–180) | Deshacer (líneas 195–199) |
|---|---|
| `sol[pos] = mesa;` | `sol[pos] = -1;` |
| `mesaDe[g] = mesa;` | `mesaDe[g] = -1;` |
| `ocupacion[mesa]++;` | `ocupacion[mesa]--;` |
| `sinMesa[p.componente[g]]--;` | `sinMesa[p.componente[g]]++;` |
| `costo += costoOpcion;` | `costo -= costoOpcion;` |

Se deshace en **orden inverso**. La prueba `RestauracionTest` comprueba que, tras una búsqueda completa sin solución,
`sol`, `ocupacion`, `sinMesa` y `costo` vuelven exactamente a su valor inicial.

### ¿Qué pasaría si no se deshiciera?

- `ocupacion` quedaría inflada: mesas vacías parecerían llenas y se descartarían soluciones buenas.
- `sol` y `mesaDe` conservarían a personas de ramas abandonadas: `esValida` vería «fantasmas» y rechazaría mesas que sí
  sirven.
- Resultado: el algoritmo podría decir «sin solución» cuando sí la hay.

### ¿Por qué no se deshace cuando la llamada devuelve `true`?

Porque `true` significa que se llegó al caso base (o que hay que detenerse): la solución está en `sol` y debe quedarse
ahí. En el modo de mínimos movimientos el caso base devuelve `false` a propósito para seguir buscando; la solución no
se pierde porque se guardó **una copia** antes (`mejor = mesaDe.clone()`).

## 4. Las cifras reales de la boda

| Ejecución | Llamadas | Podas | Retrocesos | Qué significa |
|---|---|---|---|---|
| Distribución inicial, académica | 19 885 | 139 022 | 19 844 | El orden natural se equivoca muchas veces y tiene que deshacer |
| Distribución inicial, definitiva | 41 | 114 | 0 | El orden heurístico baja directo: 40 invitados + el caso base |
| Llega Cristina, definitiva | 42 | 287 (109 por costo) | 41 | Los 41 retrocesos ocurren **después** de encontrar la solución (documento 07) |

**Desglose de las podas de la distribución inicial (definitiva):** capacidad 93, incompatibilidad 7, unión 5,
ubicación 4, vecindad 5.

**Por qué la académica no tiene desglose:** su `esValida` devuelve solo `true` o `false`, sin motivo. Por eso la API
cuenta sus 139 022 podas como «sin clasificar».

## 5. Retroceso ≠ «sin solución» ≠ «límite»

| Estado | Qué pasó | ¿Demuestra que no hay solución? |
|---|---|---|
| `SIN_SOLUCION` | Se recorrió **todo** el árbol podado sin encontrar nada, o el análisis previo lo demostró | **Sí** |
| `LIMITE_SIN_SOLUCION` | Se acabó el tiempo o los nodos antes de terminar | **No** |
| `CANCELADO` | El usuario pulsó «Cancelar búsqueda» | No; la mejor parcial se descarta |

Muchos retrocesos no significan que no haya solución: la académica retrocede 19 844 veces y aun así la encuentra.
