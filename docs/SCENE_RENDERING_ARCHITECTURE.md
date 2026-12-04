# Arquitectura de renderizado del salón

## Decisión: SVG + DOM con Angular (sin motor de juego)

El prototipo de la fase 05 (`/salon/prototipo`, `render-prototype.ts`) comparó dos modos con 42 personajes caminando:
- **SVG puro**;
- **híbrido:** SVG para el suelo y elementos DOM con `z-index` para los objetos.

En la ronda válida, ambos estuvieron entre 55 y 58 FPS, salvo una primera corrida híbrida a 45,5. Cifras en
`PERFORMANCE_REPORT.md`.

Se eligió el **híbrido** porque:
- cada mesa, silla y personaje es un componente Angular con su propio estado accesible (botón, etiqueta, `aria`);
- el orden de profundidad se resuelve con `z-index` calculado del punto de apoyo, sin reordenar nodos SVG;
- reutiliza el mismo componente `Character` de la galería;
- no añade dependencias.

No se probó ningún motor de juego (Phaser u otro), así que no se compara con ellos.

## Capas visuales (de atrás hacia delante)

| # | Componente | Técnica | Contenido |
|---|---|---|---|
| 1–2 | `HallFloor` | Un SVG | Suelo, pista, alfombra, tarima, paredes del fondo, cortinas, apliques, columnas, puerta. Encima del suelo: anillos de estado de mesa y enlaces de vecindad |
| 3–4 | `HallDecor` | Elementos con `z-index` | Zona de los novios, pastel, DJ, barra, flores, candelabros |
| 3 | `SceneTable` | Elemento con `z-index` | Tablero (elipse según la capacidad), mantel y etiqueta con número, zona y ocupación |
| 3 | `SceneChair` | Elemento con `z-index` | Silla con orientación `frente` / `lado` / `fondo` |
| 5 | `SceneFigure` | Elemento con `z-index` | `hq-character` de cuerpo entero; huella en el suelo; estados seleccionada y atenuada |
| 6 | Etiquetas e iconos de estado | Sobre todo lo anterior | Escaladas con `labelScale` para seguir legibles |

Todo vive dentro de un contenedor con `transform: translate(tx, ty) scale(s)`: la cámara (`camera.ts`), con funciones
puras `fitCamera`, `zoomAt` y `centerOn`.

## Flujo de datos

```
WeddingDataService (invitados, mesas, restricciones)
        │
        ▼
SalonStore ── config ──► buildHallLayout() ──► layout (mesas, sillas, puntos fijos)
   │  base (capa C: confirmados)     playback (capa B)     overrides (solo animación)
   │          └──────── view = base + eventos[0..índice] ────────┘
   ▼
HallScene (computed: tables, figures, rings, links) ──► componentes de la escena
```

- **`engine-events.ts`.** Traduce la respuesta de Java a `SceneEvent`.
  - Primero va la traza: `mesa-evaluada`, `asignacion-provisional`, `poda`, `retroceso`.
  - Al final, `distribucion-inicial` o `nueva-distribucion` más `reubicados`, **solo** si hay solución **y** el
    validador independiente la aceptó. Si no, emite `restaurar`.
- **`applySceneEvent`.** Es una función pura. Las pruebas comprueban que una asignación provisional no mueve a nadie y
  que la demostración termina restaurada.
- **`overrides`.** Son posiciones temporales durante una caminata. Nunca alteran las capas A, B ni C. Al terminar la
  animación, la posición final sale de la capa C.

## Animación

- Bucle con `requestAnimationFrame`: cada personaje recorre su ruta (`motion.ts`) a velocidad constante (`WALK_SPEED`).
- Cada orden lleva un **token**. Si llega otra orden, como «Vaciar el salón» o un nuevo resultado, el token cambia y la
  animación anterior se abandona.
- Con `prefers-reduced-motion` no se camina: los personajes se colocan directamente y las pausas son de 0 ms.

## Rendimiento

- **Cálculo.** Todo lo derivado son `computed` de señales con `OnPush`: mover la cámara no recalcula la geometría.
- **Decoración.** Las vetas del mármol y los pliegues usan un generador pseudoaleatorio **determinista con semilla
  fija** (`seeded()`, xorshift): el salón se ve siempre igual y nada de esto afecta al motor.
- **Rendimiento con personajes caminando.** 59,2 fps con los 40 invitados yendo a su silla, en Chrome visible y con la
  compilación de producción (una corrida de la auditoría de cierre). Ver `PERFORMANCE_REPORT.md` §3.
