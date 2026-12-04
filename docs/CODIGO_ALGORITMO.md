# Código del algoritmo, línea por línea

El código se copió del fuente con un script el 2026-12-04, con los números de línea reales de cada archivo. Si el
fuente cambia, los números dejan de coincidir: la referencia es siempre el archivo en `backend/motor/src/main/java/co/hastaquelamesa/motor/`.

- **Versión sencilla** (`BacktrackingBasico`): la que se explica a mano. Orden natural, primera solución.
- **Versión definitiva** (`MotorBacktracking` + `Restricciones`): la que usa la aplicación.

Las dos tienen el mismo esqueleto: caso base → ciclo de opciones → validación → asignación → llamada recursiva →
deshacer.

## 1. Versión sencilla

### `BacktrackingBasico.backtracking` (`BacktrackingBasico.java`, líneas 39–67)

```java
 39      private boolean backtracking(int pos) {
 40          nodos++;
 41          profundidadMaxima = Math.max(profundidadMaxima, pos);
 42          if (maxNodos > 0 && nodos > maxNodos) {
 43              limiteAlcanzado = true;
 44              return false;
 45          }
 46          if (pos == sol.length) {                       // caso base
 47              return true;
 48          }
 49          for (int mesa = 0; mesa < ocupacion.length; mesa++) {   // opciones
 50              opciones++;
 51              if (esValida(pos, mesa)) {                 // restricciones
 52                  sol[pos] = mesa;                       // elegir
 53                  ocupacion[mesa]++;
 54                  asignaciones++;
 55                  if (backtracking(pos + 1)) {           // llamada recursiva
 56                      return true;
 57                  }
 58                  ocupacion[mesa]--;                     // deshacer
 59                  sol[pos] = -1;
 60                  retrocesos++;
 61                  if (limiteAlcanzado) return false;
 62              } else {
 63                  podas++;                               // poda
 64              }
 65          }
 66          return false;
 67      }
```

| Líneas | Qué hace | Concepto |
|---|---|---|
| 40–41 | Cuenta el nodo y la profundidad | Métricas |
| 42–45 | Si se superó `maxNodos`, marca el límite y sale **sin** afirmar que no hay solución | Límite de ejecución |
| 46–48 | `pos == sol.length`: todos tienen mesa | Caso base |
| 49 | Recorre las mesas | Ciclo de opciones |
| 51 | Comprueba las restricciones antes de bajar | Validación |
| 52–54 | Escribe la decisión en `sol` y actualiza `ocupacion` | Asignación |
| 55–57 | Baja un nivel; si encontró solución, la propaga | Recursividad |
| 58–60 | Restaura `ocupacion` y `sol` en orden inverso | Retroceso y restauración del estado |
| 61 | Si se alcanzó el límite abajo, deja de probar mesas | Límite |
| 62–64 | La mesa no es válida: no se baja por esa rama | Poda |
| 66 | Ninguna mesa sirvió | Retroceso al nivel anterior |

### `BacktrackingBasico.esValida` (`BacktrackingBasico.java`, líneas 69–79)

```java
 69      private boolean esValida(int pos, int mesa) {
 70          if (ocupacion[mesa] >= p.capacidad[mesa]) return false;          // capacidad
 71          if (!p.permitida[pos][mesa]) return false;                      // ubicación
 72          for (int otro = 0; otro < pos; otro++) {                        // ya sentados
 73              int c = p.conflictos[pos][otro];
 74              if (c > 0 && sol[otro] == mesa) return false;               // incompatibilidad
 75              if (c == 2 && p.mesasVecinas[mesa][sol[otro]]) return false; // conflicto grave en mesa vecina
 76              if (p.juntos[pos][otro] && sol[otro] != mesa) return false;  // unión obligatoria
 77          }
 78          return true;
 79      }
```

`pos` es a la vez la casilla y el invitado, porque el orden es el natural. Solo mira a los ya sentados (`0..pos-1`): es
una validación **parcial**.

## 2. Versión definitiva

### `MotorBacktracking.backtracking` (`MotorBacktracking.java`, líneas 116–209)

