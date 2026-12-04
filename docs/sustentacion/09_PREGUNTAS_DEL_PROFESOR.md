# 09 · Preguntas del profesor (58 preguntas con respuesta)

Respuestas cortas, para decir en voz alta. Entre paréntesis, dónde está la prueba en el código o en los documentos.
Las cifras que aparecen se obtuvieron ejecutando el motor real; ninguna es una estimación, salvo donde se dice.

## A. El método

**1. ¿Qué es backtracking?**
Una búsqueda que construye la solución paso a paso (un invitado cada vez), revisa las reglas en cada paso y, si llega a
un punto sin salida, deshace la última decisión y prueba otra. Se resume en: elegir, explorar, deshacer.

**2. ¿Cuáles son las cuatro preguntas de la metodología y cómo las responden?**
Cada casilla: `sol[pos]` es la mesa del invitado `pos`. Completa: `pos == n`. Opciones: las `m` mesas. Restricciones:
`esValida`, antes de la llamada recursiva.

**3. ¿Cuál es el caso base?**
`pos == n` (académica, línea 46; definitiva, línea 126): todos los invitados tienen mesa.

**4. ¿Por qué es recursivo?**
Porque decidir la mesa del invitado `pos` deja el mismo problema con un invitado menos: `backtracking(pos + 1)`.
La pila de llamadas guarda en qué mesa iba cada invitado, así que retroceder es simplemente volver de una llamada.

**5. ¿Qué diferencia hay entre una poda y un retroceso?**
La poda descarta una mesa **antes** de elegirla (`esValida` dice que no; no hay nada que deshacer). El retroceso deshace
una mesa **después** de explorarla sin éxito (la llamada recursiva devolvió `false`). «Podar es no entrar; retroceder es
salir.»

**6. ¿Por qué se valida antes de la llamada recursiva y no al final?**
Porque así una regla rota descarta de una vez todas las combinaciones que empiezan con esa decisión. Validar al final
obligaría a construir las 8⁴⁰ asignaciones completas.

**7. ¿La poda puede eliminar una solución válida?**
No. `esValida` solo mira a los ya sentados, y cada regla solo puede empeorar al sentar a más gente: si la mesa no sirve
ahora, no servirá en ninguna forma de completar esa rama.

**8. ¿Por qué no se rechaza una unión cuando el compañero todavía no tiene mesa?**
Porque aún puede sentarse en la misma mesa. Se comprueba cuando le toque al compañero. Rechazarla antes sí perdería
soluciones.

**9. ¿Qué devuelve la función y para qué sirve ese `boolean`?**
`true` si desde ese punto se completó una solución (o si hay que detenerse); `false` si no. El invitado anterior usa ese
`false` para saber que debe deshacer y probar otra mesa.

**10. ¿Por qué no se deshace cuando la llamada devuelve `true`?**
Porque la solución está en `sol` y debe quedarse ahí. Solo se deshace lo que no llevó a ninguna parte.

## B. El código

**11. ¿Dónde está el algoritmo que usa la aplicación?**
`backend/motor/src/main/java/co/hastaquelamesa/motor/busqueda/MotorBacktracking.java`, método `backtracking`,
líneas 116–209. La validación está en `Restricciones.java`, líneas 33–54.

**12. ¿Y la versión que se explica en la pizarra?**
`BacktrackingBasico.java`, líneas 39–79. Es la estrategia «Básica» del simulador.

**13. ¿Qué es `orden[]` y por qué existe?**
`orden[pos]` dice qué invitado se decide en la posición `pos`. En la académica es 0, 1, 2…; en la definitiva se decide
primero a los más difíciles. Por eso la definitiva necesita `mesaDe[g]` para saber la mesa de un invitado concreto.

**14. ¿Qué hace `mesaCandidata`?**
Decide qué mesa probar en el intento `k`. Al reorganizar, el intento 0 es la mesa anterior del invitado (quedarse cuesta
0) y los demás recorren el resto en orden, sin repetirla (líneas 212–218).

