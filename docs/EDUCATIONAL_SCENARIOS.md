# Escenarios educativos

Datos: `src/app/features/lab/model/scenarios.data.ts`. Son casos **reducidos** del universo de 40 invitados; cada uno declara qué restricciones usa. Las mesas usan índices internos 0–2 (en pantalla, mesas 1–3).

## Personajes usados
| pos (niveles 4–5) | Invitado | id estable |
|---|---|---|
| 0 | Roberto | 0 |
| 1 | Marcela | 2 |
| 2 | Fernando | 3 |
| 3 | Patricia | 1 |
| 4 | Alejandra | 35 |
| 5 | Juliana | 30 |
| 6 | Cristina (sorpresa) | sin id |

## Nivel 2 — sin reglas
Roberto, Marcela y Fernando; 2 mesas de capacidad 3; ninguna regla. Plantilla `todas`: recorre el árbol completo (15 nodos) y encuentra las 2³ = 8 soluciones.

## Nivel 3 — poda
Roberto, Patricia, Marcela y Fernando; 2 mesas de capacidad 2; reglas de capacidad e incompatibilidad. Patricia: la mesa 1 se poda (incompatible con Roberto). Fernando: la mesa 1 se poda (llena). Solución `{0, 1, 0, 1}` sin retroceso.

## Nivel 4 — caso principal con retroceso
Mesas: capacidades 3, 2 y 2; vecindad 1–2 y 2–3. Restricciones declaradas:
- conflicto grave Roberto–Patricia (ni la misma mesa ni mesas vecinas);
- incompatibilidades Patricia–Marcela, Roberto–Fernando y Juliana–Alejandra;
- uniones Roberto–Marcela y Patricia–Fernando;
- no se usan zonas ni el resto de los invitados.

Resultado: `{0, 0, 2, 2, 0, 1}` tras 7 podas y 1 retroceso (41 pasos, 15 nodos explorados de los 1093 del árbol completo).

