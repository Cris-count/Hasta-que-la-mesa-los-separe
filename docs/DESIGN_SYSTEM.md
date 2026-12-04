# Sistema de diseño — «Romance y caos»

Referencia viva en la app: `/sistema-de-diseno`. Tokens en `src/app/shared/styles/_tokens.scss`.

## Principio
Elegancia de invitación de boda frente al caos de los invitados. La papelería de boda (sellos de lacre, tarjetas de mesa, marcos con filete dorado, programa impreso) reemplaza a las tarjetas genéricas de dashboard.

## Color
| Token | HEX | Uso |
|---|---|---|
| `--c-borgona` | #722F37 | Identidad, acciones primarias, evento «elección» |
| `--c-marfil` | #F8F3EA | Fondo general |
| `--c-dorado` | #C5A46D | Bordes y ornamentos — **nunca texto** (contraste 2,1:1) |
| `--c-chocolate` | #302627 | Texto y contrastes |
| `--c-rosa` | #C97878 | Secundario y decorativo (no texto pequeño) |
| `--c-blanco` | #FFFCF5 | Superficies |
| `--c-valido` | #397A59 | Asignación válida / unión obligatoria |
| `--c-conflicto` | #C43D45 | Conflicto y poda |
| `--c-retroceso` | #CA852D | Retroceso (para texto se usa `--c-retroceso-texto`) |
| `--c-reubicado` | #4275B5 | Invitado reubicado; también anillo de foco |
| `--c-disponible` | #D8D0C4 | Puesto disponible |

Los derivados (`--c-borgona-hondo`, `--c-*-velo`, `--c-linea`…) se generan con `color-mix()` a partir de la paleta: no hay tonos nuevos.

**Excepción documentada:** cuatro tonos de piel (`--skin-1..4`) exclusivos de los personajes. El cabello y el vestuario reutilizan la paleta aprobada; los colores semánticos nunca se usan en vestuario para no confundir estados.

**Estados:** siempre icono + texto + color (`hq-state-badge`). Los conflictos graves añaden borde discontinuo.

## Tipografía
- Cormorant Garamond: títulos, nombres, fórmulas de invitación (cursiva), cifras.
- DM Sans: interfaz, formularios, botones.
- JetBrains Mono: código Java y estructuras (`sol[]`, `pos`).
- **Fuentes locales (Fase 03.1):** paquetes `@fontsource/cormorant-garamond`, `@fontsource/dm-sans` y `@fontsource/jetbrains-mono` (subconjunto latino, solo los pesos usados), declarados en `angular.json`. Las tres familias tienen licencia SIL Open Font License 1.1, que permite empaquetarlas; los textos de licencia están en `docs/licencias-fuentes/`. La app ya no depende de Google Fonts ni de conexión a internet.
- Escala modular 1,25 sobre 17 px (`--fs-xs` … `--fs-display`).
- Tratamiento del título de portada: conector pequeño en cursiva («Hasta que») + líneas grandes, la última con sangría, como en las invitaciones.

## Forma
Radio por jerarquía: marcos 0 con esquinas ornamentadas; controles 3 px; tarjetas de mesa 4 px; chips en pastilla. Sombras teñidas de chocolate.

## Componentes (shared/components)
`hq-icon` (40+ iconos propios, retícula 24 px, trazo 1,6) · `hq-monogram` (sello / emblema) · `hq-ornament` (divisor, rosa, esquina) · `hq-frame` · `hq-escort-card` · `hq-state-badge` · `hq-character`.
Clases globales: `.btn` (`--primario`, `--secundario`, `--sutil`, `--grande`, `--compacto`, `--pendiente`/`aria-disabled`), `.campo`, `.control`, `.opcion`, `.chip--*`.

**Controles no conectados:** borde discontinuo, `aria-disabled="true"` y la etiqueta «Motor Java no conectado». Nunca aparentan funcionar.

## Movimiento
`--ease-elegante` (interfaz) y `--ease-teatral` (personajes, sellos). Un único momento orquestado en la portada (sello → título → novios → invitados → destellos). Telón de 1,5 s solo al cambiar de acto. `prefers-reduced-motion` desactiva todas las animaciones (tokens a 1 ms y reglas globales).

## Logotipo
Dos anillos entrelazados que forman el centro de una mesa redonda rodeada por seis puestos, con las iniciales V & S. Variantes: sello de lacre borgoña y emblema lineal. Favicon en `public/branding/favicon.svg`.


## Laboratorio (Fase 04)
- Paso de **poda**: rojo `--c-conflicto` + icono de tijera + texto «Poda»; en el árbol, cruz roja y rama discontinua.
- **Retroceso**: ámbar `--c-retroceso` (texto en `--c-retroceso-texto`) + icono + texto; en el árbol, nodo discontinuo «agotado».
- **Solución**: verde con doble anillo. **Decisión actual**: borgoña.
- Código Java sobre chocolate, con la línea activa teñida del tono del paso y un filete a la izquierda (no depende solo del color).
- Ningún color nuevo: todo sale de la paleta y de `color-mix()`.
