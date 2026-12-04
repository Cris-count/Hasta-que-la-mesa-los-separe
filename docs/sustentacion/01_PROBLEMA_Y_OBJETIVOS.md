# 01 · El problema y los objetivos

## La historia en una frase

Valentina y Sebastián se casan y hay que sentar a **40 invitados** en **8 mesas de 6 puestos** sin que se sienten juntas
las personas que se llevan mal, sin separar a las parejas y respetando quién debe estar lejos de los novios.
Luego llega alguien que nadie esperaba (Cristina) y hay que **reorganizar moviendo al menor número posible de personas**.

## Los datos reales de la boda

Todos estos números salen de los datos del proyecto (`src/app/data/` y `docs/evidence/cierre/cristina.json`).

| Dato | Valor |
|---|---|
| Invitados | 40 (2 son menores: Sofía y Samuel) |
| Mesas | 8, de 6 puestos cada una: 48 puestos en total |
| Conflictos | 26: 22 normales y 4 graves |
| Uniones obligatorias | 10: 8 parejas y 2 menores con su adulto responsable |
| Reglas de ubicación | 2: Juliana y Catalina deben **evitar** la zona «cerca de los novios» |

**Los 4 conflictos graves:** Roberto–Patricia y Jorge–Beatriz (divorcios conflictivos), Teresa–Gloria (discusión entre
abuelas) y Juliana–Catalina (rivalidad por Sebastián).

### Mesas, zonas y vecindad

| Mesa | Zona | Vecinas |
|---|---|---|
| 1 | Cerca de los novios | 2, 3 |
| 2 | Cerca de los novios | 1, 5 |
| 3 | Centro | 1, 4 |
| 4 | Fondo | 3, 7 |
| 5 | Centro | 2, 6 |
| 6 | Fondo | 5, 8 |
| 7 | Fondo | 4, 8 |
| 8 | Fondo | 6, 7 |

Las mesas forman un **anillo**: cada una tiene exactamente dos vecinas.

## Las reglas (restricciones)

| Regla | Qué significa | Ejemplo |
|---|---|---|
| Capacidad | Una mesa no puede tener más invitados que puestos | Máximo 6 por mesa |
| Incompatibilidad (conflicto normal) | Dos personas en conflicto no comparten mesa | Patricia y Marcela |
| Conflicto grave | Además de no compartir mesa, **tampoco** pueden estar en mesas vecinas | Roberto y Patricia |
| Unión obligatoria | Deben compartir mesa | Roberto y Marcela (pareja); Sofía con Camila (menor) |
| Ubicación | Un invitado debe evitar una zona (o solo puede estar en una) | Juliana evita «cerca de los novios» |

Una **solución** es darle una mesa a cada invitado de forma que se cumplan **todas** las reglas a la vez.

## ¿Por qué no se prueba todo?

Cada invitado puede ir a 8 mesas. Con 40 invitados hay 8⁴⁰ ≈ 1,33 · 10³⁶ formas de repartirlos. Aunque un computador
revisara mil millones por segundo, tardaría muchísimo más que la edad del universo. Por eso se usa **backtracking**:
construye la solución invitado por invitado y abandona un camino en cuanto viola una regla, sin probar todas las
combinaciones que empiezan por ese camino.

## Los objetivos del proyecto

1. **Distribución inicial.** Encontrar una distribución válida para los 40 invitados.
2. **Reorganización dinámica.** Cuando llega un invitado nuevo o cambian las reglas, encontrar una distribución válida
   que mueva al **menor número posible** de personas que ya estaban sentadas, y **demostrar** que no se puede con menos.
3. **Explicar.** Mostrar cada decisión real del algoritmo: qué mesa probó, por qué la rechazó (poda), cuándo deshizo
   una decisión (retroceso).
4. **Decir la verdad.** Si no existe solución, decirlo; si se acabó el tiempo, decir que **no** está demostrado que no
   exista. Nunca inventar un resultado.

## Cómo está construido (lo mínimo para explicarlo)

| Parte | Tecnología | Qué hace |
|---|---|---|
| Motor | Java puro (`backend/motor`) | El backtracking. Aquí está todo el algoritmo |
| API | Spring Boot (`backend/api`) | Recibe los datos por HTTP y llama al motor |
| Interfaz | Angular (`src/app`) | Edita invitados y reglas, muestra resultados, el salón y la traza |

**Importante:** la interfaz **no** calcula ninguna distribución. Si la API Java está apagada, muestra «Motor Java no
disponible» y no da ningún resultado sustituto.

## Resultados que hay que saberse

| Caso | Resultado real |
|---|---|
| Distribución inicial (motor definitivo) | Solución en 41 llamadas recursivas, 0 retrocesos |
| Distribución inicial (versión académica) | Solución en 19 885 llamadas, 19 844 retrocesos |
| Llega Cristina | 1 movimiento, **mínimo demostrado** (Viviana pasa de la mesa 6 a la 7) |
| 8 mesas de 4 puestos (32 puestos) | Sin solución, demostrado sin buscar: «Hay 40 invitados y solo 32 puestos» |

Las cifras se explican en los documentos 04, 07 y 08.
