# Arquitectura del backend

El backend tiene dos módulos Maven (`backend/pom.xml`):

| Módulo | Contenido | Depende de |
|---|---|---|
| `backend/motor` | Motor de backtracking en **Java puro**, sin Spring | Solo JUnit 5 para pruebas |
| `backend/api` | API REST con Spring Boot 4.1.2 (Jackson 3) | `motor` |

Ambos se compilan para **Java 21** (`java.version` en `backend/pom.xml`). Se probaron con el JDK 25.0.4, por eso
`/api/health` responde «Java 25».

El motor no sabe nada de HTTP y la API no contiene lógica de distribución. Por eso el motor puede probarse y explicarse
por separado, y es el mismo código que se muestra en la sustentación.

## Paquetes del motor (`co.hastaquelamesa.motor`)

| Paquete | Clases | Responsabilidad |
|---|---|---|
| `dominio` | `Configuracion`, `Invitado`, `Mesa`, `Conflicto`, `Union`, `ReglaUbicacion`, enumeraciones (`Gravedad`, `TipoUnion`, `Zona`, `ModoUbicacion`) | Datos de entrada tal como llegan por JSON, con ids estables |
| `problema` | `ConstructorProblema`, `Problema`, `Hallazgo` | Valida la entrada y la convierte en arreglos y matrices indexados |
| `busqueda` | `MotorBacktracking`, `BacktrackingBasico`, `Restricciones`, `OrdenBusqueda`, `Opciones`, `Metricas`, `Evento`, `TipoEvento`, `Rechazo`, `Restriccion`, `EstadoBusqueda`, `ResultadoBusqueda` | El algoritmo |
| `validacion` | `ValidadorSolucion` | Comprobación **independiente** de una distribución completa, sin reutilizar `Restricciones` |
| `aplicacion` | `ServicioDistribucion`, `Respuesta`, `EstadoResultado` | Casos de uso: resolver, resolver (versión básica), reorganizar, validar |

### Flujo de una petición

```
Configuracion (ids estables)
   │  ConstructorProblema.construir
   ▼
Hallazgos ──► ERROR       → ENTRADA_INVALIDA (no se busca)
          ──► IMPOSIBLE   → SIN_SOLUCION demostrado sin buscar (capacidad, unión contradictoria…)
   ▼
Problema (índices 0..n-1, 0..m-1)
   │  MotorBacktracking.buscar()  (o BacktrackingBasico.resolver())
   ▼
ResultadoBusqueda (estado, mesaDe[], costo, métricas, eventos)
   │  ServicioDistribucion: índices → ids, ValidadorSolucion
   ▼
Respuesta (si el validador rechaza la solución → ERROR_INTERNO; nunca se confirma)
```

### Decisiones

- **Ids frente a índices.** Fuera del motor todo usa ids estables (los de la interfaz). Dentro, `Problema` traduce a
  índices consecutivos para usar arreglos. La traducción solo ocurre en `ConstructorProblema` (entrada) y en
  `ServicioDistribucion.aIds` y `MotorBacktracking.emitir` (salida).
- **El constructor nunca arregla datos.** Si una restricción es contradictoria, lo informa como hallazgo; no la elimina
  ni la cambia para que aparezca una solución.
- **Validación doble.** El motor valida cada decisión parcial (`Restricciones.esValida`) y, al final, `ValidadorSolucion`
  revisa la distribución completa con código distinto. Si no coinciden, el resultado es `ERROR_INTERNO`.
- **Estados honestos.** Un límite de tiempo o de nodos nunca se presenta como «sin solución»: da `LIMITE_SIN_SOLUCION` o
  `SOLUCION_SIN_OPTIMALIDAD`. Ver `API_CONTRACT.md`.
- **Sin azar en el motor.** El motor es determinista: el mismo problema produce siempre la misma traza. Hay azar en dos
  sitios ajenos a la búsqueda:
  - la prueba `existenciaYOptimalidadEnProblemasAleatorios` genera casos pequeños con un `Random` de semilla fija
    (reproducible) para compararlos con una enumeración exhaustiva;
  - `Trabajos` identifica cada trabajo con `UUID.randomUUID()`, un identificador que no influye en el resultado.

## Módulo API (`co.hastaquelamesa.api`)

| Clase | Papel |
|---|---|
| `ApiApplication` | Arranque de Spring Boot; CORS para `localhost:4200` |
| `SeatingController` | Rutas `/api/health` y `/api/seating/*` |
| `Solicitudes` | Records de petición y aplicación de límites por defecto y topes |
| `Trabajos` | Trabajos asíncronos: dos hilos, cancelación con `AtomicBoolean` y limpieza a los 10 minutos |
| `ManejadorErrores` | JSON mal formado → 400 `ENTRADA_INVALIDA`; excepción → 500 `ERROR_INTERNO` |

La interfaz usa siempre trabajos (`POST /jobs`, `GET /jobs/{id}` cada pocos cientos de milisegundos y
`DELETE /jobs/{id}` para cancelar). El contrato completo está en `API_CONTRACT.md`.

### Cancelación

`DELETE /jobs/{id}` activa la bandera; `MotorBacktracking.debeDetener()` la consulta al entrar en cada llamada
recursiva. El resultado es `CANCELADO` y **se descarta** cualquier solución parcial: no se muestra nada a medias.
`BacktrackingBasico` (estrategia `BASICO`) es la versión de pizarra y no consulta ni la bandera ni el reloj; solo respeta
`maxNodos`.

## Compilación y pruebas

```powershell
cd backend
mvn -q test            # motor: 46 pruebas; api: 6 pruebas
mvn -q -DskipTests package
java -jar api\target\api-1.0.0.jar
```

`scripts/iniciar.ps1` localiza Java, Maven y Node, compila si falta el jar y arranca la API y Angular. Ver `RUNBOOK.md`.
