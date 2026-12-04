# 12 · Demostración de emergencia

Si la interfaz gráfica falla, el motor Java se puede demostrar igual. Hay tres niveles; usen el primero que funcione.

| Nivel | Falla… | Se usa | Necesita |
|---|---|---|---|
| 1 | La interfaz (Angular) | `docs\sustentacion\demo-motor.ps1`: llama a la API y muestra las respuestas del motor | Java |
| 2 | También la API | Las pruebas de Maven, que ejecutan el motor directamente e imprimen sus cifras | Java y Maven |
| 3 | No hay computador | Pizarra: prueba de escritorio 0 y la demostración de Cristina | Nada |

Los niveles 1 y 2 se ejecutaron el 4 de diciembre de 2026 y las salidas de abajo son las reales.

---

## Nivel 1 — La API sin la interfaz

Desde la carpeta del proyecto:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\iniciar.ps1 -SoloApi
```

```powershell
powershell -ExecutionPolicy Bypass -File docs\sustentacion\demo-motor.ps1
```

El guion no modifica nada: envía datos a la API y muestra lo que responde el motor. Se puede pedir un solo caso con
`-Caso inicial`, `-Caso basico`, `-Caso cristina` o `-Caso sinsol`. Por ejemplo:

```powershell
powershell -ExecutionPolicy Bypass -File docs\sustentacion\demo-motor.ps1 -Caso cristina
```

| Caso | Qué envía | Ruta de la API |
|---|---|---|
| `inicial` | La boda de 40 invitados (`GET /api/seating/sample`), estrategia optimizada | `POST /api/seating/solve` |
| `basico` | La misma boda con `BacktrackingBasico` | `POST /api/seating/solve` |
| `cristina` | La solicitud real guardada en `docs\evidence\cierre\cristina.json` | `POST /api/seating/reorganize` |
| `sinsol` | La prueba de escritorio 2 (4 invitados, 2 mesas de 2), con las dos versiones | `POST /api/seating/solve` |

### Salida real completa

Copiada de `docs/evidence/sustentacion-2026-12-04-demo-motor.txt` (ejecución del 4 de diciembre de 2026):

```
API: ok - Java 25 · backtracking 1.0.0

=== Boda inicial (estrategia optimizada) ===
Estado:  SOLUCION_ENCONTRADA
Mensaje: Se encontró una distribución válida.
Llamadas recursivas: 41 | opciones: 154 | asignaciones: 40 | retrocesos: 0 | ms: 2
Podas: capacidad 93, incompatibilidad 7, union 5, ubicacion 4, vecindad 5, costo 0, sin clasificar 0
  Mesa 1 (6): Roberto, Marcela, Daniela, Andrés, Jorge, Sandra
  Mesa 2 (6): Camila, Teresa, Eduardo, Sofía, Isabella, Martín
  Mesa 3 (6): Nicolás, Mariana, Gloria, Alberto, Samuel, Juliana
  Mesa 4 (6): Patricia, Fernando, Mauricio, Beatriz, Óscar, Manuela
  Mesa 5 (6): Claudia, Ricardo, Lucía, Salomé, Catalina, Gabriela
  Mesa 6 (6): Felipe, Verónica, Valeria, Alejandra, Daniel, Viviana
  Mesa 7 (4): Esteban, Santiago, Carolina, Hernán
Validacion independiente: True

=== Boda inicial (version academica BacktrackingBasico) ===
Estado:  SOLUCION_ENCONTRADA
Mensaje: Se encontró una distribución válida.
Llamadas recursivas: 19885 | opciones: 158906 | asignaciones: 19884 | retrocesos: 19844 | ms: 6
Podas: capacidad 0, incompatibilidad 0, union 0, ubicacion 0, vecindad 0, costo 0, sin clasificar 139022
  Mesa 1 (6): Roberto, Marcela, Camila, Nicolás, Claudia, Sofía
  Mesa 2 (6): Teresa, Eduardo, Mauricio, Daniela, Andrés, Manuela
  Mesa 3 (6): Ricardo, Lucía, Felipe, Juliana, Valeria, Viviana
  Mesa 4 (6): Patricia, Fernando, Jorge, Sandra, Verónica, Alejandra
  Mesa 5 (6): Beatriz, Óscar, Mariana, Esteban, Santiago, Samuel
  Mesa 6 (6): Gloria, Alberto, Isabella, Martín, Carolina, Salomé
  Mesa 7 (4): Catalina, Daniel, Hernán, Gabriela