```java
116      private boolean backtracking(int pos, long padre) {
117          long nodo = siguienteNodo++;
118          met.llamadasRecursivas++;
119          met.profundidadMaxima = Math.max(met.profundidadMaxima, pos);
120          if (debeDetener()) {
121              detenido = true;
122              return true;
123          }
124  
125          // ---------------- CASO BASE: todos los invitados tienen mesa ----------------
126          if (pos == p.n) {
127              met.soluciones++;
128              if (costo < mejorCosto) {
129                  mejorCosto = costo;
130                  mejor = mesaDe.clone();             // copia: no una referencia mutable
131                  met.mejorCosto = costo;
132                  emitir(op.minimizarMovimientos() ? TipoEvento.MEJOR_SOLUCION_ENCONTRADA : TipoEvento.SOLUCION_ENCONTRADA,
133                          pos, -1, -1, pos, nodo, padre, null,
134                          op.minimizarMovimientos() ? "Nueva mejor solución con " + costo + " movimiento(s)." : "Caso base: todos los invitados tienen mesa.",
135                          "MotorBacktracking.backtracking › caso base", true);
136              }
137              return !op.minimizarMovimientos();
138          }
139  
140          // ---------------- PODA POR COSTO (cota inferior) ----------------
141          if (op.minimizarMovimientos() && mejor != null) {
142              int cota = costo + movimientosInevitables(pos);
143              if (cota >= mejorCosto) {
144                  met.contarPoda(Restriccion.COSTO);
145                  emitir(TipoEvento.PODA, pos, -1, -1, pos, nodo, padre, Restriccion.COSTO,
146                          "Esta rama necesita al menos " + cota + " movimiento(s) y ya se conoce una solución con " + mejorCosto + ".",
147                          "MotorBacktracking.backtracking › poda por costo", false);
148                  return false;
149              }
150          }
151  
152          int g = orden[pos];
153          emitir(TipoEvento.INVITADO_SELECCIONADO, pos, g, -1, pos, nodo, padre, null,
154                  "Se decide la mesa de " + p.nombre[g] + " (pos = " + pos + ").", "MotorBacktracking.backtracking", false);
155  
156          // ---------------- CICLO DE OPCIONES: cada mesa ----------------
157          for (int k = 0; k < p.m; k++) {
158              int mesa = mesaCandidata(g, k);
159              met.opcionesEvaluadas++;
160              emitir(TipoEvento.MESA_EVALUADA, pos, g, mesa, pos, nodo, padre, null,
161                      "¿Puede " + p.nombre[g] + " sentarse en la mesa " + p.numeroMesa[mesa] + "?", "MotorBacktracking.backtracking › for", false);
162  
163              // VALIDACIÓN antes de la llamada recursiva
164              Rechazo rechazo = restricciones.esValida(g, mesa, mesaDe, ocupacion, sinMesa);
165              int costoOpcion = costoDe(g, mesa);
166              if (rechazo == null && op.minimizarMovimientos() && mejor != null && costo + costoOpcion >= mejorCosto)
167                  rechazo = new Rechazo(Restriccion.COSTO, -1, "Moverlo alcanzaría " + (costo + costoOpcion) + " movimiento(s); la mejor solución conocida tiene " + mejorCosto + ".");
168              if (rechazo != null) {
169                  met.contarPoda(rechazo.restriccion());
170                  emitir(TipoEvento.PODA, pos, g, mesa, pos, nodo, padre, rechazo.restriccion(), rechazo.detalle(),
171                          "Restricciones.esValida", false);
172                  continue;
173              }
174  
175              // ELEGIR
176              sol[pos] = mesa;
177              mesaDe[g] = mesa;
178              ocupacion[mesa]++;
179              sinMesa[p.componente[g]]--;
180              costo += costoOpcion;
181              met.asignaciones++;
182              emitir(TipoEvento.ASIGNACION_VALIDA, pos, g, mesa, pos, nodo, padre, null,
183                      p.nombre[g] + " se sienta (provisionalmente) en la mesa " + p.numeroMesa[mesa] + ".", "MotorBacktracking.backtracking › elegir", true);
184  
185              // LLAMADA RECURSIVA
186              emitir(TipoEvento.LLAMADA_RECURSIVA, pos + 1, -1, -1, pos + 1, nodo, padre, null,
187                      "backtracking(pos = " + (pos + 1) + ")", "MotorBacktracking.backtracking › llamada recursiva", false);
188              if (backtracking(pos + 1, nodo)) {
189                  emitir(TipoEvento.RETORNO, pos, g, mesa, pos, nodo, padre, null, "La llamada devolvió true: se propaga hacia arriba.",
190                          "MotorBacktracking.backtracking › return true", false);
191                  return true;
192              }
193  
194              // DESHACER (retroceso)
195              costo -= costoOpcion;
196              sinMesa[p.componente[g]]++;
197              ocupacion[mesa]--;
198              mesaDe[g] = -1;
199              sol[pos] = -1;
200              met.retrocesos++;
201              emitir(TipoEvento.DESHACER_ASIGNACION, pos, g, mesa, pos, nodo, padre, null,
202                      "Se deshace: " + p.nombre[g] + " deja la mesa " + p.numeroMesa[mesa] + ".", "MotorBacktracking.backtracking › deshacer", true);
203          }
204  
205          // Ninguna mesa sirvió: se vuelve a la decisión anterior.
206          emitir(TipoEvento.RETROCESO, pos, g, -1, pos, nodo, padre, null,
207                  "Ninguna mesa más para " + p.nombre[g] + ": se retrocede a pos = " + (pos - 1) + ".", "MotorBacktracking.backtracking › return false", false);
208          return false;
209      }
```

