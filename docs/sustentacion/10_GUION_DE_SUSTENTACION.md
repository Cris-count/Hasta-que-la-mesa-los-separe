# 10 · Guion de sustentación (unos 20 minutos)

Cada integrante lidera un bloque, pero **los cuatro deben poder explicar el algoritmo completo** sin computador: repasen
juntos los documentos 03, 04 (secciones 2 y 3), 05 (prueba 0) y 07.

## Reparto

| Integrante | Bloque | Minutos | Documentos para estudiar |
|---|---|---|---|
| 1 | El problema, las reglas y los datos | 4 | 01, 02 (secciones 1–2) |
| 2 | Backtracking y estructuras de datos | 5 | 02, 03, 04 (sección 2) |
| 3 | Poda, retroceso y prueba de escritorio | 5 | 05, 06, 04 (secciones 3–4) |
| 4 | Cristina, optimización y demostración en vivo | 6 | 07, 08, 11, 12 |

## Antes de empezar (10 minutos antes)

1. Arrancar todo (documento 11, paso 1) y abrir **http://127.0.0.1:4200/simulador**.
2. Comprobar «Conectado a la API Java».
3. Pulsar «Volver al caso inicial» **dos veces** (el segundo clic confirma).
4. Tener abiertas en pestañas: `/`, `/relaciones`, `/aprende?nivel=4`, `/detras-del-algoritmo`, `/salon`.
5. Tener a mano una terminal en la carpeta del proyecto por si hay que pasar al documento 12.
6. Pizarra: dejar escrito el método `backtracking` de la versión académica (documento 03).

## El guion

| # | Quién | Pantalla | Qué hacer | Qué decir (idea principal) |
|---|---|---|---|---|
| 1 | 1 | `/` | Portada | «Hay que sentar a 40 invitados en 8 mesas de 6 sin peleas, sin separar parejas y respetando zonas.» |
| 2 | 1 | `/historia`, `/familia` | Mostrar la familia y filtrar por conflictividad | «26 conflictos, 4 graves, 10 uniones, 2 reglas de zona.» |
| 3 | 1 | `/relaciones` | Activar la capa «Conflicto grave» | «Un conflicto grave también prohíbe las mesas vecinas.» |
| 4 | 1 | `/simulador` › Restricciones › Mesas | Mostrar capacidad y vecindad | «Las 8 mesas forman un anillo.» |
| 5 | 2 | Pizarra | Las cuatro preguntas | «`sol[pos]` es la mesa del invitado `pos`; caso base `pos == n`; opciones: las mesas; restricciones antes de llamar.» |
| 6 | 2 | `/detras-del-algoritmo` | Representación | «Matrices de conflictos y uniones: cada consulta cuesta O(1).» |
| 7 | 2 | Pizarra | Recorrer el código académico | Elegir → llamada recursiva → deshacer |
| 8 | 3 | Pizarra | **Prueba de escritorio 0** (3 invitados) | «Aquí está la poda (pasos 5 y 6), el retroceso (paso 8) y la restauración.» |
| 9 | 3 | `/aprende?nivel=4` | Avanzar al paso 17 | «Un retroceso real: la pila tiene `pos = 2` sobre 1 y 0.» Aclarar que `/aprende` es un guion didáctico |
| 10 | 3 | `/detras-del-algoritmo` | Caso base y árbol | «Podar es no entrar; retroceder es salir.» |
| 11 | 4 | `/simulador` | «Calcular distribución inicial» | «41 llamadas, 0 retrocesos, validación independiente correcta.» |
| 12 | 4 | `/simulador` | Estrategia «Básica» y calcular | «La versión de pizarra necesita 19 885 llamadas y 19 844 retrocesos para lo mismo.» **Después**, volver a «Optimizada» y pulsar otra vez «Calcular distribución inicial»: la básica sienta a la gente en otras mesas, y si se reorganiza sobre esa distribución las cifras de Cristina no serán las del documento 07 |
| 13 | 4 | `/simulador` | «Llega Cristina» → «Agregar a la boda» → «Reorganizar con mínimos cambios» | Leer el «Primer intento»: ninguna mesa sirve, cada una con su motivo |
| 14 | 4 | Pizarra o pantalla | Demostración de Cristina | «Alejandra sigue en la 6, que está llena, y Cristina debe ir con ella: 0 es imposible. Con 1 sí: Viviana pasa a la 7. Mínimo demostrado: 1.» |
| 15 | 4 | Panel del motor | Métricas | «Los 41 retrocesos ocurrieron **después** de encontrar la solución: son la demostración de que no hay algo mejor.» |
| 16 | 4 | `/resultados` y `/salon` | «Sentar según el motor» | «Solo camina quien cambia de mesa: Viviana; Cristina es nueva.» |
| 17 | 4 | `/simulador` | Caso imposible: Mesas a 4 puestos → calcular | «Hay 40 invitados y solo 32 puestos: demostrado sin buscar.» Luego «Volver al caso inicial» |
| 18 | Todos | `/detras-del-algoritmo#conclusiones` | Cierre | Ver abajo |

### Conclusiones (las dice cualquiera)

- El backtracking resuelve la boda porque **poda**: recorre 41 nodos de un árbol de más de 10³⁶ hojas.
- La reorganización mueve al **mínimo** de personas y lo **demuestra** con ramificación y poda.
- El sistema dice la verdad: «sin solución» solo cuando está demostrado; «límite» no es «sin solución»; si el motor no
  está, no inventa resultados.
- Limitación honesta: el peor caso sigue siendo exponencial; los tiempos medidos son de esta boda.

## Reto del profesor: «invente una persona»

1. `/simulador` › «Agregar invitado».
2. El profesor dicta el nombre y las reglas: conflictos (normal o grave), con quién debe sentarse, qué zona evitar.
3. «Agregar a la boda» → «Reorganizar con mínimos cambios».
4. Explicar, en este orden:
   1. el primer intento (¿cabe sin mover a nadie? ¿por qué no en cada mesa?);
   2. cuántos movimientos y si dice «Solución óptima demostrada»;
   3. qué podas hubo (desglose por restricción);
   4. quién se movió, en `/resultados` y en `/salon`.

Si el profesor crea algo imposible (por ejemplo, unión y conflicto con la misma persona), el motor responde
«Demostrado sin buscar» con el motivo. Es una buena oportunidad para explicar el análisis previo (documento 08,
sección 6).

## Frases que no se deben decir

| No digan | Digan |
|---|---|
| «Es la mejor distribución» (cuando dice «Primera solución válida encontrada») | «Es una distribución válida; la inicial no optimiza nada» |
| «No hay solución» (cuando dice «límite alcanzado») | «Se acabó el tiempo; no está demostrado que no exista» |
| «Con Cristina el algoritmo se equivocó 41 veces» | «Retrocedió 41 veces después de encontrar la solución, para demostrar el mínimo» |
| «Los niveles de `/aprende` son el motor» | «Son guiones didácticos verificados; el motor real es Java» |
| «Es rápido, así que es polinomial» | «Es exponencial en el peor caso; en esta boda las podas lo hacen instantáneo» |

## Si algo falla

Ir directamente al documento 12. Orden de rescate: guion `demo-motor.ps1` (API sin interfaz) → pruebas de Maven
(motor sin API) → pizarra (prueba de escritorio 0 y demostración de Cristina).
