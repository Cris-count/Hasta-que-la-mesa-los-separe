# Guía de sustentación

Cuatro integrantes. Cada uno lidera un bloque, pero **todos deben poder explicar el algoritmo completo**: repasen juntos
`PROFESSOR_QUESTIONS.md` y la prueba de escritorio 1 de `DESKTOP_TRACE.md`.

## Antes de empezar (10 minutos antes)

1. `powershell -ExecutionPolicy Bypass -File scripts\iniciar.ps1` (ver `RUNBOOK.md`).
2. Abrir **http://localhost:4200/simulador** y comprobar que diga «Conectado a la API Java».
3. Pulsar **«Volver al caso inicial»** (dos clics) para partir de los 40 invitados del enunciado.
4. Tener abiertas en pestañas:
   - `/`;
   - `/relaciones`;
   - `/aprende?nivel=4`;
   - `/detras-del-algoritmo`;
   - `/salon`.
5. En la configuración del sistema operativo, comprobar que «reducir movimiento» esté **desactivado**, para que se vea
   caminar a los personajes.

## Reparto

| Integrante | Bloque | Pantallas | Documentos de apoyo |
|---|---|---|---|
| 1 | Problema, historia, requisitos y restricciones | `/`, `/historia`, `/familia`, `/relaciones` | `PRODUCT_SPEC.md`, `WEDDING_RESTRICTIONS.md`, `CHARACTER_CATALOG.md` |
| 2 | Representación con arreglos, matrices y estructuras de datos | `/detras-del-algoritmo` (Representación, Estructuras, Cuatro preguntas) | `BACKTRACKING_ALGORITHM.md` §1–2 |
| 3 | Recursividad, validación, poda y retroceso | `/aprende` (niveles 1–4), `/detras-del-algoritmo` (Caso base a Árbol) | `DESKTOP_TRACE.md` (pruebas 1–3) |
| 4 | Reorganización dinámica, optimización y demostración del sistema | `/simulador`, `/visualizador`, `/resultados`, `/salon` | `DESKTOP_TRACE.md` (prueba 4), `BACKTRACKING_COMPLEXITY.md`, `TEST_REPORT.md` |

## Guion (unos 20 minutos)

| # | Paso | Quién | Dónde | Qué decir o mostrar |
|---|---|---|---|---|
| 1 | Portada | 1 | `/` | Título y la pareja; «Romance y caos» |
| 2 | Historia de la boda | 1 | `/historia` | El encargo: sentar a 40 invitados en 8 mesas de 6 |
| 3 | Conflictos familiares | 1 | `/familia`, `/relaciones` | Filtrar por conflictividad; en el mapa, activar la capa «Conflicto grave» |
| 4 | Restricciones | 1 | `/simulador` › Restricciones | Conflictos (normal y grave), uniones, zonas, mesas y vecindad |
| 5 | Qué es backtracking | 2 | `/detras-del-algoritmo` | Las cuatro preguntas y la representación con `sol[]` y matrices |
| 6 | Caso base | 3 | `/aprende?nivel=4` | Avanzar hasta que `pos == n`; código resaltado |
| 7 | Una poda | 3 | `/aprende?nivel=3` o nivel 4 | Mostrar la restricción que la causa |
| 8 | Un retroceso | 3 | `/aprende?nivel=4`, paso 17 | Tipo «Retroceso», pila `pos = 2` sobre 1 y 0, `sol = {0, 0, -1, …}` |
| 9 | Distribución inicial | 4 | `/simulador` | «Calcular distribución inicial»: estado, 41 llamadas, validación independiente |
| 10 | Invitado inesperado | 4 | `/simulador` | «Llega Cristina» → «Agregar a la boda» (o inventar una persona con «Agregar invitado») |
| 11 | No hay ubicación directa | 4 | Panel del motor tras reorganizar | «Primer intento: ubicar a los nuevos sin mover a nadie»: cada mesa con su motivo de rechazo |
| 12 | Ejecutar Java | 4 | `/simulador` | «Reorganizar con mínimos cambios» |
| 13 | Decisiones reales | 4 | Modo «Educativo» o `/visualizador` | Eventos reales: mesa evaluada, poda con restricción, deshacer |
| 14 | Nueva distribución | 4 | `/resultados` | Antes y después, invitado por invitado |
| 15 | Reubicados | 4 | `/salon` | «Sentar según el motor»: solo camina quien cambia de mesa |
| 16 | Optimización | 4 | `/detras-del-algoritmo#optimizacion` y `DESKTOP_TRACE.md` prueba 4 | Ramificación y poda; «óptimo demostrado» frente a «sin optimalidad» |
| 17 | Caso imposible | 4 | `/simulador` | Crear una unión entre dos personas en conflicto, o reducir mesas hasta que no quepan → «Demostrado sin buscar»; después, «Volver al caso inicial» |
| 18 | Conclusiones | Todos | `/detras-del-algoritmo#conclusiones` | Resultados reales y limitaciones |

### Para el paso 17

Dos opciones verificadas:
- **Unión contradictoria.** En Restricciones › Uniones, unir a dos personas que tengan un conflicto entre sí. La interfaz
  avisa al guardar, y el motor responde `UNION_CONTRADICTORIA`.
- **Capacidad insuficiente.** En Restricciones › Mesas, reducir capacidades hasta tener menos sillas que invitados. El
  aviso muestra el total, por ejemplo «32 sillas para 40 invitados», y el motor responde `SIN_SOLUCION` sin buscar.

## Demostración reducida (si algo falla o falta tiempo)

- **Si la API no arranca.**
  - `/aprende` funciona sin el motor. Los niveles 1–5 recorren recursividad, poda, retroceso y reorganización con un
    caso de 7 invitados; son guiones verificados y así se debe aclarar.
  - La prueba de escritorio 4 (`DESKTOP_TRACE.md`) se puede hacer **a mano en la pizarra**: 4 invitados, 2 mesas,
    14 pasos, 1 movimiento demostrado.
  - La interfaz mostrará «Motor Java no disponible»: **no** inventa resultados.
- **Si el universo completo tardara.** Con la boda real el motor responde en milisegundos (mediana de 15 ms por HTTP).
  Si un caso inventado alcanzara un límite, el estado sería «Se alcanzó el límite sin encontrar solución (no significa
  que no exista)». Es una buena oportunidad para explicar por qué no se confunde con «sin solución».

## Reto del profesor: «invente una persona»

1. `/simulador` › **Agregar invitado**.
2. El profesor dicta el nombre, la apariencia y con quién está en conflicto (normal o grave), con quién debe sentarse y
   qué zona debe evitar.
3. **Agregar a la boda** → **Reorganizar con mínimos cambios**.
4. Explicar el resultado:
   - ubicación directa (sí o no, y por qué);
   - número de movimientos;
   - si es «óptimo demostrado»;
   - qué podas ocurrieron (desglose por restricción).
5. Mostrar a la persona nueva en `/familia`, en `/relaciones` y sentada en `/salon`.

## Errores que no se deben cometer al explicar

- Decir que la solución es «la mejor» cuando el estado es «Primera solución válida encontrada». Solo es óptima si dice
  «Solución óptima demostrada».
- Decir «no hay solución» cuando el estado es «límite alcanzado».
- Presentar los niveles de `/aprende` o las demostraciones del salón como ejecuciones del motor: están rotulados como
  guiones o demostraciones.
