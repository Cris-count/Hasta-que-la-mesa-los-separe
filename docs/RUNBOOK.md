# Guía de operación (RUNBOOK)

## Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| JDK | 21 o superior (probado con 25.0.4) | Motor y API |
| Maven | 3.9 (probado con 3.9.11) | Compilar el backend |
| Node.js | 24.19.0 probado. Angular CLI admite ^22.22.3, ^24.15.0 o ≥26 | Angular |

No se necesita base de datos ni conexión a Internet en tiempo de ejecución. Las fuentes son locales.

## Arranque rápido (Windows)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\iniciar.ps1
```

El guion:
1. busca Java (en `JAVA_HOME`, en el `PATH` o en `C:\Program Files\Java`) y Node;
2. compila el backend con Maven si falta `backend\api\target\api-1.0.0.jar`;
3. comprueba que los puertos estén libres y se detiene con un mensaje si alguno está ocupado;
4. arranca la API **oculta**, escuchando solo en `127.0.0.1`, y espera hasta 30 s a que `/api/health` responda;
5. instala las dependencias si falta `node_modules`;
6. ejecuta `npm start` (o, con `-Produccion`, sirve la compilación de `dist` con `tools/servir-dist.mjs`);
7. al cerrar Angular (Ctrl + C), detiene también la API.

Opciones:
- `-Compilar` fuerza la compilación (`mvn install`, que también ejecuta las pruebas);
- `-SoloApi` arranca solo la API y termina. La API queda encendida en segundo plano; se detiene cerrando el proceso
  `java` o desde el Administrador de tareas;
- `-Produccion` sirve la compilación de producción (antes: `npm run build`) en lugar del servidor de desarrollo;
- `-PuertoWeb` y `-PuertoApi` cambian los puertos (4200 y 8080 por defecto). Solo se admiten junto con `-Produccion`,
  porque el servidor de desarrollo tiene el 8080 fijo en `proxy.conf.json`.

Después abre **http://127.0.0.1:4200** (o el puerto elegido).

## Arranque manual

```powershell
mvn -f backend\pom.xml install
java -jar backend\api\target\api-1.0.0.jar
npm ci
npm start
```

`npm start` sirve Angular en el puerto 4200 y reenvía `/api` al 8080 (`proxy.conf.json`).

## Comprobaciones

```powershell
Invoke-RestMethod http://localhost:8080/api/health
mvn -f backend\pom.xml test
npm test -- --watch=false
npm run build
node tools\medir-api.mjs 30
```

- `health` debe responder `estado: ok`.
- Backend: 46 + 6 pruebas. Frontend: 125 pruebas.
- `npm run build` deja la compilación de producción en `dist\hasta-que-la-mesa`.
- `medir-api.mjs` mide tiempos con la API encendida.

## Problemas conocidos

| Síntoma | Causa | Solución |
|---|---|---|
| La interfaz dice «Motor Java no disponible» | La API no está encendida o el puerto 8080 está ocupado | Arrancar la API; liberar el puerto o usar `$env:PORT` y ajustar `proxy.conf.json` |
| `sass-embedded` falla al compilar | Ruta de carpeta muy larga en Windows | Usar siempre `npm start`, `npm run build` y `npm test`: pasan por `tools/ng.mjs`, que fuerza Sass en JavaScript |
| Maven no está en el `PATH` | — | El guion busca el *wrapper* en `%USERPROFILE%\.m2\wrapper\dists`; si no existe, instalar Maven o compilar desde un IDE |
| Avisos `sun.misc.Unsafe` al ejecutar Maven con JDK 25 | Maven 3.9 usa una API obsoleta | Son avisos, no errores |
| Resultado «Se alcanzó el límite de ejecución sin encontrar solución» | Caso grande con límites bajos | Subir tiempo o nodos en «Límites de la búsqueda» (topes del servidor: 60 s y 200 M nodos). **No** significa que no exista solución |
| Datos de la boda extraños tras muchas pruebas | La configuración se guarda en `localStorage` | «Volver al caso inicial» en el simulador (pide confirmación) |

## Estado y persistencia

- **Frontend.** Los invitados, las restricciones y la última distribución se guardan en `localStorage` del navegador.
- **Backend.** No guarda nada en disco. Los trabajos viven en memoria, se borran 10 minutos después de terminar y se
  pierden al reiniciar.

## Puertos

| Servicio | Puerto | Variable |
|---|---|---|
| API | 8080 | `PORT` |
| Angular (desarrollo) | 4200 | `ng serve --port` |