**15. ¿Qué hace `costoDe`?**
Devuelve 1 si el invitado ya tenía mesa y se le asigna otra; 0 si vuelve a la suya o si es nuevo (líneas 221–224).

**16. ¿Qué es `sinMesa[]`?**
Cuántos miembros de cada grupo de unión faltan por sentar. Permite la «unión anticipada»: si el grupo pendiente no cabe
en la mesa, se rechaza ya (`Restricciones.java`, líneas 49–52).

**17. ¿En qué orden se restaura el estado y por qué?**
En orden inverso al de elegir: `costo`, `sinMesa`, `ocupacion`, `mesaDe`, `sol` (líneas 195–199). Así cada variable
vuelve exactamente al valor que tenía. `RestauracionTest` lo comprueba.

**18. ¿Por qué `mejor = mesaDe.clone()` y no `mejor = mesaDe`?**
Porque `mesaDe` se sigue modificando y deshaciendo. Sin `clone()`, «la mejor solución» se iría borrando al retroceder
(línea 130).

**19. ¿Qué hace `debeDetener`?**
Detiene la búsqueda si el usuario canceló, si se pasó el número máximo de nodos o el tiempo máximo. El reloj se consulta
cada 256 llamadas (líneas 241–249).

**20. ¿Qué son las llamadas a `emitir`?**
Registran cada decisión como un evento para la traza de la interfaz. No cambian la búsqueda. Se guardan hasta 3 000;
las métricas siempre son exactas.

## C. Estructuras de datos

**21. ¿Por qué matrices y no listas?**
Para que cada consulta («¿A y B están en conflicto?») cueste O(1). Con 40 invitados, `conflictos` tiene 1 600
casillas: unos 6 KB.

**22. ¿Cómo se representa un conflicto grave?**
`conflictos[g][h] = 2` (1 es normal, 0 sin conflicto). La matriz es simétrica.

**23. ¿Cómo se representan las mesas vecinas?**
`mesasVecinas[t][u]`, matriz `boolean` simétrica de m × m. En la boda las 8 mesas forman un anillo.

**24. ¿Cómo se sabe que tres personas deben ir juntas si solo hay uniones de dos en dos?**
`Problema` calcula el cierre transitivo con una pila (líneas 53–78): si A va con B y B con C, los tres quedan en el
mismo `componente`.

**25. ¿Cuánta memoria usa?**
O(n² + m² + n·m + E·n). Lo dominan las matrices n² y la traza. La recursión solo usa O(n): no se copia el estado en
cada llamada.

## D. Cristina y la reorganización

**26. ¿Por qué Cristina no cabe sin mover a nadie, si hay 8 puestos libres?**
Debe sentarse con Alejandra, que está en la mesa 6, y la mesa 6 está llena. Las mesas 7 y 8 tienen sitio pero la
separarían de Alejandra; las 1 y 2 están en la zona que debe evitar; las 3, 4 y 5 están llenas.

**27. ¿Cómo saben que el mínimo es 1 y no 0?**
Con 0 movimientos Alejandra sigue en la mesa 6, que está llena, y Cristina tiene que ir con ella: imposible. Con 1
movimiento sí se puede (Viviana a la mesa 7). Luego el mínimo es 1. El motor llega a lo mismo: `OPTIMO_DEMOSTRADO`.

**28. ¿Por qué se mueve Viviana?**
El motor garantiza el número mínimo de movimientos, no a la persona. Viviana es la última de la mesa 6 en el orden de
búsqueda (no tiene conflictos ni uniones); cuando le toca, la mesa 6 ya tiene a Alejandra, a Cristina y a otros cuatro,
y la primera mesa válida para ella es la 7.

**29. ¿Hubo retrocesos con Cristina?**
Sí, 41, pero **después** de encontrar la solución (evento 187 de 823; antes no hay ninguno). Son la fase en que el motor
recorre el resto del árbol para demostrar que no existe una solución con 0 movimientos.

**30. ¿Por qué la versión académica tiene 19 844 retrocesos y Cristina solo 41?**
Son problemas distintos. Los 19 844 son de la distribución **inicial** con orden natural: callejones sin salida reales
antes de la primera solución. Los 41 son de la reorganización con el motor definitivo, después de la solución. La
académica no hace reorganizaciones.

