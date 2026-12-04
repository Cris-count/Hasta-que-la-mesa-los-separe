# Complejidad del backtracking

Notación:
- n = número de invitados (40 en la boda);
- m = número de mesas (8);
- c = capacidad máxima de una mesa (6).

## Tamaño del espacio de búsqueda

Cada invitado puede ir a cualquiera de las m mesas, así que hay **mⁿ** asignaciones completas posibles:

| Caso | n | m | mⁿ |
|---|---|---|---|
| Prueba de escritorio 1 | 4 | 2 | 16 |
| Nivel 5 de `/aprende` | 7 | 3 | 2 187 |
| Boda inicial | 40 | 8 | 8⁴⁰ = 2¹²⁰ ≈ 1,33 · 10³⁶ |

El árbol completo tiene un nodo raíz, m hijos, m² nietos…:

1 + m + m² + … + mⁿ = (mⁿ⁺¹ − 1)/(m − 1) nodos.

Recorrerlo entero es imposible para la boda. Por eso la poda no es una optimización opcional: es lo que hace que el
problema se pueda resolver.

## Costo por nodo

| Operación | Versión básica | Versión definitiva |
|---|---|---|
| Ciclo de opciones | m mesas | m mesas |
| `esValida` | O(pos): recorre los ya sentados | O(n): recorre todos los invitados y mira `mesaDe` |
| Elegir / deshacer | O(1) | O(1) |
| Cota `movimientosInevitables` (solo al reorganizar, con una solución ya conocida) | — | O(n²): hasta n llamadas a `esValida`, una por invitado pendiente |
| Eventos de la traza | — | O(m) eventos por nodo; cada uno copia `sol` (O(n)) solo si es de asignación, deshacer o solución **y** la traza no llegó a `maxEventos` |

Costo total por nodo: básica O(m · n); definitiva O(m · n) al buscar la primera solución y O(m · n + n²) al reorganizar.

**Peor caso (sin podas útiles),** con O(mⁿ) nodos:
- básica: O(mⁿ · m · n);
- definitiva, primera solución: O(mⁿ · m · n);
- definitiva al reorganizar: O(mⁿ · (m · n + n²)) = O(mⁿ · n · (m + n));
- más un término fijo O(maxEventos · n) por las copias de `sol` en la traza, que no crece con el árbol.

(Una versión anterior de este documento daba O(mⁿ · m · n²) al reorganizar. Es una cota superior correcta, pero no
ajustada: la cota de movimientos se calcula una vez por nodo, no una vez por mesa.)

Este peor caso es exponencial y ninguna poda lo cambia en teoría. El problema generaliza la coloración de grafos con
capacidades, que es NP-completo, y no se conoce un algoritmo polinomial.

## Memoria (complejidad espacial)

g = número de grupos de unión (g ≤ n); E = `maxEventos` (3 000 por defecto).

| Estructura | Dónde | Tamaño | Boda (n = 40, m = 8) |
|---|---|---|---|
| `conflictos[][]` (`int`) | `Problema` | n² | 1 600 casillas |
| `juntos[][]` (`boolean`) | `Problema` | n² | 1 600 casillas |
| `permitida[][]` (`boolean`) | `Problema` | n · m | 320 casillas |
| `mesasVecinas[][]` (`boolean`) | `Problema` | m² | 64 casillas |
| `capacidad`, `numeroMesa`, `idMesa` | `Problema` | O(m) | |
| `nombre`, `idInvitado`, `componente`, `miembros` | `Problema` | O(n) | `miembros` suma n en total |
| `orden`, `sol`, `mesaDe`, `anterior`, `estabaUbicado` | `MotorBacktracking` | 5 · n | |
| `mejor` (copia de `mesaDe`) | `MotorBacktracking` | n, se reemplaza al mejorar | |
| `ocupacion` | `MotorBacktracking` | m | |
| `sinMesa` | `MotorBacktracking` | g ≤ n | |
| Pila de recursión | JVM | n + 1 marcos de tamaño constante (`pos`, `padre`, `nodo`, `g`, `k`, `mesa`, `costoOpcion`, `rechazo`) | 41 o 42 marcos |
| Traza `eventos` | `MotorBacktracking` | ≤ E eventos; cada uno O(1) campos y un texto corto, más `sol` (n) en los que la copian | O(E · n) en el peor caso |
| Ubicación directa | `ServicioDistribucion` | k · m (k invitados nuevos) | 8 filas para Cristina |

**Total del motor:** O(n² + m² + n · m + E · n). Lo dominan las matrices n² y, si la traza se llena, E · n. La
recursión aporta solo O(n), porque el estado no se copia en cada llamada: se modifica y se deshace.

**Fuera del motor:**
- la API guarda en memoria cada trabajo con su respuesta completa (traza incluida) hasta 10 minutos después de
  terminar: O(J · E · n) con J trabajos vivos;
- la respuesta JSON de la boda con 431 eventos ocupa 108,7 KiB (`PERFORMANCE_REPORT.md`);
- el navegador guarda la configuración y la última distribución en `localStorage`.

`Exhaustivo.java` (enumeración de las mᴺ asignaciones) existe solo en las pruebas y no forma parte del motor.

## Lo que se midió (no estimado)

Boda inicial (40 invitados, 8 mesas), medido con `tools/medir-api.mjs`:

| Ejecución | Llamadas recursivas | Mediana del motor |
|---|---|---|
| Básica, primera solución | 19 885 | 1 ms |
| Definitiva, primera solución | 41 | 0 ms |
| Reorganizar con Cristina | 42 | `OPTIMO_DEMOSTRADO`, 1 movimiento |

41 llamadas para n = 40 significa que la versión definitiva bajó directo al caso base sin retroceder (40 niveles más
el caso base). La reorganización con Cristina necesitó 42 llamadas y aun así **demostró** el mínimo: la cota inferior
podó el resto del árbol. La básica necesitó 485 veces más llamadas para la primera solución.

Estos números son de la boda concreta, no un análisis de caso promedio. Con otras restricciones, el número de nodos
puede crecer mucho. Por eso existen los límites de 10 s / 20 M nodos al resolver y 15 s / 30 M al reorganizar, y los
estados `LIMITE_SIN_SOLUCION` y `SOLUCION_SIN_OPTIMALIDAD`.

## Por qué funcionan las podas aquí

- **Unión anticipada.** Un grupo de k personas se decide en un solo nivel útil: tras sentar al primero, los k − 1
  restantes tienen una única mesa válida.
- **Orden por grupos más restringidos.** Las decisiones con pocas opciones van primero, así que el factor de
  ramificación efectivo es bajo arriba del árbol, donde más pesa.
- **Conflicto grave.** Elimina la mesa del otro y sus dos vecinas (en el anillo de 8 mesas, 3 de 8).
- **Cota de movimientos.** Al reorganizar, en cuanto se conoce una solución con k movimientos, cualquier rama que ya
  obliga a k movimientos se corta sin explorarla.
