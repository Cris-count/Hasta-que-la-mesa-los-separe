# 08 · Optimización y complejidad

Notación: **n** = invitados (40), **m** = mesas (8), **E** = eventos que se guardan en la traza (3 000).

## 1. Las cinco mejoras de la versión definitiva

Ninguna cambia **qué** soluciones existen. Solo cambian **cuánto** hay que recorrer para encontrarlas.

| Mejora | Dónde | Qué consigue |
|---|---|---|
| Orden heurístico | `OrdenBusqueda.heuristico` | Decide primero a los más difíciles (menos mesas permitidas, grupos grandes, más conflictos). Los fallos aparecen arriba del árbol, donde una poda elimina más |
| Grupos de unión seguidos | `OrdenBusqueda.heuristico`, líneas 39–43 | Al sentar al primero de una pareja, el otro solo tiene una mesa posible |
| Unión anticipada | `Restricciones.esValida`, líneas 49–52 | Rechaza una mesa si el grupo entero no cabe, sin esperar a sentarlos |
| Mesa anterior primero | `MotorBacktracking.mesaCandidata` | Al reorganizar, la primera solución encontrada ya mueve a poca gente |
| Ramificación y poda por costo | `MotorBacktracking`, líneas 141–150 y 166–167 | Corta las ramas que no pueden mover a menos personas que la mejor conocida |

**Resultado medido** (boda inicial): la académica necesita 19 885 llamadas; la definitiva, 41. Es decir, unas 485
veces menos.

## 2. Ramificación y poda (minimizar movimientos)

- **Costo:** cuántos invitados que ya tenían mesa terminan en otra. Los nuevos no cuentan.
- **Ramificar:** el backtracking normal, probando mesas.
- **Acotar:** cuando ya se conoce una solución con `mejorCosto` movimientos, se calcula una **cota inferior** de lo
  que costará como mínimo cualquier solución de la rama actual:

  `cota = costo + movimientosInevitables(pos)`

- **Podar:** si `cota >= mejorCosto`, la rama no puede mejorar la solución conocida y se abandona.
- **Demostrar:** si el recorrido termina sin límite ni cancelación, ninguna rama podada podía ser mejor, así que la
  mejor guardada es la mínima: `OPTIMO_DEMOSTRADO`.

### Por qué la cota es válida (no pierde la mejor solución)

`movimientosInevitables` cuenta a los invitados pendientes que tenían mesa y cuya mesa anterior **ya no es válida** con
lo que hay sentado. Esos invitados tendrán que moverse sí o sí, porque al bajar por la rama solo se sienta a más gente:

| Comprobación | Por qué no puede «arreglarse» más abajo |
|---|---|
| Zona | Es un dato fijo |
| Capacidad | La ocupación solo crece al bajar |
| Incompatibilidad y vecindad | Los ya sentados no se mueven dentro de la rama; solo llega más gente |
| Unión | El compañero ya sentado en otra mesa sigue ahí |
| Unión anticipada | Si otro miembro del grupo se sienta en otra mesa, el grupo ya no puede acabar entero en la mesa anterior; y si acaba allí, esa mesa necesitará al menos los puestos que ya faltaban |

Por tanto la cota nunca es mayor que el costo real de ninguna completación, y podar con `>=` solo descarta ramas que
no pueden ser **estrictamente** mejores. La poda por opción (`costo + costoOpcion >= mejorCosto`) es segura porque el
costo nunca baja.

**Comprobación independiente:** la prueba `existenciaYOptimalidadEnProblemasAleatorios` (`MotorTest`) compara, en 120
problemas pequeños generados con semilla fija, el mínimo del motor con una enumeración de **todas** las asignaciones
(`Exhaustivo.java`). Coinciden en los 120.

## 3. Complejidad temporal

### Tamaño del árbol

Cada invitado tiene m opciones: el árbol completo tiene **mⁿ** hojas y (mⁿ⁺¹ − 1)/(m − 1) nodos.

| Caso | n | m | mⁿ |
|---|---|---|---|
| Prueba de escritorio 0 | 3 | 2 | 8 |
| Prueba de escritorio 1 | 4 | 2 | 16 |
| Boda inicial | 40 | 8 | 8⁴⁰ ≈ 1,33 · 10³⁶ |

