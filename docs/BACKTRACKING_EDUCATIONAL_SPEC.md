# Especificación educativa — «El algoritmo al rescate»

Ruta: `/aprende` (enlazable por nivel: `/aprende?nivel=1` … `?nivel=5`). Subtítulo: «Cuando una mala decisión obliga a reconsiderar las anteriores». Toda la pantalla está marcada como **demostración educativa**: secuencias predefinidas y verificadas por pruebas, no el motor definitivo.

## Las cuatro preguntas (por escenario)
1. **¿Qué va en `sol[]`?** `sol[pos]` guarda el índice (desde 0) de la mesa del invitado que ocupa la posición `pos` en el orden de búsqueda; -1 significa «sin mesa».
2. **¿Cuándo está completa?** Cuando `pos == sol.length`.
3. **¿Qué opciones se prueban?** Las mesas 0 … m-1, en orden (en pantalla, mesas 1 … m).
4. **¿Qué restricciones?** Las reglas del escenario, revisadas **antes** de la llamada recursiva.

El panel de invitados distingue `pos` (lugar en el orden de búsqueda) del **id estable** (0–39 en el universo de 40; Cristina no tiene id porque es invitada sorpresa).

## Niveles
| Nivel | Contenido | Escenario |
|---|---|---|
| 1 | Recursividad con `cuenta(n)` (n elegible de 1 a 5): llamada, caso base, pila que crece y se vacía, salida en consola | `buildRecursionTrace` |
| 2 | Tres invitados, dos mesas, sin reglas: árbol completo, las 2³ = 8 soluciones | `NIVEL_2` (plantilla `todas`) |
| 3 | Poda por capacidad e incompatibilidad, sin retroceso | `NIVEL_3` |
| 4 | Retroceso real: una asignación válida (Fernando en la mesa 2) deja a Patricia sin opciones y se deshace | `NIVEL_4` (caso principal: 6 invitados, 3 mesas) |
| 5 | Llega Cristina con la distribución del nivel 4 hecha y un puesto libre; no cabe sin mover a nadie; nueva distribución válida y comparación | `NIVEL_5` |

## Disposición del laboratorio (niveles 2–5)
- **Superior:** tipo de paso (icono + texto + color), explicación (región `aria-live`), contadores reales etiquetados «de este ejemplo» y controles.
- **Izquierda:** invitados en orden de `pos`, id estable, mesa actual, conflictos y uniones, y una vista de consulta de lo que respondería `esValida` para cada mesa.
- **Centro:** mesas con ocupantes, puestos libres, vecindad y la mesa evaluada señalada (poda en rojo con icono de tijera y texto «Poda»; retroceso en ámbar).
- **Derecha:** código Java educativo con las líneas del paso resaltadas, nota de la línea y explicación línea por línea.
- **Inferior (pestañas, flechas izquierda/derecha):** `sol[]` y `ocupacion[]` (índice, valor base 0, «Mesa n» base 1, marcador de `pos`, literal Java), pila de llamadas (activa / en espera, `pos` y `mesa` locales, entrada y retorno, nota sobre arreglos compartidos), árbol de decisiones (nodos seleccionables con teclado; botón para saltar al paso en que aparece cada nodo), prueba de escritorio e historial.

## Controles
Inicio, Paso anterior, Reproducir/Pausar/Repetir, Paso siguiente, Final, Reiniciar, velocidad (0,5×, 1×, 2× y 4×) y selector de nivel. «Paso anterior» lleva un título que aclara que **no** es un retroceso del algoritmo: el retroceso del algoritmo es un tipo de paso (`retroceso`) en ámbar.

## Código
Dos moldes Java: `TEMPLATE_PRIMERA` (devuelve `boolean` y se detiene en la primera solución; niveles 3–5) y `TEMPLATE_TODAS` (enumera todas; nivel 2). Se aclara que el motor de producción se detendrá en la primera solución o buscará la de menor costo.

## `esValida`
Sección con un ejemplo separado por regla: capacidad, incompatibilidad, distancia por conflicto grave, unión incumplida, **unión pendiente** y restricción especial de zona (ilustrativa: ningún nivel la usa). Los resultados se calculan con el validador educativo, no se escriben a mano. Se aclara qué se evalúa de inmediato y qué queda pendiente: una pareja sin ubicar **no** descarta la opción.

## Reorganización (nivel 5)
Tabla antes/después. Cristina no cuenta como movimiento. La búsqueda encuentra `{0, 0, 2, 2, 1, 0, 1}`, que mueve a 2 personas (Alejandra y Juliana). El mínimo está **comprobado**: se revisan las 3⁷ = 2187 asignaciones y solo hay 2 distribuciones válidas (2 y 6 movimientos). Se explica la poda por costo como idea para el motor Java, y que la coincidencia entre la primera solución y la de menor costo es propia de este ejemplo.

## Práctica manual
Marcada «Práctica educativa». La persona decide la mesa de cada invitado del nivel 4; cada intento se valida con `esValida`. Hay deshacer (cuenta como retroceso), aviso de callejón sin salida, reinicio y comprobación final con todas las reglas. No hay búsqueda automática.

## Complejidad
m^n asignaciones completas; 8^40 = 2^120 ≈ 1,329 × 10^36. Aclaraciones: son asignaciones posibles, no válidas; es el peor caso sin poda; el árbol tiene más nodos que hojas; nada garantiza que la búsqueda sea siempre rápida. Tabla con datos reales de las trazas (nodos explorados, podas y retrocesos) frente a m^n.

## Accesibilidad
Estados con icono + texto + color; regiones `aria-live` para la explicación; pestañas con `role="tab"` y flechas; nodos del árbol con `role="button"`, `tabindex`, Intro y Espacio; filas de la prueba de escritorio con botón de salto; textos de botones conservados para lectores de pantalla en móvil; `prefers-reduced-motion` respetado por los tokens globales.
