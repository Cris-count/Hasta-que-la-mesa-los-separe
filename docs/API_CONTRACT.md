# Contrato de la API REST

API Spring Boot 4.1.2 (módulo `backend/api`) sobre el motor Java puro (`backend/motor`).
Puerto por defecto **8080** (`server.port=${PORT:8080}`). Todas las rutas cuelgan de `/api`.
CORS: `GET`, `POST` y `DELETE` desde `http://localhost:4200` y `http://127.0.0.1:4200`.
En desarrollo Angular usa `proxy.conf.json` (`/api` → `http://localhost:8080`), así que el navegador no necesita CORS.

Fuente de verdad: `SeatingController.java`, `Solicitudes.java`, `Respuesta.java`. Las pruebas `ApiTest` (5) cubren salud,
resolver, reorganizar, JSON inválido y trabajos asíncronos.

## Rutas

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| GET | `/api/health` | — | `{ estado: "ok", motor: "Java 25 · backtracking", version: "1.0.0" }` |
| GET | `/api/seating/sample` | — | `Configuracion` de la boda inicial (40 invitados, 8 mesas) |
| POST | `/api/seating/validate` | `Configuracion` | `{ problema: null, hallazgos: Hallazgo[] }` |
| POST | `/api/seating/solve` | `{ configuracion, estrategia?, limites? }` | `Respuesta` |
| POST | `/api/seating/reorganize` | `{ configuracion, distribucionAnterior, limites? }` | `Respuesta` |
| POST | `/api/seating/validate-solution` | `{ configuracion, distribucion }` | `Informe` |
| POST | `/api/seating/jobs` | `{ tipo, configuracion, estrategia?, distribucionAnterior?, limites? }` | `Trabajo` |
| GET | `/api/seating/jobs/{id}` | — | `Trabajo` o 404 |
| DELETE | `/api/seating/jobs/{id}` | — | `Trabajo` (cancelación solicitada) o 404 |

El frontend usa siempre **trabajos** (`jobs`) para poder cancelar; las rutas síncronas existen para pruebas y Postman.

## Tipos

### Configuracion
```json
{
  "invitados": [{ "id": 0, "nombre": "Roberto", "esMenor": false }],
  "mesas": [{ "id": 0, "numero": 1, "capacidad": 6, "zona": "CERCA_NOVIOS", "vecinas": [1, 2] }],
  "conflictos": [{ "a": 0, "b": 1, "gravedad": "NORMAL | GRAVE", "motivo": "…" }],
  "uniones": [{ "a": 10, "b": 11, "tipo": "PAREJA | MENOR | FAMILIA", "motivo": "…" }],
  "reglasUbicacion": [{ "invitado": 40, "modo": "EVITAR | SOLO", "zona": "CERCA_NOVIOS | CENTRO | FONDO", "motivo": "…" }]
}
```
- Los `id` de invitado y de mesa son **estables**: el motor nunca los renumera. `distribucion` usa esos ids.
- En el frontend, la regla «preferir» se envía como `SOLO` (obligatoria). Ver `WEDDING_RESTRICTIONS.md`.

### estrategia
`OPTIMIZADO` (por defecto; `MotorBacktracking`, orden heurístico) o `BASICO` (`BacktrackingBasico`, orden natural).
`BASICO` solo respeta `maxNodos`: **no** atiende el tiempo máximo ni la cancelación.

### limites (opcional)
| Campo | Por defecto (resolver / reorganizar) | Tope del servidor |
|---|---|---|
| `maxMilisegundos` | 10 000 / 15 000 | 60 000 |
| `maxNodos` | 20 000 000 / 30 000 000 | 200 000 000 |
| `maxEventos` | 3 000 / 3 000 | 20 000 |

Valores mayores se recortan al tope; `0` en `maxEventos` desactiva la traza (las métricas siguen siendo exactas).