| Líneas | Qué hace | Concepto |
|---|---|---|
| 117–119 | Numera el nodo del árbol y cuenta la llamada | Métricas y traza |
| 120–123 | Cancelación, nodos o tiempo agotados: detiene todo el recorrido | Límites y cancelación |
| 126–138 | Caso base. Guarda una **copia** si mejora el costo. En modo «primera solución» devuelve `true`; al minimizar devuelve `false` para seguir buscando | Caso base y optimización |
| 141–150 | Si ya hay una solución y esta rama no puede mejorarla, se corta entera | Poda por costo (cota inferior) |
| 152 | `orden[pos]` dice qué invitado se decide aquí | Orden heurístico |
| 157–158 | Ciclo de las `m` mesas; al reorganizar, la mesa anterior va primero | Ciclo de opciones |
| 164 | Validación parcial (ver `Restricciones.esValida`) | Validación |
| 165–167 | Si moverlo ya alcanza la mejor solución conocida, se rechaza | Poda por costo (opción) |
| 168–173 | Cuenta la poda por su tipo y prueba la siguiente mesa | Poda |
| 176–181 | Escribe `sol`, `mesaDe`, `ocupacion`, `sinMesa` y `costo` | Asignación |
| 188–192 | Llamada recursiva; `true` solo si hay que detenerse | Recursividad |
| 195–200 | Deshace las cinco estructuras en orden inverso | Retroceso y restauración |
| 206–208 | Ninguna mesa más: vuelve a la decisión anterior | Retroceso |

Las llamadas a `emitir` solo registran eventos de la traza. No cambian ninguna decisión.

### Auxiliares de la reorganización

```java
212      private int mesaCandidata(int g, int k) {
213          int a = anterior[g];
214          if (!op.mesaAnteriorPrimero() || a < 0) return k;
215          if (k == 0) return a;
216          int i = k - 1;
217          return i < a ? i : i + 1;
218      }
```

```java
221      private int costoDe(int g, int mesa) {
222          if (!op.minimizarMovimientos() || !estabaUbicado[g]) return 0;
223          return anterior[g] == mesa ? 0 : 1;
224      }
```

```java
231      private int movimientosInevitables(int pos) {
232          int k = 0;
233          for (int q = pos; q < p.n; q++) {
234              int h = orden[q];
235              if (!estabaUbicado[h]) continue;
236              if (anterior[h] < 0 || restricciones.esValida(h, anterior[h], mesaDe, ocupacion, sinMesa) != null) k++;
237          }
238          return k;
239      }
```