Validacion independiente: True

=== Llega Cristina (reorganizar con minimos movimientos) ===
Estado:  OPTIMO_DEMOSTRADO
Mensaje: Distribución válida con el mínimo de movimientos demostrado: 1.
Llamadas recursivas: 42 | opciones: 328 | asignaciones: 41 | retrocesos: 41 | ms: 1
Podas: capacidad 90, incompatibilidad 9, union 67, ubicacion 6, vecindad 6, costo 109, sin clasificar 0
Movimientos: 1 | optimo demostrado: True
Primer intento, Cristina sin mover a nadie:
  Mesa 1: Cristina no puede ocupar la zona de la mesa 1
  Mesa 2: Cristina no puede ocupar la zona de la mesa 2
  Mesa 3: La mesa 3 está llena
  Mesa 4: La mesa 4 está llena
  Mesa 5: La mesa 5 está llena
  Mesa 6: La mesa 6 está llena
  Mesa 7: Debe compartir mesa con Alejandra, que está en la mesa 6
  Mesa 8: Debe compartir mesa con Alejandra, que está en la mesa 6
Cambio: Viviana (CAMBIA): mesa 6 -> mesa 7
Cambio: Cristina (NUEVO): sin mesa -> mesa 6
  Mesa 1 (6): Roberto, Marcela, Daniela, Andrés, Jorge, Sandra
  Mesa 2 (6): Camila, Teresa, Eduardo, Sofía, Isabella, Martín
  Mesa 3 (6): Nicolás, Mariana, Gloria, Alberto, Samuel, Juliana
  Mesa 4 (6): Patricia, Fernando, Mauricio, Beatriz, Óscar, Manuela
  Mesa 5 (6): Claudia, Ricardo, Lucía, Salomé, Catalina, Gabriela
  Mesa 6 (6): Felipe, Verónica, Valeria, Alejandra, Daniel, Cristina
  Mesa 7 (5): Esteban, Santiago, Carolina, Viviana, Hernán
Validacion independiente: True

=== Sin solucion: prueba de escritorio 2 (version academica) ===
Estado:  SIN_SOLUCION
Mensaje: La búsqueda recorrió todo el árbol podado: no existe una distribución que cumpla todas las restricciones.
Llamadas recursivas: 9 | opciones: 18 | asignaciones: 8 | retrocesos: 8 | ms: 0
Podas: capacidad 0, incompatibilidad 0, union 0, ubicacion 0, vecindad 0, costo 0, sin clasificar 10

=== Sin solucion: el mismo caso con el motor definitivo ===
Estado:  SIN_SOLUCION
Mensaje: La búsqueda recorrió todo el árbol podado: no existe una distribución que cumpla todas las restricciones.
Llamadas recursivas: 7 | opciones: 14 | asignaciones: 6 | retrocesos: 6 | ms: 0
Podas: capacidad 4, incompatibilidad 2, union 2, ubicacion 0, vecindad 0, costo 0, sin clasificar 0
```

**Qué decir:** «Esto es el motor Java respondiendo por HTTP, sin Angular. Son las mismas cifras que mostraría la
interfaz.»

---

## Nivel 2 — El motor sin la API

Las pruebas automáticas del motor ejecutan el algoritmo directamente e imprimen las cifras. Maven no está en el `PATH`
del equipo de desarrollo, así que primero se localiza el *wrapper* y se indica el JDK:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-25.0.4.1'
```

```powershell
$mvn = (Get-ChildItem "$env:USERPROFILE\.m2\wrapper\dists" -Recurse -Filter mvn.cmd | Select-Object -First 1).FullName
```

```powershell
& $mvn -f backend\pom.xml -pl motor test "-Dtest=BodaInicialTest,PruebaEscritorioTest"
```

Si en el equipo de la sustentación `mvn` sí está instalado, basta con:

```powershell
mvn -f backend\pom.xml -pl motor test "-Dtest=BodaInicialTest,PruebaEscritorioTest"
```

