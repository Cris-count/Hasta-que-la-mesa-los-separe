# 07 · La reorganización de Cristina

Fuente de todas las cifras: la solicitud y la respuesta reales guardadas en `docs/evidence/cierre/cristina.json`, la
prueba `BodaInicialTest` (escenario D) y la repetición en la interfaz y por la API del 4 de diciembre de 2026.

## 1. Quién es Cristina y qué exige

Cristina llega sin avisar. Sus restricciones:

| Restricción | Con quién | Motivo |
|---|---|---|
| Conflicto normal | Roberto, Patricia y Marcela | Antigua amante de Roberto |
| **Unión obligatoria** | **Alejandra** | Cristina solo conoce a Alejandra |
| Ubicación: **evitar** «cerca de los novios» | — | Mejor lejos de los novios |

## 2. La situación antes de que llegue

La distribución inicial calculada por el motor (40 invitados):

| Mesa | Zona | Ocupación | Invitados |
|---|---|---|---|
| 1 | Cerca de los novios | 6/6 | Roberto, Marcela, Daniela, Andrés, Jorge, Sandra |
| 2 | Cerca de los novios | 6/6 | Camila, Teresa, Eduardo, Sofía, Isabella, Martín |
| 3 | Centro | 6/6 | Nicolás, Mariana, Gloria, Alberto, Samuel, Juliana |
| 4 | Fondo | 6/6 | Patricia, Fernando, Mauricio, Beatriz, Óscar, Manuela |
| 5 | Centro | 6/6 | Claudia, Ricardo, Lucía, Salomé, Catalina, Gabriela |
| 6 | Fondo | **6/6** | Felipe, Verónica, Valeria, **Alejandra**, Daniel, **Viviana** |
| 7 | Fondo | 4/6 | Esteban, Santiago, Carolina, Hernán |
| 8 | Fondo | 0/6 | (vacía) |

Hay **8 puestos libres** (2 en la mesa 7 y 6 en la mesa 8). Y aun así Cristina no cabe.

## 3. Primer intento: sentarla sin mover a nadie

Antes de buscar, el motor prueba cada mesa con `analizarUbicacionDirecta` (`ServicioDistribucion.java`, líneas 104–127),
que usa la misma `Restricciones.esValida`. Respuesta real, mesa por mesa:

| Mesa | ¿Posible? | Motivo que devuelve el motor |
|---|---|---|
| 1 | No | Cristina no puede ocupar la zona de la mesa 1 |
| 2 | No | Cristina no puede ocupar la zona de la mesa 2 |
| 3 | No | La mesa 3 está llena |
| 4 | No | La mesa 4 está llena |
| 5 | No | La mesa 5 está llena |
| 6 | No | La mesa 6 está llena |
| 7 | No | Debe compartir mesa con Alejandra, que está en la mesa 6 |
| 8 | No | Debe compartir mesa con Alejandra, que está en la mesa 6 |

## 4. La demostración: con 0 movimientos es imposible

Se puede razonar en la pizarra, sin computador:

1. **Alejandra permanece en la mesa 6.** Si no se mueve a nadie, Alejandra sigue donde estaba.
2. **Cristina debe compartir mesa con Alejandra.** Es su unión obligatoria. Así que Cristina tendría que ir a la
   mesa 6, y a ninguna otra (por eso se rechazan las mesas 7 y 8).
3. **La mesa 6 inicialmente está llena** (6 de 6). Sin mover a nadie, no hay puesto para Cristina.
4. Conclusión: **con 0 movimientos no existe solución**. El mínimo es, como poco, 1.

## 5. La solución: un solo movimiento

5. **Viviana cambia de la mesa 6 a la 7.** Viviana no tiene conflictos ni uniones, y la mesa 7 tenía 2 puestos libres.
6. **Cristina ocupa el puesto que queda libre** en la mesa 6, junto a Alejandra. La mesa 6 no está cerca de los novios
   y allí no hay nadie con quien Cristina tenga conflicto (Roberto y Marcela están en la 1, Patricia en la 4).
7. El validador independiente (`ValidadorSolucion`) acepta la distribución.
8. Como 0 es imposible (punto 4) y 1 es posible (punto 5): **el mínimo demostrado es un movimiento**.

| Mesa | Después |
|---|---|
| 6 | Felipe, Verónica, Valeria, Alejandra, Daniel, **Cristina** (6/6) |
| 7 | Esteban, Santiago, Carolina, **Viviana**, Hernán (5/6) |
| Las demás | Sin cambios |

El motor llega a la misma conclusión por su cuenta: estado `OPTIMO_DEMOSTRADO`, «Distribución válida con el mínimo de
movimientos demostrado: 1».

## 6. ¿Por qué Viviana y no otra persona?

