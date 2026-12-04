# Especificación de producto — Hasta que la mesa los separe

**Subtítulo:** Una boda, demasiados conflictos y un algoritmo dispuesto a resolverlos.
**Eslogan:** El amor es infinito. Los puestos disponibles, no.

## Objetivo académico
Demostrar backtracking (decisiones, recursividad, validación, poda y retroceso) en la asignación de 40 invitados a 8 mesas de 6 puestos, y la reorganización mínima cuando llegan invitados inesperados. El motor está implementado en **Java puro** (`backend/motor`) detrás de una API REST con Spring Boot (`backend/api`). El frontend nunca calcula resultados del algoritmo: si la API no responde, lo dice.

## Estructura narrativa
| Acto | Pantallas | Ruta | Fase |
|---|---|---|---|
| — | Portada | `/` | 2 ✅ |
| I. La boda perfecta | Historia del problema · La familia imposible (galería) · Mapa de relaciones | `/historia`, `/familia`, `/relaciones` | 3 ✅ |
| II. La familia imposible | Las reglas de la boda · El algoritmo al rescate | `/reglas`, `/aprende` | 4 |
| III. Que comience el caos | Salón isométrico · Simulador · Visualizador · Resultados · Detrás del algoritmo | `/salon`, `/simulador`, `/visualizador`, `/resultados`, `/detras-del-algoritmo` | 5–7, 12 ✅ |
| — | Sistema de diseño | `/sistema-de-diseno` | 1 ✅ |

Nota: el enunciado usa «La familia imposible» como título del Acto II y como nombre de la galería (Acto I). Se respetaron ambos nombres; puede reconsiderarse en la revisión.

## Reglas de honestidad
- Toda simulación o resultado provisional se etiqueta «Demostración».
- Todas las pantallas del programa están implementadas (la última fue `/reglas`, en la auditoría de cierre). El
  componente honesto «Reservado · Fase N» sigue en el código para pantallas futuras; no hay contenido simulado.
- Las cifras de la portada (40, 8, 48, conflictos) se derivan de los datos centralizados.

## Portada (implementada)
Invitación enmarcada con sello V & S, fórmula humorística, título, subtítulo, dos botones, tarjetas de mesa con las cifras del caso y una escena por capas: los novios bajo el arco floral y cuatro mesas donde ya se sentaron parejas incompatibles (Roberto–Patricia, Juliana–Catalina, Eduardo–Ricardo, Nicolás–Mauricio). Cada destello abre el motivo del conflicto leído de los datos. Siguen: las dos familias con su «marcador de rencores», el programa en tres actos y un adelanto conceptual de los cinco eventos del algoritmo.


## El algoritmo al rescate (Fase 04)
Subtítulo: «Cuando una mala decisión obliga a reconsiderar las anteriores». Experiencia en cinco niveles, etiquetada como demostración educativa. Detalle en `BACKTRACKING_EDUCATIONAL_SPEC.md`; escenarios en `EDUCATIONAL_SCENARIOS.md`; contrato de pasos en `TRACE_EVENT_CONTRACT.md`. El frontend sigue sin calcular resultados del caso real de 40 invitados.

## Acto III (fases 05–12)
- **El salón (`/salon`).** Escena isométrica que muestra la distribución confirmada por Java; solo caminan los
  reubicados. Ver `ISOMETRIC_SCENE_SPEC.md`.
- **Panel del simulador (`/simulador`).**
  - Invitados: crear, editar y retirar, con ids estables.
  - Formulario «Tenemos un pequeño problema...» y las sorpresas Cristina, Estefanía y Vanessa.
  - Restricciones: conflictos, uniones, zonas, capacidades, vecindad y mesas.
  - Motor: estrategia, límites y cancelación.
  - Modos *Simulación* y *Educativo*.
- **Visualizador (`/visualizador`).** La traza real de la última búsqueda.
- **¡Que vivan los novios! (`/resultados`).** Comparación antes/después invitado por invitado.
- **Detrás del algoritmo (`/detras-del-algoritmo`).** 23 secciones académicas, del enunciado a las conclusiones.

**Requisito central.** El profesor puede inventar una persona, asignarle conflictos en tiempo real y ver cómo el motor
intenta reorganizar la boda. Flujo en `USER_MANUAL.md`; guion en `PRESENTATION_GUIDE.md`.

**Estados del sistema** (`SeatingSessionService.SystemState`). Son nueve, cada uno con su propio texto:

| Estado | Texto |
|---|---|
| `sin-calcular` | Sin distribución calculada |
| `calculando` | El motor Java está buscando… |
| `resuelto` | Distribución vigente |
| `desactualizado` | Los datos cambiaron: la distribución está desactualizada |
| `sin-solucion` | No existe distribución válida |
| `limite` | Límite alcanzado sin solución |
| `cancelado` | Búsqueda cancelada |
| `invalido` | Datos rechazados por el motor |
| `error` | Error de comunicación con el motor |

El resultado de cada búsqueda se muestra además con su `EstadoResultado`. Por ejemplo, «Solución óptima demostrada»
frente a «Mejor solución hasta el límite (optimalidad no demostrada)». Ver `API_CONTRACT.md`.