### Prueba de escritorio completa (extraída de la aplicación)
| Paso | pos | Invitado | Mesa | Validación | sol[] | Ocupación | Acción | Motivo |
|---|---|---|---|---|---|---|---|---|
| 1 | 0 | Roberto | — | — | {-1, -1, -1, -1, -1, -1} | {0, 0, 0} | Inicio | sol[] tiene 6 casillas en -1 y todas las mesas están vacías. |
| 2 | 0 | Roberto | — | — | {-1, -1, -1, -1, -1, -1} | {0, 0, 0} | Llamada | Entra backtracking(0): se busca mesa para Roberto. |
| 3 | 0 | Roberto | 0 (Mesa 1) | Cumple (unión pendiente) | {-1, -1, -1, -1, -1, -1} | {0, 0, 0} | Elección válida | esValida(0, 0) es verdadero. |
| 4 | 0 | Roberto | 0 (Mesa 1) | — | {0, -1, -1, -1, -1, -1} | {1, 0, 0} | Asignación | sol[0] = 0; ocupacion[0]++. |
| 5 | 1 | Marcela | — | — | {0, -1, -1, -1, -1, -1} | {1, 0, 0} | Llamada | Entra backtracking(1). |
| 6 | 1 | Marcela | 0 (Mesa 1) | Cumple | {0, -1, -1, -1, -1, -1} | {1, 0, 0} | Elección válida | esValida(1, 0) es verdadero. |
| 7 | 1 | Marcela | 0 (Mesa 1) | — | {0, 0, -1, -1, -1, -1} | {2, 0, 0} | Asignación | sol[1] = 0; ocupacion[0]++. |
| 8 | 2 | Fernando | — | — | {0, 0, -1, -1, -1, -1} | {2, 0, 0} | Llamada | Entra backtracking(2). |
| 9 | 2 | Fernando | 0 (Mesa 1) | No cumple: incompatibilidad | {0, 0, -1, -1, -1, -1} | {2, 0, 0} | Poda | Fernando no puede compartir mesa con Roberto. |
| 10 | 2 | Fernando | 1 (Mesa 2) | Cumple (unión pendiente) | {0, 0, -1, -1, -1, -1} | {2, 0, 0} | Elección válida | esValida(2, 1) es verdadero. |
| 11 | 2 | Fernando | 1 (Mesa 2) | — | {0, 0, 1, -1, -1, -1} | {2, 1, 0} | Asignación | sol[2] = 1; ocupacion[1]++. |
| 12 | 3 | Patricia | — | — | {0, 0, 1, -1, -1, -1} | {2, 1, 0} | Llamada | Entra backtracking(3). |
| 13 | 3 | Patricia | 0 (Mesa 1) | No cumple: incompatibilidad | {0, 0, 1, -1, -1, -1} | {2, 1, 0} | Poda | Patricia no puede compartir mesa con Roberto. |
| 14 | 3 | Patricia | 1 (Mesa 2) | No cumple: distancia por conflicto grave | {0, 0, 1, -1, -1, -1} | {2, 1, 0} | Poda | La mesa 2 es vecina de la mesa 1, donde está Roberto. |
| 15 | 3 | Patricia | 2 (Mesa 3) | No cumple: unión obligatoria | {0, 0, 1, -1, -1, -1} | {2, 1, 0} | Poda | Patricia debe sentarse con Fernando, que está en la mesa 2. |
| 16 | 3 | Patricia | — | — | {0, 0, 1, -1, -1, -1} | {2, 1, 0} | Sin opciones | Ninguna mesa sirve: backtracking(3) devuelve false. |
| 17 | 2 | Fernando | 1 (Mesa 2) | — | {0, 0, -1, -1, -1, -1} | {2, 0, 0} | Retroceso | ocupacion[1]--; sol[2] = -1: Fernando deja libre la mesa 2. |
| 18 | 2 | Fernando | 2 (Mesa 3) | Cumple (unión pendiente) | {0, 0, -1, -1, -1, -1} | {2, 0, 0} | Elección válida | esValida(2, 2) es verdadero. |
| 19 | 2 | Fernando | 2 (Mesa 3) | — | {0, 0, 2, -1, -1, -1} | {2, 0, 1} | Asignación | sol[2] = 2; ocupacion[2]++. |
| 20 | 3 | Patricia | — | — | {0, 0, 2, -1, -1, -1} | {2, 0, 1} | Llamada | Entra backtracking(3). |
| 21 | 3 | Patricia | 0 (Mesa 1) | No cumple: incompatibilidad | {0, 0, 2, -1, -1, -1} | {2, 0, 1} | Poda | Patricia no puede compartir mesa con Roberto. |
| 22 | 3 | Patricia | 1 (Mesa 2) | No cumple: distancia por conflicto grave | {0, 0, 2, -1, -1, -1} | {2, 0, 1} | Poda | La mesa 2 es vecina de la mesa 1, donde está Roberto. |
| 23 | 3 | Patricia | 2 (Mesa 3) | Cumple | {0, 0, 2, -1, -1, -1} | {2, 0, 1} | Elección válida | esValida(3, 2) es verdadero. |
| 24 | 3 | Patricia | 2 (Mesa 3) | — | {0, 0, 2, 2, -1, -1} | {2, 0, 2} | Asignación | sol[3] = 2; ocupacion[2]++. |
| 25 | 4 | Alejandra | — | — | {0, 0, 2, 2, -1, -1} | {2, 0, 2} | Llamada | Entra backtracking(4). |
| 26 | 4 | Alejandra | 0 (Mesa 1) | Cumple | {0, 0, 2, 2, -1, -1} | {2, 0, 2} | Elección válida | esValida(4, 0) es verdadero. |
| 27 | 4 | Alejandra | 0 (Mesa 1) | — | {0, 0, 2, 2, 0, -1} | {3, 0, 2} | Asignación | sol[4] = 0; ocupacion[0]++. |
| 28 | 5 | Juliana | — | — | {0, 0, 2, 2, 0, -1} | {3, 0, 2} | Llamada | Entra backtracking(5). |
| 29 | 5 | Juliana | 0 (Mesa 1) | No cumple: capacidad de la mesa | {0, 0, 2, 2, 0, -1} | {3, 0, 2} | Poda | La mesa 1 ya está llena (3 de 3). |
| 30 | 5 | Juliana | 1 (Mesa 2) | Cumple | {0, 0, 2, 2, 0, -1} | {3, 0, 2} | Elección válida | esValida(5, 1) es verdadero. |
| 31 | 5 | Juliana | 1 (Mesa 2) | — | {0, 0, 2, 2, 0, 1} | {3, 1, 2} | Asignación | sol[5] = 1; ocupacion[1]++. |
| 32 | 6 | — (caso base) | — | — | {0, 0, 2, 2, 0, 1} | {3, 1, 2} | Llamada | Entra backtracking(6). |
| 33 | 6 | — (caso base) | — | — | {0, 0, 2, 2, 0, 1} | {3, 1, 2} | Solución | pos == sol.length (6): todos tienen mesa. |
| 34–40 | 6 → 0 | — | — | — | {0, 0, 2, 2, 0, 1} | {3, 1, 2} | Retorno con éxito | backtracking(6), (5), … (0) devuelven true; la solución se conserva. |
| 41 | 6 | — | — | — | {0, 0, 2, 2, 0, 1} | {3, 1, 2} | Fin | La búsqueda termina con una distribución válida. |

Los pasos 34 a 40 son siete retornos idénticos, uno por marco; en la aplicación aparecen por separado.

## Nivel 5 — el invitado inesperado
Mismo caso más Cristina (pos 6): incompatible con Roberto, Patricia y Marcela; debe sentarse con Alejandra. Su restricción de zona del caso completo no se usa aquí.

- **Distribución inicial:** `{0, 0, 2, 2, 0, 1}`, válida, con 7 puestos para 6 personas (1 libre, en la mesa 2).
- **No cabe sin mover a nadie:** mesa 1 llena; mesa 2 rompe la unión con Alejandra (está en la mesa 1); mesa 3 llena.
- **Búsqueda:** retrocede sobre Juliana y Alejandra (3 retrocesos en total, 12 podas, 60 pasos; la demostración empieza en el paso 32) y encuentra `{0, 0, 2, 2, 1, 0, 1}`.
- **Movimientos:** Alejandra pasa de la mesa 1 a la 2 y Juliana de la mesa 2 a la 1. Cristina no cuenta. Total: 2.
- **Mínimo comprobado:** de las 3⁷ = 2187 asignaciones solo 2 son válidas: `{0, 0, 2, 2, 1, 0, 1}` (2 movimientos) y `{2, 2, 0, 0, 1, 0, 1}` (6 movimientos). Lo verifica `scenarios.spec.ts`.

## Datos de las trazas
| Nivel | n | m | m^n | Nodos del árbol completo | Nodos explorados | Podas | Retrocesos |
|---|---|---|---|---|---|---|---|
| 2 | 3 | 2 | 8 | 15 | 15 | 0 | 0 |
| 3 | 4 | 2 | 16 | 31 | 7 | 2 | 0 |
| 4 | 6 | 3 | 729 | 1093 | 15 | 7 | 1 |
| 5 | 7 | 3 | 2187 | 3280 | 23 | 12 | 3 |
