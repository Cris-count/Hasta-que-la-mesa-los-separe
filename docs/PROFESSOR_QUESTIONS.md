# Preguntas posibles del profesor, con respuesta

Las respuestas remiten al código real: `BacktrackingBasico.java` para la versión de pizarra y `MotorBacktracking.java`
para el motor definitivo.

## Método

**¿Cuál es el caso base?**
Cuando `pos == n`: todos los invitados tienen mesa. Como cada asignación pasó `esValida` antes de bajar, la distribución
completa es válida.
- En la versión básica devuelve `true` y la búsqueda termina.
- Al reorganizar, guarda una copia si mejora el costo y **sigue buscando** para demostrar el mínimo.

**¿Qué representa `pos`?**
La posición en el orden de búsqueda: cuántas decisiones se han tomado y cuál toca ahora.
- En la versión básica, `pos` es directamente el índice del invitado.
- En la definitiva, el invitado es `orden[pos]`.

**¿Qué representa `sol[]`?**
`sol[pos]` representa la mesa asignada al invitado situado en la posición `pos` del orden de búsqueda; vale −1 si aún
no se ha decidido.

**¿Por qué utilizar un arreglo?**
Cada invitado tiene exactamente una mesa, así que basta un entero por invitado. Se accede por posición en O(1) y se
deshace en O(1) (`sol[pos] = -1`). Con `ocupacion[]` (puestos usados por mesa), comprobar la capacidad también es O(1)
sin recorrer `sol`.

**¿Por qué utilizar una matriz?**
La pregunta más repetida durante la búsqueda es «¿estos dos están en conflicto?». `conflictos[g][h]` la responde en O(1).
Con 40 invitados son 1 600 casillas, una memoria despreciable. También son matrices:
- `juntos[][]`: uniones;
- `mesasVecinas[][]`: vecindad, para el conflicto grave;
- `permitida[][]`: zonas por invitado.

**¿Dónde se realiza la poda?**
En el ciclo de opciones, **antes** de la llamada recursiva: `if (esValida(...))`. Si devuelve `false`, esa mesa no se
explora y todo su subárbol queda descartado.

El motor definitivo poda además:
- por **unión anticipada**: el grupo no cabe en la mesa;
- por **costo** al reorganizar: la rama ya no puede mejorar la mejor solución conocida.

**¿Dónde se realiza el retroceso?**
Cuando el `for` termina sin que ninguna mesa lleve al caso base, la función devuelve `false`. El control vuelve a la
llamada de `pos − 1`, que deshace su elección y prueba su siguiente mesa. La prueba de escritorio 2
(`DESKTOP_TRACE.md`) retrocede 8 veces hasta la raíz.

**¿Qué sucede si no deshacemos una asignación?**
- `ocupacion[]` queda inflada: mesas libres parecerían llenas y se podarían ramas válidas.
- `sol[]` conserva decisiones de ramas abandonadas, que el validador vería como invitados «fantasma».

El algoritmo podría declarar «sin solución» cuando sí existe. `RestauracionTest` comprueba que, tras una búsqueda
completa, todo vuelve a su estado inicial.

## Cambios dinámicos

**¿Qué sucede al agregar otro invitado?**
1. Se recibe la configuración nueva junto con la distribución anterior.
2. Primero se mira si el invitado cabe **sin mover a nadie** («Primer intento» en el panel del motor).
3. Luego se ejecuta la búsqueda que minimiza movimientos, probando para cada invitado su mesa anterior en primer lugar.
4. Si cabe directamente, el resultado es 0 movimientos (escenario B). Si no, el motor busca el mínimo y lo demuestra
   (Cristina: 1 movimiento).

**¿Qué sucede si agregamos una restricción?**
- Si contradice otras (una unión entre personas en conflicto, incluso por una cadena), el análisis previo lo demuestra
  sin buscar: `UNION_CONTRADICTORIA`.
- Si no, el motor revisa si la distribución anterior sigue siendo válida (`anteriorValida`, `violacionesAnterior`) y
  reorganiza con el mínimo de movimientos.

**¿Qué sucede cuando no existe solución?**
Hay dos formas de saberlo, y en ambas se informa `SIN_SOLUCION`:
- **Sin buscar.** El análisis previo encuentra capacidad insuficiente, un invitado sin mesa permitida, un grupo que no
  cabe o una unión contradictoria.
- **Buscando.** El motor recorre **todo** el árbol podado sin llegar al caso base.

En ningún caso se retira a nadie ni se cambian reglas. Si en cambio se agota un límite, el estado es
`LIMITE_SIN_SOLUCION`, que **no** demuestra nada.

