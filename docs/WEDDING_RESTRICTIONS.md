# Restricciones de la boda

Datos: `src/app/data/conflicts`, `src/app/data/relationships`, `src/app/data/tables`.

| Tipo | Regla | Representación visual |
|---|---|---|
| Capacidad | Cada mesa admite `capacity` invitados (6 en el caso inicial) | Puestos grises = disponibles |
| Conflicto normal | No comparten mesa | Línea / chip rojo con rayo |
| Conflicto grave | No comparten mesa ni mesas vecinas | Rojo discontinuo, icono de rayo con ondas |
| Unión obligatoria | Deben compartir mesa | Verde, icono de eslabones |
| Menor de edad | Comparte mesa con su adulto responsable (unión de tipo `menor`) | Icono adulto + niño |
| Ubicación especial | Evitar o preferir una zona (`cerca-novios`, `centro`, `fondo`) | Icono de ubicación |

## Caso inicial
- 26 incompatibilidades (simétricas, `a < b`, sin duplicados). Marcadas como **graves:** Roberto–Patricia, Jorge–Beatriz, Gloria–Teresa, Juliana–Catalina. (Catalina es amiga de la familia y expareja de Sebastián; el conflicto se conserva.)
- 10 uniones obligatorias (8 parejas, 2 menores).
- 2 ubicaciones: Juliana y Catalina evitan las mesas cercanas a los novios.
- Mesas en anillo; vecindad por índice de mesa `[0:1,2] [1:0,4] [2:0,3] [3:2,6] [4:1,5] [5:4,7] [6:3,7] [7:5,6]`; mesas 1 y 2 son «cerca-novios».

## Validación del caso inicial
Las pruebas (`data-integrity.spec.ts`) comprueban coherencia estructural: ids, simetría, sin duplicados, ninguna unión contradice un conflicto, cada menor tiene responsable, vecindad simétrica. El trabajo real enviado por Angular y la validación independiente de sus 40 asignaciones se conservan en [la evidencia de la boda](evidence/cierre/boda.json) y [el informe del validador](evidence/cierre/validacion-boda.json).


## Parentescos (informativos)
`data/relationships/kinship.data.ts` define 32 parentescos (se eliminó el de Catalina, que no es prima) (progenitor, hermanos, primos). **No son restricciones**: solo se dibujan en el mapa y en los expedientes. Las restricciones siguen siendo conflictos, uniones, menores, capacidad y ubicación.


## Restricciones en el laboratorio (Fase 04)
Los niveles usan casos reducidos con capacidades y vecindad propias (3 mesas en fila). Cada escenario declara qué restricciones del universo usa; ver `EDUCATIONAL_SCENARIOS.md`. La regla de zona existe en el validador educativo, pero solo aparece en un ejemplo ilustrativo. La pantalla `/reglas` muestra las restricciones vigentes de la boda.
