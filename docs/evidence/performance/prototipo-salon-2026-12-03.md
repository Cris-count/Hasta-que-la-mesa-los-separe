# Mediciones originales del prototipo de rendimiento del salón

Fuente: anotación tomada durante la medición en `/salon/prototipo` (fase 05), copiada **sin modificar** el 2026-12-03.
No se reconstruyó ni se estimó ningún valor.

## Condiciones (tal como se anotaron)

- Fecha: 2026-12-03.
- Navegador: panel de navegador de la app de escritorio (Chromium 156), Windows 11, 16 hilos lógicos, `devicePixelRatio` 1.25.
- Ventana 746 × 718 px; escenario 678 × 501 px.
- Servidor de desarrollo (`ng serve`), **no** compilación de producción.
- 6 s por corrida; cámara alternando entre «ajustar» y zoom 2,5× más paneo; 42 personajes caminando.

## Ronda válida (tras corregir el encuadre: salón completo visible)

Columnas, en el orden del prototipo (`render-prototype.html`): modo, fotogramas, FPS medio, ms medio por fotograma,
ms p95, ms máximo, fotogramas de más de 50 ms, montaje (ms), comprobación de selección.

| Modo | Fotogramas | FPS medio | ms medio | ms p95 | ms máx. | > 50 ms | Montaje (ms) | Selección |
|---|---|---|---|---|---|---|---|---|
| svg | 335 | 55.8 | 17.9 | 33.3 | 41.7 | 0 | 5 | correcta |
| hibrido | 273 | 45.5 | 22.0 | 33.4 | 37.6 | 0 | 7 | correcta |
| svg | 341 | 56.8 | 17.6 | 20.8 | 37.6 | 0 | 4 | correcta |
| hibrido | 335 | 55.6 | 18.0 | 21.0 | 38.4 | 0 | 4 | correcta |
| svg | 350 | 58.2 | 17.2 | 19.7 | 37.5 | 0 | 5 | correcta |
| hibrido | 349 | 58.1 | 17.2 | 19.2 | 36.5 | 0 | 5 | correcta |

Texto original:

```
svg 335 55.8 17.9 33.3 41.7 0 5 correcta
hibrido 273 45.5 22.0 33.4 37.6 0 7 correcta
svg 341 56.8 17.6 20.8 37.6 0 4 correcta
hibrido 335 55.6 18.0 21.0 38.4 0 4 correcta
svg 350 58.2 17.2 19.7 37.5 0 5 correcta
hibrido 349 58.1 17.2 19.2 36.5 0 5 correcta
```

## Rondas descartadas

La anotación original dice: «Rondas previas descartadas: encuadre erróneo (solo una esquina visible)».
**Sus cifras no se conservaron.** Se informa la pérdida y no se reconstruyen.

## Lectura honesta

- Tres corridas por modo en una sola máquina y en modo desarrollo: sirven para decidir entre SVG e híbrido en este
  equipo, no para afirmar rendimiento en otros equipos.
- La primera corrida híbrida (45,5 FPS) fue más lenta que las otras dos (55,6 y 58,1); no se investigó la causa
  (posible calentamiento del JIT o de la caché de estilos).
- No se midió Phaser ni ningún motor de juego: no se hace ninguna afirmación de velocidad sobre él.
