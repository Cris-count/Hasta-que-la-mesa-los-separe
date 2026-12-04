# 11 · Guía de ejecución

Todos los comandos son para **Windows PowerShell** y se ejecutan desde la **carpeta del proyecto**
(`hasta-que-la-mesa`, la que contiene `package.json`, `backend` y `scripts`).

**Qué se comprobó y cuándo (4 de diciembre de 2026, en el equipo de desarrollo):**

| Paso | Comprobado con |
|---|---|
| 1. Iniciar el backend | `scripts\iniciar.ps1 -SoloApi`: «API lista: Java 25 · backtracking 1.0.0» |
| 2. Iniciar el frontend | `npm start`: `/simulador` mostró «Conectado a la API Java» |
| 3. Verificar la conexión | `/api/health` respondió `estado: ok` |
| 4. Restablecer la boda | «Volver al caso inicial»: 40 invitados y 8 mesas de 6 |
| 5. Cristina | Compilación de producción + API: 1 movimiento, óptimo demostrado, 42 llamadas, 41 retrocesos |
| 6. Caso personalizado | Auditoría automática del cierre (`docs/evidence/cierre/personalizada.json`); no repetido a mano hoy |
| 7. Sin solución | Compilación de producción + API: «Hay 40 invitados y solo 32 puestos» |

## Requisitos

| Herramienta | Versión probada | Dónde está en el equipo de desarrollo |
|---|---|---|
| JDK | 25.0.4.1 (sirve 21 o superior) | `C:\Program Files\Java\jdk-25.0.4.1` |
| Node.js | 24.19.0 | `C:\Program Files\nodejs` |
| Maven | 3.9.11 (solo para compilar o ejecutar pruebas) | No está en el `PATH`: es el *wrapper* de `%USERPROFILE%\.m2\wrapper\dists` |

No hace falta Internet ni base de datos para ejecutar. Sí hace falta Internet para `npm ci` si se borrara
`node_modules`.

Ya compilados, y no hay que recompilar para la sustentación:
- `backend\api\target\api-1.0.0.jar` (API con el motor dentro);
- `backend\motor\target\motor-1.0.0.jar` (solo el motor);
- `dist\hasta-que-la-mesa\browser` (frontend de producción).

---

## 1. Iniciar el backend Java

**Opción recomendada:** arranca la API en segundo plano, espera a que responda y termina.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\iniciar.ps1 -SoloApi
```

Debe terminar con «API lista: Java 25 · backtracking 1.0.0». La API queda escuchando en `http://127.0.0.1:8080`.

**Alternativa manual** (deja la API en primer plano en esa ventana; se detiene con Ctrl + C):

```powershell
java -jar backend\api\target\api-1.0.0.jar
```

## 2. Iniciar el frontend

En otra ventana de PowerShell, en la misma carpeta:

```powershell
npm start
```

Abre **http://localhost:4200**. Angular reenvía `/api` al puerto 8080 (`proxy.conf.json`).

**Todo en un solo paso** (API + frontend; al cerrar Angular con Ctrl + C también se detiene la API):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\iniciar.ps1
```

**Frontend de producción** (si `npm start` diera problemas; usa la compilación ya hecha). Hoy se comprobó el servidor
de producción que usa este modo (`node tools/servir-dist.mjs`); la opción `-Produccion` del guion en sí no se volvió a
ejecutar:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\iniciar.ps1 -Produccion
```

## 3. Verificar la conexión

```powershell
Invoke-RestMethod http://127.0.0.1:8080/api/health
```

Debe decir `estado: ok`. En la interfaz, `/simulador` → panel «Motor de backtracking» → «Conectado a la API Java».
El botón «Comprobar» repite la verificación. Si dice «Motor Java no disponible», la API no está encendida (volver al
paso 1).

## 4. Restablecer la boda inicial

1. `/simulador` → «Volver al caso inicial».
2. El botón cambia a «¿Seguro? Volver al caso inicial»: pulsarlo otra vez.
3. Comprobar: 40 invitados; en Restricciones, Conflictos 26, Uniones 10, Ubicación 2, Mesas 8.
4. «Calcular distribución inicial» → «Primera solución válida encontrada», 41 llamadas, 154 opciones, 114 podas,
   0 retrocesos, «Validación independiente: la distribución cumple todas las restricciones».

## 5. Ejecutar el caso Cristina

Requiere haber calculado la distribución inicial con la estrategia **Optimizada** (paso 4).