### Respuesta
| Campo | Significado |
|---|---|
| `estado` | Ver tabla de estados |
| `mensaje` | Texto en español para mostrar |
| `distribucion` | `{ "idInvitado": idMesa }` o `null` si no hay solución |
| `movimientos` | Invitados ya ubicados que cambian de mesa (−1 si no es reorganización) |
| `optimalidadDemostrada` | `true` solo si se recorrió todo el árbol podado |
| `ordenBusqueda` | ids de invitado en el orden `pos` |
| `metricas` | llamadasRecursivas, opcionesEvaluadas, asignaciones, podas por restricción, retrocesos, profundidadMaxima, soluciones, milisegundos |
| `eventos`, `eventosTotales`, `trazaTruncada` | Traza (ver `TRACE_EVENT_CONTRACT.md`) |
| `hallazgos` | Problemas de la configuración (código, tipo, mensaje) |
| `validacion` | Validación independiente `{ valida, violaciones[] }` |
| `distribucionAnterior`, `anteriorValida`, `violacionesAnterior` | Solo al reorganizar |
| `ubicacionDirecta` | Por cada invitado nuevo: mesas probadas sin mover a nadie, con motivo |
| `cambios` | `{ invitadoId, nombre, mesaAnterior, mesaNueva, tipo: PERMANECE | CAMBIA | NUEVO | RETIRADO }` |

### Estados (`EstadoResultado`)
| Estado | Significado | ¿Distribución? |
|---|---|---|
| `SOLUCION_ENCONTRADA` | Primera solución válida (no se optimiza nada) | Sí |
| `OPTIMO_DEMOSTRADO` | Mínimo de movimientos demostrado | Sí |
| `SOLUCION_SIN_OPTIMALIDAD` | Válida, pero un límite impidió demostrar el mínimo | Sí |
| `SIN_SOLUCION` | Demostrado que no existe (análisis previo o árbol completo) | No |
| `LIMITE_SIN_SOLUCION` | Límite alcanzado sin solución: **no** demuestra imposibilidad | No |
| `CANCELADO` | Cancelada por el usuario. La mejor solución parcial, si la había, **se descarta** | No |
| `ENTRADA_INVALIDA` | Datos inválidos (ids repetidos, referencias inexistentes, menor sin responsable…) | No |
| `ERROR_INTERNO` | El validador independiente rechazó la solución u ocurrió un error | No |

### Trabajo
`{ id, terminado, cancelacionSolicitada, respuesta: Respuesta | null, error: string | null }`.
Dos hilos de trabajo; los trabajos terminados se eliminan a los 10 minutos (después, `GET` da 404).

## Errores HTTP

| Código | Cuándo | Cuerpo |
|---|---|---|
| 400 | JSON mal formado o falta `configuracion` | `{ estado: "ENTRADA_INVALIDA", mensaje }` |
| 404 | Trabajo inexistente o caducado | vacío |
| 404 | Ruta inexistente | `{ estado: "NO_ENCONTRADO", mensaje }` |
| 405 | Método no admitido en una ruta existente (p. ej. `GET /api/seating/solve`) | `{ estado: "ENTRADA_INVALIDA", mensaje }` |
| 500 | Excepción no prevista | `{ estado: "ERROR_INTERNO", mensaje }` |

En el navegador (`http-seating-engine.ts → toEngineError`):
- 0, 502, 503 y 504 → `BACKEND_CAIDO`, con el mensaje «No se pudo contactar con el motor Java…».
- 400 → `ENTRADA_INVALIDA`, con el mensaje de la API.
- 404 y el resto → `ERROR_INTERNO`.

## Ejemplo (PowerShell)
```powershell
$cfg = Invoke-RestMethod http://localhost:8080/api/seating/sample
$r = Invoke-RestMethod -Method Post -ContentType 'application/json' -Uri http://localhost:8080/api/seating/solve -Body (@{ configuracion = $cfg; estrategia = 'OPTIMIZADO' } | ConvertTo-Json -Depth 10)
$r.estado; $r.metricas.llamadasRecursivas
```
