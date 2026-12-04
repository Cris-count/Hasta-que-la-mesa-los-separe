# Informe de rendimiento — 2026-12-03

Todas las cifras son mediciones reales en una sola máquina: Windows 11, 16 hilos lógicos, Chromium del panel de la app
de escritorio. No son garantías para otros equipos. Las corridas inválidas se informan como tales y no se promedian con
las válidas.

## 1. Motor Java por HTTP

- **Herramienta:** `tools/medir-api.mjs`, con un cliente Node en la misma máquina.
- **Metodología:** 5 llamadas de calentamiento descartadas y luego 30 repeticiones de cada caso.
- **Datos crudos:** `docs/evidence/performance/api-2026-12-03.txt`.

| Caso | Mín. | Mediana | Media | p95 | Máx. | Resultado |
|---|---|---|---|---|---|---|
| `solve` OPTIMIZADO (40 invitados) | 5,4 | 15,0 | 13,6 | 17,4 | 19,4 ms | `SOLUCION_ENCONTRADA`, 41 llamadas; motor (mediana) 0 ms |
| `solve` BÁSICO (40 invitados) | 3,8 | 14,8 | 13,3 | 16,8 | 22,1 ms | `SOLUCION_ENCONTRADA`, 19 885 llamadas; motor (mediana) 1 ms |
| `reorganize` + Cristina | 4,2 | 14,8 | 13,4 | 18,1 | 23,8 ms | `OPTIMO_DEMOSTRADO`, 1 movimiento, 42 llamadas |

Respuesta con la traza completa (431 eventos): **108,7 KiB**.

**Lectura.**
- El tiempo de ida y vuelta (unos 15 ms) lo domina HTTP y la serialización JSON, no la búsqueda: el motor mismo tarda 0–1 ms.
- La diferencia entre básica y optimizada se ve en las **llamadas recursivas** (485 veces menos), no en milisegundos:
  con esta boda ambas son instantáneas.
- Con otras restricciones el número de nodos puede crecer exponencialmente (`BACKTRACKING_COMPLEXITY.md`). Por eso hay
  límites y estados que no confunden «límite» con «sin solución».

## 2. Prototipo de renderizado del salón (fase 05)

- **Datos originales:** `docs/evidence/performance/prototipo-salon-2026-12-03.md`, copiados sin modificar.
- **Condiciones:** 42 personajes caminando, modo desarrollo.
- **Ronda válida:** 3 corridas por modo.

| Modo | FPS medio | ms p95 |
|---|---|---|
| SVG | 55,8 / 56,8 / 58,2 | 33,3 / 20,8 / 19,7 |
| Híbrido | 45,5 / 55,6 / 58,1 | 33,4 / 21,0 / 19,2 |

En ninguna corrida hubo fotogramas de más de 50 ms.

**Rondas descartadas.** Las rondas anteriores, con un encuadre erróneo, **no conservaron sus cifras**. Se informa la
pérdida y no se reconstruyen.

**Otros motores.** No se midió Phaser ni ningún motor de juego, y no se afirma nada sobre su velocidad.

## 3. Salón integrado (`/salon`)

Se midió con `requestAnimationFrame` sobre la página real (servidor de desarrollo).

| Situación | FPS | ms medio | ms p95 | Validez |
|---|---|---|---|---|
| Reposo | 59,9 | 16,7 | 16,8 | Válida (dos corridas con el mismo valor) |
| Reposo | 49,2 | — | — | Válida, pero distinta de la anterior; no se investigó la causa |
| Durante «Vaciar el salón» (personajes saliendo) | 46,3 | — | 33,4 | Parcial: la ventana de medición cubrió solo parte del recorrido. Anotada por error como «caminando» al «Sentar según el motor» |
| Varias corridas | 3,5 | — | — | **Inválidas**: el panel no estaba visible y el navegador limitó `requestAnimationFrame` a ~1 Hz |

**Personajes caminando (auditoría de cierre, 2026-12-04).** `tools/auditar-cierre.mjs` calculó la boda en el
simulador, pulsó «Sentar según el motor» en `/salon` y contó fotogramas con `requestAnimationFrame` mientras el anuncio
de la escena decía que los personajes se desplazaban. Se hizo en Chrome visible, con la compilación de producción:

| Situación | Fotogramas | Duración | FPS | Validez |
|---|---|---|---|---|
| 40 invitados caminando hacia su silla tras la distribución inicial | 1018 | 17 176 ms | 59,2 | Válida (`visibilityState = visible`) |

Datos: `docs/evidence/cierre/animacion.json`. Es una sola corrida en una sola máquina. El script no registra el ms p95
y esta medición no la repetí fuera de la auditoría.

## 4. Tamaño de la compilación de producción

`npm run build`, 2026-12-04 (última compilación, tras ampliar «Detrás del algoritmo»):

| Fragmento | Tamaño | Transferencia estimada |
|---|---|---|
| Carga inicial (main + estilos) | 325,87 kB (326,01 kB en la verificación de las 04:04, tras `/reglas`) | 87,64 kB |
| `lab-page` (`/aprende`) | 102,53 kB | 23,43 kB |
| `salon-page` | 90,14 kB | 23,18 kB |
| `simulator-page` | 70,14 kB | 15,30 kB |
| `behind-page` | 28,82 kB | 8,41 kB |

En la compilación anterior (2026-12-03 23:41), `behind-page` pesaba 21,32 kB; el aumento corresponde a las seis
secciones añadidas.

Las rutas se cargan en diferido. Las fuentes son locales (8 archivos) y no hay peticiones a dominios externos.

## 5. Cómo repetir

```powershell
java -jar backend\api\target\api-1.0.0.jar
node tools\medir-api.mjs 30
npm run build
```