1. `/simulador` → «Llega Cristina». Se abre el formulario ya relleno con sus reglas.
2. «Agregar a la boda».
3. «Reorganizar con mínimos cambios».
4. Resultado esperado:
   - «Solución óptima demostrada. Distribución válida con el mínimo de movimientos demostrado: 1.»;
   - 42 llamadas, 328 opciones, 41 asignaciones, 287 podas, 41 retrocesos;
   - podas: capacidad 90, incompatibilidad 9, vecindad 6, unión 67, ubicación 6, costo 109;
   - «Primer intento»: las 8 mesas rechazadas, cada una con su motivo.
5. `/resultados`: Viviana cambia de la mesa 6 a la 7; Cristina es nueva, en la 6.
6. `/salon` → «Sentar según el motor».

## 6. Ejecutar un caso personalizado

Ejemplo verificado por la auditoría automática del cierre (`tools/auditar-cierre.mjs`):

1. Partir del estado **después del caso Cristina** (paso 5 terminado: 41 invitados). Así se hizo en la auditoría; desde
   la boda inicial sin Cristina el resultado sería otro.
2. «Agregar invitado» y rellenar: Nombre «Leonor del Arrayán»; Parentesco «Amiga de la familia».
3. «Agregar conflicto»: con Roberto, gravedad **grave**. «Agregar conflicto»: con Patricia, gravedad **normal**.
4. «Agregar unión»: con Alejandra.
5. «Agregar regla»: evitar la zona «Cerca de los novios».
6. «Agregar a la boda» → «Reorganizar con mínimos cambios».
7. Resultado registrado (42 invitados): «Solución óptima demostrada», 1 movimiento, 43 llamadas, 42 retrocesos,
   validación correcta. Leonor se sienta en la mesa 6, con Alejandra, y **Verónica** pasa de la mesa 6 a la 7.

Este resultado también muestra que el motor fija el **número** mínimo de movimientos, no a la persona: esta vez se
mueve Verónica, porque Viviana ya no estaba en la mesa 6.

Con datos inventados por el profesor el resultado será otro. Lo que hay que leer siempre: el «Primer intento», el número
de movimientos, si dice «óptima demostrada» y el desglose de podas.

## 7. Ejecutar un caso sin solución

**Opción A: faltan puestos** (comprobada el 4 de diciembre):

1. «Volver al caso inicial» (dos clics).
2. Restricciones → pestaña «Mesas» → poner **4** en la capacidad de las 8 mesas.
3. «Calcular distribución inicial».
4. Resultado: «Ni el algoritmo pudo con esta familia: no existe distribución válida. Demostrado sin buscar…»,
   0 llamadas recursivas, `CAPACIDAD_INSUFICIENTE`: «Hay 40 invitados y solo 32 puestos.»
5. «Volver al caso inicial» para dejarlo como estaba.

**Opción B: unión contradictoria** (verificada por la auditoría del cierre): en Restricciones › Uniones, unir a dos
personas que tienen un conflicto (por ejemplo, Roberto y Patricia). La interfaz avisa de la contradicción y el motor
responde `UNION_CONTRADICTORIA`, demostrado sin buscar.

**Opción C: sin solución tras recorrer el árbol** (no la detecta el análisis previo): usar la prueba de escritorio 2
con el guion de emergencia, `-Caso sinsol` (documento 12).

## 8. Apagar

- Si se usó `iniciar.ps1` sin `-SoloApi`: Ctrl + C en la ventana de Angular detiene las dos cosas.
- Si se usó `-SoloApi`: la API sigue en segundo plano. Se detiene con:

```powershell
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object { $_.CommandLine -like '*api-1.0.0.jar*' } | ForEach-Object { Stop-Process -Id $_.ProcessId }
```

## Problemas frecuentes

| Síntoma | Solución |
|---|---|
| «El puerto 8080 ya está ocupado» | Ya hay una API encendida (sirve) o hay que apagarla con el comando del paso 8 |
| «Motor Java no disponible» | Encender la API (paso 1) y pulsar «Comprobar» |
| Datos raros tras muchas pruebas | «Volver al caso inicial» (dos clics) |
| Las cifras de Cristina no coinciden | Se calculó la inicial con la estrategia «Básica». Volver a «Optimizada» y recalcular (paso 4) |
| «Se alcanzó el límite…» | No significa que no haya solución: subir los límites en «Límites de la búsqueda» |
| `npm start` falla | Usar `-Produccion` (paso 2) o pasar al documento 12 |