- `mesaCandidata`: con `mesaAnteriorPrimero`, la `k = 0` es la mesa anterior y el resto se recorre saltándola.
- `costoDe`: 1 si el invitado estaba sentado y cambia de mesa; 0 en otro caso.
- `movimientosInevitables`: cota inferior de los movimientos que faltan. Su fundamento está en
  `BACKTRACKING_ALGORITHM.md` §4.3.

### Límites

```java
241      private boolean debeDetener() {
242          if (cancelar.get()) {
243              porCancelacion = true;
244              return true;
245          }
246          if (op.maxNodos() > 0 && met.llamadasRecursivas > op.maxNodos()) return true;
247          return op.maxMilisegundos() > 0 && (met.llamadasRecursivas & 255) == 0
248                  && (System.nanoTime() - inicioNs) / 1_000_000 > op.maxMilisegundos();
249      }
```

El reloj solo se consulta cada 256 llamadas (`& 255`). Un límite produce `LIMITE_SIN_SOLUCION` o
`SOLUCION_SIN_OPTIMALIDAD`, nunca `SIN_SOLUCION`.

### `Restricciones.esValida` (`Restricciones.java`, líneas 33–54)

```java
 33      public Rechazo esValida(int g, int mesa, int[] mesaDe, int[] ocupacion, int[] sinMesa) {
 34          if (!p.permitida[g][mesa])
 35              return new Rechazo(Restriccion.UBICACION, -1, p.nombre[g] + " no puede ocupar la zona de la mesa " + p.numeroMesa[mesa]);
 36          if (ocupacion[mesa] >= p.capacidad[mesa])
 37              return new Rechazo(Restriccion.CAPACIDAD, -1, "La mesa " + p.numeroMesa[mesa] + " está llena");
 38          for (int h = 0; h < p.n; h++) {
 39              int t = mesaDe[h];
 40              if (t < 0 || h == g) continue;
 41              int c = p.conflictos[g][h];
 42              if (c > 0 && t == mesa)
 43                  return new Rechazo(Restriccion.INCOMPATIBILIDAD, h, "Conflicto con " + p.nombre[h] + " en la mesa " + p.numeroMesa[mesa]);
 44              if (c == 2 && p.mesasVecinas[mesa][t])
 45                  return new Rechazo(Restriccion.VECINDAD, h, "Conflicto grave con " + p.nombre[h] + ", sentado en la mesa vecina " + p.numeroMesa[t]);
 46              if (p.juntos[g][h] && t != mesa)
 47                  return new Rechazo(Restriccion.UNION, h, "Debe compartir mesa con " + p.nombre[h] + ", que está en la mesa " + p.numeroMesa[t]);
 48          }
 49          int grupo = p.componente[g];
 50          int necesarios = sinMesa[grupo];
 51          if (mesaDe[g] < 0 && ocupacion[mesa] + necesarios > p.capacidad[mesa])
 52              return new Rechazo(Restriccion.UNION, -1, "Su grupo de unión (" + necesarios + " sin mesa) no cabe en la mesa " + p.numeroMesa[mesa]);
 53          return null;
 54      }
```

| Líneas | Restricción | Tipo de poda |
|---|---|---|
| 34–35 | Zona permitida | `UBICACION` |
| 36–37 | Capacidad | `CAPACIDAD` |
| 38–40 | Recorre a los invitados que ya tienen mesa | — |
| 42–43 | Alguien ya sentado en la mesa tiene conflicto con `g` | `INCOMPATIBILIDAD` |
| 44–45 | Conflicto grave con alguien de una mesa vecina | `VECINDAD` |
| 46–47 | Un compañero de unión ya sentado está en otra mesa | `UNION` |
| 49–52 | El grupo de unión de `g` que aún no tiene mesa no cabe aquí | `UNION` (anticipada) |

Recorre a todos los invitados (O(n)) porque, con el orden heurístico, «los ya sentados» no son un prefijo de los índices.

## 3. Validación independiente

`validacion/ValidadorSolucion.java` comprueba la distribución **completa** con los ids originales y sin reutilizar
`Restricciones`. Si rechaza una solución del motor, la API responde `ERROR_INTERNO` y la interfaz no la muestra.