**31. ¿Qué es un «movimiento»?**
Un invitado que ya tenía mesa y termina en otra. Si su mesa desapareció, también cuenta. Los nuevos y los retirados no
cuentan.

**32. ¿Qué es «ubicación directa»?**
El primer intento: para cada invitado nuevo, probar cada mesa sin mover a nadie y decir por qué no sirve
(`analizarUbicacionDirecta`). La interfaz lo muestra como «Primer intento: ubicar a los nuevos sin mover a nadie».

**33. ¿Qué significa «óptimo demostrado» frente a «sin optimalidad»?**
Demostrado: el recorrido del árbol podado terminó completo, así que ninguna solución mueve a menos personas.
Sin optimalidad: un límite cortó la búsqueda; la solución es válida, pero no se afirma que sea la mínima.

## E. Optimización y complejidad

**34. ¿Qué es ramificación y poda?**
Backtracking que, además de las reglas, poda las ramas que no pueden mejorar la mejor solución conocida:
`costo + movimientosInevitables >= mejorCosto`.

**35. ¿Por qué la cota no descarta la mejor solución?**
Solo cuenta a invitados cuya mesa anterior ya no es válida, y eso no puede arreglarse más abajo en la rama (solo se
sienta a más gente). Así que la cota nunca supera el costo real. Además se compara con `>=`: solo se descartan ramas que
no serían estrictamente mejores.

**36. ¿Cuál es la complejidad temporal?**
Peor caso exponencial: O(mⁿ · m · n) para la primera solución y O(mⁿ · n · (m + n)) al reorganizar. Es un problema
NP-completo (generaliza la coloración de grafos): no se conoce un algoritmo polinomial.

**37. Si es exponencial, ¿por qué responde en milisegundos?**
Por las podas y el orden: en esta boda la definitiva recorre 41 nodos de un árbol con más de 10³⁶ hojas. Es un
resultado de **estos** datos, no una garantía general; por eso hay límites.

**38. ¿Por qué el orden heurístico ayuda tanto?**
Porque decide primero a los que tienen menos opciones. Si alguien no cabe, se descubre arriba del árbol, donde podar
elimina más ramas. Además sienta seguidos a los miembros de cada pareja.

**39. ¿Se demostró que la versión definitiva da los mismos resultados que probar todo?**
Sí, en problemas pequeños: `MotorTest` compara 120 casos generados con semilla fija contra una enumeración de todas las
asignaciones (`Exhaustivo.java`), en existencia de solución y en mínimo de movimientos.

## F. «¿Qué pasaría si…?» (cambian las condiciones)

**40. …una mesa tuviera 7 puestos?**
Funciona sin cambiar código: la capacidad es un arreglo por mesa (`capacidad[t]`) y `esValida` compara con ese valor.
En el simulador se cambia en Restricciones › Mesas.

**41. …agregamos una mesa 9?**
`m` pasa a 9 y el `for` prueba una mesa más. Hay que decir con qué mesas es vecina. El árbol crece (9ⁿ), pero las podas
siguen funcionando. Al reorganizar, nadie tenía esa mesa antes, así que sentarse en ella cuenta como movimiento para
quien ya estaba sentado.

**42. …quitamos una mesa donde había gente?**
Esas personas tienen `anterior = -1` y contarán como movimiento, porque su mesa ya no existe
(`ServicioDistribucion.java`, línea 86). Si los puestos no alcanzan, el análisis previo responde «sin solución» sin
buscar.

**43. …todas las mesas tuvieran 4 puestos?**
Hay 32 puestos para 40 invitados: `SIN_SOLUCION` demostrado **sin buscar** (`CAPACIDAD_INSUFICIENTE`), con 0 llamadas
recursivas. Comprobado en la interfaz.

**44. …Cristina además tuviera un conflicto con Alejandra?**
Debe ir con ella y no puede ir con ella: contradicción. El análisis previo responde `UNION_CONTRADICTORIA` sin buscar.