**¿Por qué el invitado nuevo no cuenta como movimiento?**
Un movimiento es «alguien que ya estaba sentado cambia de mesa». El invitado nuevo no tenía mesa: sentarlo en
cualquiera es inevitable y no molesta a nadie. Tampoco cuentan los invitados retirados. Sí cuenta quien estaba en una
mesa que se eliminó.

## Optimalidad y validez

**¿Cómo sabemos que una solución es válida?**
Por dos comprobaciones independientes:
1. `esValida` durante la búsqueda (validación parcial);
2. `ValidadorSolucion` al final, con los ids originales y sin reutilizar el código de la búsqueda.

Si el validador rechaza la solución, el resultado es `ERROR_INTERNO` y no se muestra.

**¿Cómo sabemos que es óptima?**
Al reorganizar, el motor no se detiene en la primera solución: recorre todo el árbol podado. Solo poda una rama cuando
su costo más los movimientos **inevitables** ya alcanza la mejor solución conocida. Esa cota es inferior y válida, así
que nunca descarta una solución mejor.

Si el recorrido termina sin límite ni cancelación, el estado es `OPTIMO_DEMOSTRADO`. Además, en 120 casos pequeños el
mínimo coincidió con el de una enumeración exhaustiva independiente.

**¿Cuál es la complejidad?**
- Hay mᴺ asignaciones completas; el árbol tiene (mᴺ⁺¹ − 1)/(m − 1) nodos.
- Peor caso de la versión básica: O(mᴺ · m · n). Al reorganizar se suma O(n²) por nodo para la cota:
  O(mᴺ · n · (m + n)).
- Memoria: O(n² + m² + n·m) por las matrices, O(n) por el estado y la pila de recursión, y O(E · n) por la traza
  acotada a E = 3 000 eventos. Total O(n² + m² + n·m + E·n).

**¿Cómo sabe que con Cristina no se podía sin mover a nadie?**
Con 0 movimientos, Alejandra sigue en la mesa 6, que está llena, y la unión obliga a Cristina a sentarse con ella. Las
mesas 1 y 2 están en la zona que Cristina debe evitar, y las 7 y 8 tienen sitio pero la separarían de Alejandra. Así
que hacen falta al menos 1 movimiento. El motor devuelve una solución validada con exactamente 1 (Viviana pasa a la mesa
7): el mínimo es 1. El bloque «Primer intento» de la interfaz muestra esas 8 razones.

**¿Hubo retrocesos con Cristina?**
Sí, 41, pero hay que decir cuándo. El motor llega a la solución de 1 movimiento en el primer descenso, sin retroceder.
Los 41 retrocesos y las 109 podas por costo ocurren después, al comprobar que no existe una solución con 0 movimientos.
Los callejones sin salida antes de la primera solución se ven con la estrategia básica y en las pruebas de escritorio
2 y 3.

Detalle en `BACKTRACKING_COMPLEXITY.md`.

**¿Por qué backtracking y no fuerza bruta sin poda?**
- La fuerza bruta generaría las 8⁴⁰ ≈ 1,3 · 10³⁶ distribuciones completas y después las comprobaría.
- Backtracking comprueba cada decisión al tomarla y abandona la rama en cuanto falla.

En la boda, la versión básica encontró la primera solución en 19 885 llamadas y la definitiva en 41. Además, si
backtracking recorre todo el árbol sin éxito, **demuestra** que no hay solución.

## Variaciones del problema

**¿Qué cambiaría si tenemos diez mesas?**
- El código no cambia: m es un dato. El ciclo de opciones prueba 10 mesas, `ocupacion` tiene 10 casillas y
  `mesasVecinas` es 10 × 10.
- La capacidad total sube y suele haber más soluciones. El espacio de búsqueda crece a 10ᴺ, pero la poda sigue
  actuando.
- En la interfaz se agregan mesas desde «Restricciones › Mesas» (hasta 12) y el salón las dibuja intercaladas en el
  anillo.

**¿Qué cambiaría si las capacidades fueran diferentes?**
Nada en el algoritmo: `capacidad[]` ya es un arreglo por mesa. El salón dibuja cada mesa con un radio proporcional a su
capacidad y genera tantas sillas como puestos.

**¿Qué ocurre si reducimos la capacidad?**
- Si la capacidad total queda por debajo del número de invitados, el análisis previo lo demuestra sin buscar
  («32 sillas para 40 invitados»).
- Si no, hay más podas por capacidad. La distribución anterior puede quedar inválida y la reorganización moverá a
  quien haga falta, con el mínimo demostrado.
