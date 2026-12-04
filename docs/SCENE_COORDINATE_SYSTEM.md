# Sistema de coordenadas del salón

Fuente: `src/app/features/salon/model/iso.ts` (proyección), `hall-layout.ts` (geometría) y `scene/scene-geometry.ts`
(lienzo).

## Tres espacios

| Espacio | Unidades | Quién lo usa |
|---|---|---|
| **Lógico del motor** | índices de mesa e ids de invitado | Java. Nunca ve coordenadas |
| **Plano del salón** (`WorldPoint`) | metros: `x`, `y` sobre el suelo y `z` hacia arriba | `hall-layout.ts`, `motion.ts` |
| **Pantalla** (`ScreenPoint`) | píxeles del lienzo | Componentes de la escena |

La única conversión del plano a la pantalla es `project()`:

```
pantallaX = (x − y) · TILE_W / 2          TILE_W = 80 px por metro
pantallaY = (x + y) · TILE_H / 2 − z · Z_SCALE    TILE_H = 40, Z_SCALE = 52
```

- Es una proyección **dimétrica 2:1**, la habitual en juegos «isométricos». Un metro en la diagonal horizontal ocupa
  80 px de ancho y 40 px de alto.
- `Z_SCALE` (52 px por metro de altura) es una decisión artística: algo menor que la diagonal, para que las figuras no
  parezcan estiradas.
- `unproject(s, z)` invierte la proyección sobre un plano de altura `z`.
- `circleRadii(r)` da los semiejes de la elipse en pantalla de un círculo de radio `r` sobre el suelo (tableros, huellas).

## Origen del lienzo

`sceneFrame(layout)` calcula dónde cae el punto lógico (0, 0):
- `ox = lado · TILE_W / 2 + 70`;
- `oy = WALL_H · Z_SCALE + 40`, con paredes del fondo de 3,2 m.

Así caben las paredes por arriba y queda un margen de 70 px abajo y a los lados.

## Profundidad (orden de dibujo)

```
profundidad = x + y               (mayor = más cerca de la cámara)
zIndex      = round(profundidad · 100) · 4 + sesgoDeCapa + 10
sesgo:  suelo 0 · mueble 1 · silla 2 · personaje 3
```

- La profundidad se mide **siempre en el punto de apoyo**: los pies de un personaje de pie, el asiento si está
  sentado, las patas o el centro de una mesa. Nunca en la parte superior del objeto.
- La resolución es de 1 cm.
- Con la misma profundidad, el sesgo de capa desempata de forma estable. Por ejemplo, un personaje sentado se dibuja
  delante de su silla.

## Geometría derivada del modelo

`buildHallLayout(mesas)` no tiene coordenadas escritas a mano. Lo calcula todo a partir de la capacidad, la zona y la
vecindad de cada mesa:

- **Radio del tablero:** `0,55 + 0,09 · capacidad` m. Ocupación de la mesa con sillas: radio + 0,62 + 0,32 m.
- **Anillo de mesas** alrededor de la pista de baile:
  - radio = `max(7,5, n · (2 · ocupaciónMáx + 1,6) / 2π)`;
  - las dos primeras mesas del anillo quedan simétricas respecto a la mesa de los novios (dirección 225°).
- **Orden del anillo:** `ringOrder()` sigue la **vecindad del modelo**.
  - Si las vecinas no forman un único anillo, usa el orden de índices.
  - `audit` informa de las diferencias en `drawnNotNeighbors` y `neighborsNotDrawn`, sin cambiar restricciones.
- **Sillas:** `generateChairs()` reparte `capacidad` sillas en círculo, simétricas respecto al eje de la cámara
  (diagonal x = y).
  - Id estable: `m{índiceMesa}-s{asiento}`.
  - Lado `frente` / `lado` / `fondo` según su orientación a la cámara.
- **Salón:**
  - cuadrado de lado `2 · (radioAnillo + ocupaciónMáx + 2,6)`;
  - pasillo interior (radio del anillo − ocupación − 0,75) y exterior (+ ocupación + 1,0);
  - pista de baile de semilado ≥ 2,2 m.
- **Puntos fijos:** arco floral (1,35; 1,35), mesa de los novios (2,9; 2,9), puerta en el borde x = 0, DJ, pastel,
  barra y cuatro jarrones.

## Mesas nuevas

Al agregar una mesa desde «Restricciones › Mesas», `WeddingDataService.addTable` le da el índice `máx + 1` y la
intercala en el anillo entre dos vecinas contiguas. Rompe ese enlace y las une a la nueva, de modo que la vecindad
sigue siendo un anillo y `buildHallLayout` la dibuja sin coordenadas nuevas.

La prueba `salon-model.spec.ts` (18 casos) comprueba:
- la fórmula y su inversa;
- la profundidad en el punto de apoyo;
- 8 mesas y 48 sillas con ids únicos;
- que nada se solapa y todo queda dentro;
- que el anillo sigue la vecindad, o lo informa si no puede;
- la configuración de prueba de 9 mesas y 56 sillas;
- rutas desde la entrada y entre mesas que no atraviesan mesas.

## Rutas de los personajes

`motion.ts` traza recorridos simples, **sin relación con el backtracking**:
1. por el pasillo interior;
2. por el hueco entre dos mesas;
3. hasta un punto 0,45 m detrás de la silla (`approachPoint`).

Los arcos se dividen en tramos de 15° como máximo.