### Salida real (líneas relevantes de `docs/evidence/sustentacion-2026-12-04-maven-motor.log`)

```
[A optimizado] estado=SOLUCION_ENCONTRADA movimientos=-1 llamadas=41 opciones=154 asignaciones=40 podas=114 (cap=93 inc=7 uni=5 ubi=4 vec=5 costo=0) retrocesos=0 profMax=40 soluciones=1 ms=0 eventos=431/431
[D Cristina] estado=OPTIMO_DEMOSTRADO movimientos=1 llamadas=42 opciones=328 asignaciones=41 podas=287 (cap=90 inc=9 uni=67 ubi=6 vec=6 costo=109) retrocesos=41 profMax=41 soluciones=1 ms=0 eventos=823/823
[A básico] estado=SOLUCION_ENCONTRADA movimientos=-1 llamadas=19885 opciones=158906 asignaciones=19884 podas=139022 (cap=0 inc=0 uni=0 ubi=0 vec=0 costo=0) retrocesos=19844 profMax=40 soluciones=1 ms=17 eventos=0/0
[INFO] Tests run: 5, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.382 s -- in co.hastaquelamesa.motor.BodaInicialTest
[ESCRITORIO4] estado=OPTIMO_DEMOSTRADO mov=1 orden=[2, 0, 3, 1] dist={0=0, 1=1, 2=1, 3=0} llamadas=5 opciones=8 asign=4 podas=4 retro=4
[INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.028 s -- in Pruebas de escritorio (DESKTOP_TRACE.md)
[INFO] Tests run: 9, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

En la consola la tilde de «básico» puede salir mal: es un problema de codificación de la consola, no del motor. Las
podas de la básica salen en 0 por tipo porque esa versión no clasifica el motivo (las 139 022 son «sin clasificar»).

Además, la prueba 4 imprime cada evento de la traza con el prefijo `[ESCRITORIO4]`: es la prueba de escritorio 4 del
documento 05, paso a paso, salida del motor real.

**Qué decir:** «Estas pruebas ejecutan `MotorBacktracking` y `BacktrackingBasico` directamente, sin servidor. Si el
código cambiara, fallarían: los contadores de las pruebas de escritorio están fijados en la prueba.»

**Abrir el código** en cualquier editor mientras corre: `backend\motor\src\main\java\co\hastaquelamesa\motor\busqueda\MotorBacktracking.java`
(método `backtracking`, líneas 116–209).

---

## Nivel 3 — Sin computador

1. Escribir en la pizarra el método `backtracking` de la versión académica (documento 03).
2. Resolver a mano la **prueba de escritorio 0** (documento 05): 3 invitados, 2 mesas de 2, unión A–C. Tiene poda,
   retroceso, restauración y solución en 14 pasos. Resultado: `sol = [0, 1, 0]`, 5 llamadas, 2 podas, 1 retroceso.
3. Si preguntan por la optimización, la **prueba de escritorio 4** (documento 05): 1 movimiento demostrado.
4. Explicar a Cristina con el razonamiento del documento 07, sección 4, que no necesita el computador:
   Alejandra sigue en la mesa 6, que está llena; Cristina debe ir con ella; por tanto 0 movimientos es imposible, y con
   1 (Viviana a la mesa 7) sí se puede.
5. Decir con claridad que las cifras grandes (41, 19 885, 42…) son de las ejecuciones guardadas en `docs/evidence/`.

---

## Si falla la interfaz pero la API funciona, sin el guion

Las mismas comprobaciones, a mano:

```powershell
Invoke-RestMethod http://127.0.0.1:8080/api/health
```

```powershell
$boda = Invoke-RestMethod http://127.0.0.1:8080/api/seating/sample
```

```powershell
$r = Invoke-RestMethod http://127.0.0.1:8080/api/seating/solve -Method Post -ContentType 'application/json' -Body (@{ configuracion = $boda } | ConvertTo-Json -Depth 20)
```

```powershell
$r.estado; $r.metricas
```

En Windows PowerShell 5.1 las tildes de los nombres pueden salir mal en esta forma manual; el guion `demo-motor.ps1`
ya lo corrige.
