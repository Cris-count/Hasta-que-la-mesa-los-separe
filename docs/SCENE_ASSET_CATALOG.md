# Catálogo de recursos de la escena

La escena no usa imágenes externas, fotografías ni sprites descargados.

- Todo se dibuja con **SVG generado en código** a partir de la paleta del proyecto: borgoña #722F37, marfil #F8F3EA,
  dorado #C5A46D, chocolate #302627, rosa #C97878, blanco #FFFCF5.
- También se usan los colores funcionales de estado y los 4 tonos de piel documentados en `DESIGN_SYSTEM.md`.

| Recurso | Archivo | Cómo se genera | Parámetros |
|---|---|---|---|
| Suelo de mármol con vetas | `hall-floor` | Polígonos proyectados; vetas con `seeded()` | Tamaño del salón |
| Pista de baile (parqué) | `hall-floor` | Rombo con listones | `danceHalf` |
| Paredes del fondo, cortinas, apliques, columnas | `hall-floor` | Caras de caja proyectadas (`iso-shapes.ts`) | `WALL_H = 3,2 m` |
| Puerta principal | `hall-floor` | Caja proyectada; se ilumina cuando entra alguien | `doorLit` |
| Anillos de estado y enlaces de vecindad | `hall-floor` | Elipses (`circleRadii`) y líneas | Estado de la mesa |
| Tarima y arco floral con monograma V & S | `hall-decor` | Caja y arco SVG | Puntos fijos del salón |
| Mesa de los novios con Valentina y Sebastián | `hall-decor` | Caja en diagonal + `hq-character` | Fijos; no se distribuyen |
| Pastel, DJ, barra, jarrones, candelabros | `hall-decor` | Cajas y elipses | Posiciones calculadas |
| Mesa redonda | `scene-table` | Elipse de tablero + mantel + etiqueta | Capacidad (radio), zona, estado |
| Silla | `scene-chair` | Tres vistas según `side` | `frente` / `lado` / `fondo` |
| Personaje | `shared/components/character` | SVG paramétrico, el mismo de la galería | Edad, tono de piel, cabello, color, vestuario, accesorios, rasgos faciales y expresión |
| Iconos de estado | `shared/components/icon` | Trazos SVG propios | `mesa`, `eleccion`, `poda`, `valido`, `reubicacion`, … |

## Personajes

- Los 40 invitados, los novios y las tres sorpresas (Cristina, Estefanía y Vanessa) tienen rasgos distintos.
  `appearance-diversity.spec.ts` lo comprueba.
- Un invitado creado desde el formulario elige su apariencia con las mismas opciones y aparece igual en la galería, el
  expediente, el mapa y el salón.
- Inés (id 40 en `TEST_CONFIG`) existe solo en la configuración de prueba del salón.

## Fuentes

Las tres familias son locales (licencia OFL, ver `DESIGN_SYSTEM.md`):
- **Cormorant Garamond:** etiquetas de mesa y títulos.
- **DM Sans:** textos.
- **JetBrains Mono:** código.
