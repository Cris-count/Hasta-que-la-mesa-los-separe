# Especificación de la escena isométrica (`/salon`)

## Propósito

Mostrar en un salón de bodas dibujado **lo que el motor Java decidió**. La escena no decide nada: no evalúa restricciones
ni elige mesas. Traduce respuestas del motor, o una demostración rotulada como tal, en estados visuales.

## Contenido

- **Salón:**
  - suelo de mármol marfil con filete dorado;
  - pista de parqué;
  - alfombra de entrada;
  - paredes parciales solo al fondo, de modo que nunca tapan a nadie;
  - cortinas, apliques, columnas y la puerta principal.
- **Zona de los novios:**
  - tarima;
  - arco floral con el monograma V & S;
  - mesa principal con Valentina y Sebastián, que son fijos y no forman parte de los 40 invitados.
- **Mesas de invitados:** una por cada mesa del modelo, con la capacidad, la zona y la vecindad de los datos reales.
  Si cambia el número de mesas o su capacidad, la escena se recalcula sin coordenadas escritas a mano.
- **Sillas:** tantas como la capacidad de cada mesa.
- **Personajes:** los mismos SVG de la galería, de cuerpo entero, con la misma apariencia, incluidos los personalizados
  y las sorpresas.
- **Decoración:** pastel, cabina de DJ, barra de servicio, jarrones de rosas y candelabros.

## Estados de una mesa

Cada estado lleva un icono, además de color y texto: nunca se distingue solo por el color.

| Estado | Origen | Icono |
|---|---|---|
| Normal | — | — |
| Seleccionada | Usuario | `mesa` |
| En evaluación | Traza del motor (capa A) | `eleccion` |
| Conflicto (poda) | Traza del motor | `poda` |
| Válida | Traza del motor | `valido` |
| Reorganizada | Distribución nueva confirmada | `reubicacion` |

La ocupación (por ejemplo «5/6») se muestra siempre en la etiqueta de la mesa.

## Tres capas de estado que no se mezclan (`scene-state.ts`)

| Capa | Contenido | ¿Mueve personajes? |
|---|---|---|
| A. Búsqueda | Mesa evaluada, restricción, asignación provisional, poda, retroceso | **No** |
| B. Reproducción | Índice dentro de la lista de eventos | No |
| C. Confirmada | Distribución aceptada por el validador independiente | **Sí** |

Regla: **solo se animan movimientos confirmados.** Una asignación provisional de la traza ilumina la mesa, pero el
invitado no camina hacia ella. Si el motor no encuentra solución, o el validador la rechaza, la escena recibe
`restaurar` y nadie se mueve.

## Origen de los datos (`DataProvenance`)

La escena indica siempre de dónde viene lo que muestra:
- **«Motor Java»:** una respuesta real de la API.
- **«Demostración»:** la secuencia ilustrativa del prototipo, rotulada en pantalla. Sus asignaciones **no** son una
  solución del motor.

## Configuraciones

| Id | Descripción | ¿Real? |
|---|---|---|
| `boda` | 8 mesas de 6 y 40 invitados, de `data/tables` y `data/guests` | Sí |
| `prueba-9-mesas` | 9 mesas (la 9 con 8 puestos) y 41 invitados (Inés, de prueba) | No: rotulada «Configuración de prueba» y sin efecto sobre las restricciones reales |

Además, el salón usa la configuración **viva** de `WeddingDataService`: invitados agregados, sorpresas y mesas nuevas
desde «Restricciones».

## Cámara e interacción

- **Zoom y desplazamiento:**
  - zoom del 20 % al 300 %;
  - la rueda sin Ctrl no hace zoom: muestra un aviso y deja desplazar la página;
  - Ctrl + rueda, botones +/−, «Ajustar» y arrastre.
- **Selección:** clic en una mesa o en un personaje para seleccionarlo. Hay una lista accesible de mesas por zona como
  alternativa al lienzo.
- **Etiquetas:** no bajan de un tamaño legible al alejar la cámara (`labelScale`).

## Movimiento

- Los personajes caminan por pasillos circulares y entran por los huecos entre mesas (`motion.ts`).
- Con `prefers-reduced-motion`, se colocan directamente en su destino, sin caminar.

## Accesibilidad

- Cada estado de mesa tiene texto e icono.
- La lista de mesas y la de invitados son alternativas navegables con teclado.
- Las demostraciones se rotulan.
- No hay fotografías, solo SVG propios.