**45. …todos estuvieran en conflicto con todos?**
Cada mesa admitiría una sola persona: 8 puestos útiles para 40 invitados. El análisis previo no lo detecta (hay
48 puestos y no hay uniones contradictorias), así que el motor busca. Prueba las 8! = 40 320 formas de sentar a los
8 primeros y en todas el noveno no cabe. Resultado real: `SIN_SOLUCION`, 109 601 llamadas, 109 600 retrocesos,
unos 200 ms. Es la cuenta 1 + 8 + 8·7 + … + 8! = 109 601, que coincide exactamente con lo que midió el motor.

**46. …el conflicto de Patricia y Marcela pasara de normal a grave?**
Además de no compartir mesa, ninguna podría sentarse en una mesa vecina de la otra. Hay menos opciones válidas; el
motor sigue igual, solo cambia `conflictos[g][h]` de 1 a 2.

**47. …probáramos las mesas de la 8 a la 1 en vez de la 1 a la 8?**
El conjunto de soluciones no cambia; cambia **cuál** se encuentra primero y cuántos nodos se recorren. Al reorganizar, el
mínimo de movimientos sería el mismo (podría moverse otra persona).

**48. …olvidáramos `ocupacion[mesa]--` al deshacer?**
Las mesas parecerían más llenas de lo que están. Se rechazarían mesas válidas y el algoritmo podría decir «sin solución»
cuando sí la hay.

**49. …llega un invitado sin ningún conflicto?**
Si cabe sin mover a nadie, el mínimo es 0. Escenario B de `BodaInicialTest`: `OPTIMO_DEMOSTRADO`, 0 movimientos. Aun así
el motor hace 41 retrocesos y 109 podas por costo para terminar el recorrido: podría detenerse al llegar a 0 (nada es
menor), pero no está programado así, y en esta boda no cuesta tiempo apreciable.

**50. …el profesor pide que nadie se mueva y llega Cristina?**
No hay solución: es justo la demostración de la pregunta 27. La aplicación no tiene la opción de «prohibir
movimientos»; lo que hace es encontrar el mínimo (1) y demostrarlo.

**51. …hubiera 100 invitados?**
El mismo algoritmo sirve. El peor caso crece como mⁿ, así que podría alcanzar un límite. En ese caso la respuesta sería
«Se alcanzó el límite sin encontrar solución (no significa que no exista)», nunca un falso «no hay solución». No lo
hemos medido con 100.

**52. …quisiéramos minimizar los conflictos en vez de prohibirlos?**
Sería otro problema (reglas «blandas»). Se podría usar la misma ramificación y poda, con un costo por cada conflicto en
lugar de por cada movimiento. No está implementado.

## G. Sistema y honestidad

**53. ¿Angular calcula algo?**
No. Toda distribución viene del motor Java por la API. Si la API está apagada, la interfaz dice «Motor Java no
disponible» y no muestra ningún resultado sustituto.

**54. ¿Cómo saben que la solución del motor es correcta?**
`ValidadorSolucion` la comprueba de forma independiente, con la configuración original y sin usar el código de la
búsqueda. Si la rechazara, el estado sería `ERROR_INTERNO` y no se mostraría como válida.

**55. ¿Qué diferencia hay entre «sin solución» y «límite alcanzado»?**
«Sin solución» está demostrado (análisis previo o árbol completo). «Límite alcanzado» solo dice que se acabó el tiempo o
los nodos; **no** demuestra nada.

**56. ¿Qué pasa si cancelo la búsqueda?**
El estado es `CANCELADO` y se descarta la mejor solución parcial: no se muestra nada a medias.

**57. ¿Cuántas pruebas automáticas tiene el proyecto?**
177: 46 del motor, 6 de la API y 125 del frontend. Todas aprobadas en la verificación del 4 de diciembre de 2026.

**58. ¿Los niveles de `/aprende` usan el motor?**
No. Son guiones verificados con fines didácticos y así están rotulados. Las búsquedas reales están en el simulador, el
visualizador y el salón («Sentar según el motor»).