El motor garantiza el **número** mínimo de movimientos, no a **quién** se mueve. Puede haber otras soluciones con un
solo movimiento; el motor devuelve la primera de costo mínimo que encuentra en su orden de búsqueda. La traza real
muestra por qué es Viviana:

1. El orden heurístico empieza por el grupo más restringido: **Alejandra** (pos 0) y **Cristina** (pos 1).
2. Alejandra prueba primero su mesa anterior, la 6, y se sienta (costo 0).
3. Cristina, que es nueva, prueba las mesas en orden: 1 y 2 se podan por zona; 3, 4 y 5 por unión (Alejandra está en
   la 6); en la 6 se sienta.
4. Luego se sienta a los demás, cada uno primero en su mesa anterior. En la mesa 6 ya están Alejandra y Cristina, así
   que solo caben 4 de sus 5 ocupantes anteriores. En el orden de búsqueda, Viviana es la última de ellos (pos 37),
   porque no tiene conflictos ni uniones.
5. Viviana prueba la mesa 6 (anterior): **llena**. Prueba 1, 2, 3, 4 y 5: llenas. Prueba la 7: válida, costo 1.
6. El resto se sienta en su mesa anterior y se llega al caso base: **nueva mejor solución con 1 movimiento**
   (evento 187 de 823).

## 7. Las cifras de la búsqueda

| Métrica | Valor real |
|---|---|
| Estado | `OPTIMO_DEMOSTRADO` |
| Movimientos | 1 |
| Llamadas recursivas | 42 (41 personas + el caso base) |
| Opciones evaluadas | 328 |
| Asignaciones | 41 |
| Podas | 287: capacidad 90, incompatibilidad 9, unión 67, ubicación 6, vecindad 6, **costo 109** |
| Retrocesos | 41 |
| Eventos de la traza | 823 de 823 (sin recortar) |
| Primera (y mejor) solución | Evento 187 |
| Retrocesos antes del evento 187 | **0** |

## 8. Los 41 retrocesos: cuándo ocurren de verdad

**Los 41 retrocesos no ocurrieron antes de encontrar la primera solución.** En la traza real, del evento 0 al 187 no
hay ningún «deshacer»: el motor baja en línea recta hasta la solución de 1 movimiento.

Después, el modo de mínimos movimientos **no se detiene**: el caso base devuelve `false` para seguir buscando una
solución con 0 movimientos. El motor vuelve hacia arriba nivel por nivel:

- en cada nivel **deshace** la asignación (un retroceso: 41 niveles, 41 retrocesos);
- prueba las otras mesas del invitado, y casi todas se podan **por costo**, porque moverlo ya costaría 1 y ya hay una
  solución con 1 (las 109 podas por costo).

Al llegar a la raíz sin encontrar nada mejor, el recorrido terminó **completo**: eso es lo que convierte «una solución
de 1 movimiento» en «el mínimo **demostrado** es 1».

Son retrocesos reales del motor, pero de la **fase de demostración**, no callejones sin salida.

## 9. Comparación con los 19 844 retrocesos de la versión académica

Son dos cosas distintas y no se deben mezclar:

| | 41 retrocesos | 19 844 retrocesos |
|---|---|---|
| Versión | Definitiva (`MotorBacktracking`) | Académica (`BacktrackingBasico`) |
| Problema | Reorganizar con Cristina (41 invitados) | Distribución **inicial** (40 invitados) |
| Objetivo | Mínimo de movimientos, demostrado | La primera solución válida, sin optimizar |
| ¿Cuándo ocurren? | **Después** de la primera solución, para demostrar el mínimo | **Antes** de la primera solución: son callejones sin salida reales |
| ¿Por qué? | Recorrer el árbol podado para probar que no hay algo mejor | El orden natural (0, 1, 2…) sienta primero a gente fácil y descubre tarde los conflictos, así que tiene que deshacer mucho |
| Llamadas | 42 | 19 885 |

La versión académica **no** hace reorganizaciones: solo busca la primera solución. Por eso su cifra se compara con la
distribución inicial de la definitiva, que llega en 41 llamadas y **0** retrocesos.

**Moraleja para la exposición:** si quieren mostrar un retroceso que es un callejón sin salida, usen la prueba de
escritorio 0 o 2 (documento 05), la estrategia «Básica» del simulador o el nivel 4 de `/aprende`. Si muestran a Cristina,
digan que sus retrocesos son la demostración de optimalidad.

## 10. Cómo ejecutarlo

- **Interfaz:** `/simulador` → «Volver al caso inicial» (dos clics) → «Calcular distribución inicial» → «Llega Cristina»
  → «Agregar a la boda» → «Reorganizar con mínimos cambios». Comprobado el 4 de diciembre de 2026 en la compilación de
  producción: mismas cifras.
- **Sin interfaz:** `powershell -ExecutionPolicy Bypass -File docs\sustentacion\demo-motor.ps1 -Caso cristina`
  (documento 12).