### Costo de cada nodo

| Operación | Académica | Definitiva |
|---|---|---|
| Ciclo de opciones | m | m |
| `esValida` | O(pos) ≤ O(n): recorre a los ya sentados | O(n): recorre a todos mirando `mesaDe` |
| Elegir y deshacer | O(1) | O(1) |
| Cota `movimientosInevitables` (solo al reorganizar) | — | O(n²): hasta n llamadas a `esValida` |

### Peor caso (si ninguna poda ayudara)

| Versión | Complejidad |
|---|---|
| Académica | O(mⁿ · m · n) |
| Definitiva, primera solución | O(mⁿ · m · n) |
| Definitiva, reorganizar | O(mⁿ · (m · n + n²)) = **O(mⁿ · n · (m + n))** |

Más un término fijo O(E · n) por las copias de `sol` que se guardan en la traza.

**Es exponencial, y ninguna poda lo cambia en teoría.** El problema generaliza la coloración de grafos (cada mesa es
un «color» y dos personas en conflicto no pueden tener el mismo), que es NP-completo: no se conoce un algoritmo
polinomial. Las podas hacen que **en la práctica** se recorra una parte diminuta del árbol.

## 4. Complejidad espacial

| Estructura | Tamaño | Boda |
|---|---|---|
| `conflictos[][]`, `juntos[][]` | n² cada una | 1 600 casillas cada una |
| `permitida[][]` | n · m | 320 |
| `mesasVecinas[][]` | m² | 64 |
| Arreglos (`sol`, `mesaDe`, `orden`, `anterior`, `estabaUbicado`, `mejor`, `ocupacion`, `sinMesa`…) | O(n + m) | |
| Pila de recursión | n + 1 marcos de tamaño fijo | 41 o 42 |
| Traza | ≤ E eventos, algunos con una copia de `sol` | O(E · n) |

**Total: O(n² + m² + n · m + E · n).** La recursión gasta solo O(n) porque el estado **no se copia** en cada llamada:
se modifica y se deshace.

## 5. Lo que se midió

| Ejecución | Llamadas | Retrocesos | Tiempo del motor |
|---|---|---|---|
| Inicial, académica | 19 885 | 19 844 | entre 6 y 17 ms en las ejecuciones del 4 de diciembre |
| Inicial, definitiva | 41 | 0 | 0–2 ms |
| Cristina, definitiva | 42 | 41 | 0–2 ms, `OPTIMO_DEMOSTRADO` |

Mediana de 30 peticiones HTTP completas (`docs/PERFORMANCE_REPORT.md`): unos 15 ms para la distribución inicial
optimizada.

**Cuidado al explicarlo:** estos números son de **esta** boda, no un caso promedio. Con otras restricciones el número
de nodos puede crecer muchísimo. Por eso existen los límites (10 s y 20 millones de nodos al resolver; 15 s y
30 millones al reorganizar) y los estados `LIMITE_SIN_SOLUCION` y `SOLUCION_SIN_OPTIMALIDAD`, que **no** afirman nada
que no se haya demostrado.

## 6. Análisis previo: lo que se decide sin buscar

`ConstructorProblema` responde `SIN_SOLUCION` **sin hacer ninguna llamada recursiva** cuando lo puede demostrar
directamente:

| Código | Caso |
|---|---|
| `CAPACIDAD_INSUFICIENTE` | Hay más invitados que puestos (por ejemplo, «Hay 40 invitados y solo 32 puestos») |
| `SIN_MESA_PERMITIDA` | Un invitado no puede sentarse en ninguna mesa por las zonas |
| `GRUPO_DEMASIADO_GRANDE` | Un grupo de unión no cabe en ninguna mesa |
| `UNION_CONTRADICTORIA` | Dos personas deben ir juntas (directa o indirectamente) pero tienen un conflicto |

Y responde `ENTRADA_INVALIDA` ante datos mal formados: ids repetidos, referencias a invitados que no existen o un menor
sin adulto responsable.
