# Plan de implementación

| Fase | Contenido | Estado (2026-12-03) |
|---|---|---|
| 01 Sistema de diseño | Tokens, tipografía, iconos, botones, formularios, estados, animaciones, identidad | ✅ Completada |
| 02 Portada y navegación | Portada, cabecera, menú «Programa», telón entre actos, rutas, pie | ✅ Completada |
| 03 Personajes e historia | Historia en 5 escenas, galería con filtros, expediente, mapa de relaciones (SVG con zoom y desplazamiento) | ✅ Completada (+ 03.1) |
| 04 El algoritmo al rescate | Cinco niveles, árbol, `sol[]`, `pos`, pila, Java resaltado, prueba de escritorio, práctica manual, reorganización y complejidad. Secuencias verificadas | ✅ Completada. `/reglas` explica las restricciones de la configuración actual |
| 05 Salón isométrico | Prototipo SVG frente a híbrido (medido), escena integrada con la configuración viva, cámara, selección, rutas de personajes, demostraciones rotuladas | ✅ Completada. Medición en producción en `evidence/cierre/animacion.json` |
| 06 Simulador | CRUD de invitados con ids estables, formulario «Tenemos un pequeño problema...», sorpresas, CRUD de restricciones (simétricas, sin duplicados, avisos de contradicción), capacidades, vecindad, agregar y quitar mesas, estados del sistema | ✅ Completada |
| 07 Resultados | Comparación antes/después, animación solo de movimientos confirmados, modos educativo y simulación, visualizador de la traza real | ✅ Completada |
| 08 Calidad | Auditoría adaptable (11 rutas × 5 tamaños), accesibilidad por teclado, movimiento reducido | ✅ Completada. Sin lector de pantalla ni Lighthouse |
| 09 Motor Java | `BacktrackingBasico` y `MotorBacktracking`: orden heurístico, unión anticipada, ramificación y poda, validador independiente, análisis previo, límites, cancelación y traza | ✅ Completada (46 pruebas) |
| 10 API REST | Spring Boot 4.1.2, trabajos asíncronos cancelables, errores en español, CORS y proxy | ✅ Completada (6 pruebas) |
| 11 Aceptación | Escenarios A–K, recorrido completo en el navegador, mediciones reales | ✅ Completada. Cancelación, estrategia básica y capacidad agotada verificadas en el navegador |
| 12 Documentación y sustentación | «Detrás del algoritmo» (23 secciones), 4 pruebas de escritorio, guías, informes, guion de arranque | ✅ Completada |

Detalle del estado y de lo pendiente: `PROJECT_STATUS.md` y `FINAL_DELIVERY.md`.

## Avance
- Fases 01–04: completadas antes de la directiva de finalización.
- Fases 05–12: completadas el 2026-12-03 bajo la «Directiva maestra». Lo no verificado se enumera en
  `TEST_REPORT.md` §6 y `PERFORMANCE_REPORT.md` §3.
