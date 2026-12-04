# 04 · El código Java explicado

Todo el código de este documento se **copió automáticamente** de los archivos fuente, con sus números de línea reales
(el número a la izquierda de cada línea). No hay pseudocódigo. Ruta base de los archivos:
`backend/motor/src/main/java/co/hastaquelamesa/motor/`.

## 1. Dónde está cada parte

| Parte del algoritmo | Versión académica (`busqueda/BacktrackingBasico.java`) | Versión definitiva (`busqueda/MotorBacktracking.java` y otros) |
|---|---|---|
| Algoritmo de backtracking | `backtracking`, líneas 39–67 | `backtracking`, líneas 116–209 |
| Caso base | 46–48 | 126–138 |
| Ciclo de opciones | 49 | 157–158 (`for` + `mesaCandidata`) |
| Validación de restricciones | `esValida`, 69–79 (llamada en la 51) | `busqueda/Restricciones.java`, `esValida`, 33–54 (llamada en la 164) |
| Llamada recursiva | 55 | 188 |
| Poda | 62–64 | 141–150 (por costo, en el nodo) y 166–173 (por restricción o por costo, en la opción) |
| Retroceso | 58–61 y `return false` en la 66 | 194–202 y `return false` en la 208 |
| Restauración del estado | 58–59 | 195–199 |
| Optimización de movimientos | — (no existe) | `costoDe` 221–224, `mesaCandidata` 212–218, `movimientosInevitables` 231–239, guardar la mejor 128–136; orden: `busqueda/OrdenBusqueda.java` 29–45 |
| Validación de la solución | — | `validacion/ValidadorSolucion.java`, `validar`, 25–81; se aplica en `aplicacion/ServicioDistribucion.java`, líneas 152 y 172–175 |

Archivo principal del motor: **`busqueda/MotorBacktracking.java`**. Sus dependencias de validación:
`busqueda/Restricciones.java` (validación parcial durante la búsqueda), `problema/Problema.java` (las matrices),
`problema/ConstructorProblema.java` (construye `Problema` y hace el análisis previo) y `validacion/ValidadorSolucion.java`
(validación independiente de la solución final).

---

## 2. Versión académica: `BacktrackingBasico.java`

Es la versión para la pizarra: los invitados se deciden en orden (0, 1, 2…), las mesas se prueban en orden y se detiene
en la primera solución. La aplicación la conserva como estrategia «Básica» para comparar.

### 2.1 Estado y constructor

`busqueda/BacktrackingBasico.java`, líneas 13–37:

```java
13  public final class BacktrackingBasico {
14      private final Problema p;
15      private final int[] sol;        // sol[pos] = mesa del invitado pos (-1 = sin asignar)
16      private final int[] ocupacion;  // ocupacion[mesa] = puestos usados
17      private final long maxNodos;
18      public long nodos;
19      public long opciones;
20      public long asignaciones;
21      public int profundidadMaxima;
22      public long podas;
23      public long retrocesos;
24      public boolean limiteAlcanzado;
25  
26      public BacktrackingBasico(Problema p, long maxNodos) {
27          this.p = p;
28          this.sol = new int[p.n];
29          this.ocupacion = new int[p.m];
30          this.maxNodos = maxNodos;
31          Arrays.fill(sol, -1);
32      }
33  
34      /** @return sol[] (mesa por índice de invitado) o null si no hay solución o se alcanzó el límite. */
35      public int[] resolver() {
36          return backtracking(0) ? sol.clone() : null;
37      }
```

| Línea | Qué hace |
|---|---|
| 14 | `p` tiene todos los datos del problema (matrices y capacidades) |
| 15 | `sol[pos]` = mesa del invitado `pos`; −1 si aún no tiene |
| 16 | `ocupacion[mesa]` = puestos usados en esa mesa |
| 17 | Límite de llamadas (0 = sin límite) |
| 18–24 | Contadores públicos para medir: llamadas, opciones, asignaciones, profundidad, podas, retrocesos y si se alcanzó el límite |
| 28–29 | Crea los arreglos: `n` casillas para `sol`, `m` para `ocupacion` (empiezan en 0) |
| 31 | Llena `sol` con −1: nadie tiene mesa |
| 35–37 | `resolver()` arranca en `pos = 0`. Si hay solución devuelve una **copia** de `sol`; si no, `null` |

### 2.2 El método recursivo

`busqueda/BacktrackingBasico.java`, líneas 39–67:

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

| Línea | Instrucción | Explicación |
|---|---|---|
| 39 | `backtracking(int pos)` | Decide la mesa del invitado `pos`. Devuelve `true` si a partir de aquí se completa una solución |
| 40 | `nodos++` | Cuenta una llamada (un nodo del árbol) |
| 41 | `profundidadMaxima = …` | Guarda el nivel más profundo alcanzado (solo para medir) |
| 42–45 | límite | Si se superó el límite de nodos, marca `limiteAlcanzado` y devuelve `false`. **No** significa «sin solución» |
| 46–48 | **caso base** | `pos == sol.length`: todos tienen mesa → `true` |
| 49 | **ciclo de opciones** | Prueba las mesas 0, 1, …, m−1 |
| 50 | `opciones++` | Cuenta una mesa evaluada |
| 51 | **restricciones** | Pregunta a `esValida` si el invitado `pos` puede ir a esa mesa |
| 52 | **elegir** | Anota la mesa en `sol[pos]` |
| 53 | | Ocupa un puesto de la mesa |
| 54 | | Cuenta una asignación |
| 55 | **llamada recursiva** | Pasa al siguiente invitado |
| 56 | | Si la llamada encontró solución, devuelve `true` **sin deshacer** (la solución debe quedar en `sol`) |
| 58 | **deshacer** | Libera el puesto. Es lo contrario de la línea 53 |
| 59 | | Borra la mesa del invitado. Es lo contrario de la línea 52 |
| 60 | `retrocesos++` | Cuenta un retroceso |
| 61 | | Si se cortó por límite, no sigue probando mesas |
| 62–63 | **poda** | La mesa no era válida: cuenta una poda; el `for` sigue con la siguiente mesa |
| 66 | `return false` | Ninguna mesa sirvió: el invitado anterior tendrá que cambiar |

**Orden de la restauración.** Se deshace en orden inverso al de elegir: primero `ocupacion` (53 ↔ 58) y luego `sol`
(52 ↔ 59). Así el estado queda exactamente como estaba antes de elegir.

### 2.3 Las restricciones de la versión académica

`busqueda/BacktrackingBasico.java`, líneas 69–79:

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

| Línea | Restricción | Explicación |
|---|---|---|
| 70 | Capacidad | Si la mesa ya está llena, no cabe |
| 71 | Ubicación | Si la zona de la mesa no está permitida para el invitado (`permitida`), no puede |
| 72 | | Recorre solo a los invitados **ya sentados**: los de posición 0 … pos−1 |
| 73 | | Lee el tipo de conflicto entre los dos: 0, 1 (normal) o 2 (grave) |
| 74 | Incompatibilidad | Si hay conflicto (normal o grave) y el otro está en esta mesa → no |
| 75 | Conflicto grave | Si el conflicto es grave y el otro está en una mesa **vecina** → no |
| 76 | Unión | Si deben ir juntos y el otro está en **otra** mesa → no |
| 78 | | Pasó todas las comprobaciones → la mesa es válida |

Si el compañero de unión todavía no tiene mesa, la línea 76 no lo rechaza: se comprobará cuando le toque a él.

---

## 3. Versión definitiva: `MotorBacktracking.java`

Es la que usa la aplicación. Tiene **el mismo esqueleto** (caso base, `for`, validar, elegir, llamar, deshacer), y
añade:

- un **orden de búsqueda** inteligente (`orden[pos]`);
- una validación más informada (`Restricciones.esValida`, con «unión anticipada»);
- el modo **mínimos movimientos** (ramificación y poda) para reorganizar;
- límites de tiempo, nodos y cancelación;
- la **traza**: cada decisión se guarda como un evento para mostrarla en la interfaz.

Las líneas `emitir(...)` solo registran eventos de la traza; no cambian la búsqueda. Al estudiar, se pueden saltar.

### 3.1 El estado

`busqueda/MotorBacktracking.java`, líneas 37–47:

```java
37      private final int[] orden;      // orden[pos] = índice de invitado
38      private final int[] sol;        // sol[pos]   = índice de mesa, -1 sin asignar
39      private final int[] mesaDe;     // mesaDe[g]  = índice de mesa del invitado g, -1 sin asignar
40      private final int[] ocupacion;  // ocupacion[t] = puestos usados en la mesa t
41      private final int[] sinMesa;    // sinMesa[c] = miembros del grupo de unión c aún sin mesa
42      private final int[] anterior;   // anterior[g] = mesa anterior (-1 si no tenía o ya no existe)
43      private final boolean[] estabaUbicado; // tenía mesa en la distribución anterior
44  
45      private int costo;
46      private int[] mejor;
47      private int mejorCosto = INFINITO;
```

| Línea | Qué guarda |
|---|---|
| 37 | `orden[pos]`: qué invitado se decide en la posición `pos` |
| 38 | `sol[pos]`: mesa elegida en esa posición |
| 39 | `mesaDe[g]`: mesa del invitado `g` (para consultarla en O(1)) |
| 40 | `ocupacion[t]`: puestos usados |
| 41 | `sinMesa[c]`: miembros del grupo de unión `c` que aún no tienen mesa |
| 42 | `anterior[g]`: mesa que tenía antes de reorganizar |
| 43 | `estabaUbicado[g]`: si tenía mesa antes |
| 45 | `costo`: movimientos acumulados en la rama actual |
| 46–47 | `mejor` y `mejorCosto`: la mejor solución conocida (copia) y su costo; empieza en «infinito» |

### 3.2 Inicio de la búsqueda

`busqueda/MotorBacktracking.java`, líneas 84–110:

```java
 84      public ResultadoBusqueda buscar() {
 85          inicioNs = System.nanoTime();
 86          emitir(TipoEvento.SEARCH_STARTED, -1, -1, -1, 0, -1, -1, null,
 87                  "Inicia la búsqueda: " + p.n + " invitados, " + p.m + " mesas" + (op.minimizarMovimientos() ? ", minimizando movimientos." : "."),
 88                  "MotorBacktracking.buscar", false);
 89          backtracking(0, -1);
 90          met.milisegundos = (System.nanoTime() - inicioNs) / 1_000_000;
 91  
 92          EstadoBusqueda estado;
 93          if (porCancelacion) {
 94              estado = EstadoBusqueda.CANCELADO;
 95              emitir(TipoEvento.SEARCH_CANCELLED, -1, -1, -1, 0, -1, -1, null, "Búsqueda cancelada.", "MotorBacktracking.debeDetener", false);
 96          } else if (detenido) {
 97              estado = mejor != null ? EstadoBusqueda.SOLUCION_SIN_OPTIMALIDAD : EstadoBusqueda.LIMITE_SIN_SOLUCION;
 98              emitir(TipoEvento.LIMIT_REACHED, -1, -1, -1, 0, -1, -1, null,
 99                      mejor != null ? "Límite alcanzado: hay solución válida, pero su optimalidad no quedó demostrada."
100                                    : "Límite alcanzado sin conocer una solución. Esto NO demuestra que no exista.",
101                      "MotorBacktracking.debeDetener", false);
102          } else if (mejor == null) {
103              estado = EstadoBusqueda.SIN_SOLUCION;
104          } else {
105              estado = op.minimizarMovimientos() ? EstadoBusqueda.OPTIMO_DEMOSTRADO : EstadoBusqueda.SOLUCION_ENCONTRADA;
106          }
107          emitir(TipoEvento.SEARCH_FINISHED, -1, -1, -1, 0, -1, -1, null, "Fin de la búsqueda: " + estado + ".", "MotorBacktracking.buscar", false);
108          return new ResultadoBusqueda(estado, mejor == null ? null : mejor.clone(), mejor == null ? -1 : mejorCosto,
109                  orden.clone(), met, List.copyOf(eventos), eventosTotales);
110      }
```

| Línea | Qué hace |
|---|---|
| 89 | Arranca la recursión en `pos = 0` (el `-1` es el número del nodo padre, para la traza) |
| 93–106 | Traduce el final a un estado: `CANCELADO`; límite con o sin solución (`SOLUCION_SIN_OPTIMALIDAD` / `LIMITE_SIN_SOLUCION`); `SIN_SOLUCION` si recorrió todo sin encontrar nada; si no, `OPTIMO_DEMOSTRADO` (reorganización) o `SOLUCION_ENCONTRADA` |
| 108–109 | Devuelve el resultado con una **copia** de la mejor solución, el orden, las métricas y los eventos |

### 3.3 El método recursivo, bloque por bloque

#### Entrada y límites

`busqueda/MotorBacktracking.java`, líneas 116–123:

```java
116      private boolean backtracking(int pos, long padre) {
117          long nodo = siguienteNodo++;
118          met.llamadasRecursivas++;
119          met.profundidadMaxima = Math.max(met.profundidadMaxima, pos);
120          if (debeDetener()) {
121              detenido = true;
122              return true;
123          }
```

| Línea | Qué hace |
|---|---|
| 116 | `pos` = nivel del árbol; `padre` = número del nodo padre (solo para dibujar el árbol) |
| 117–119 | Numera el nodo y cuenta la llamada y la profundidad |
| 120–123 | Si hay cancelación o se pasó un límite, marca `detenido` y devuelve `true` para cortar **toda** la búsqueda |

#### Caso base

`busqueda/MotorBacktracking.java`, líneas 125–138:

```java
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
```

| Línea | Qué hace |
|---|---|
| 126 | **Caso base**: todos los invitados tienen mesa |
| 127 | Cuenta una solución completa |
| 128 | Si esta solución mueve a menos personas que la mejor conocida… |
| 129–131 | …la guarda como la mejor: **copia** de `mesaDe` (`clone()`), no una referencia |
| 137 | Primera solución: devuelve `true` (se detiene). Mínimos movimientos: devuelve `false` para **seguir buscando** y demostrar que no hay otra mejor |

#### Poda por costo en el nodo (solo al reorganizar)

`busqueda/MotorBacktracking.java`, líneas 140–150:

```java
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
```

| Línea | Qué hace |
|---|---|
| 141 | Solo si se minimizan movimientos y ya se conoce una solución |
| 142 | `cota` = movimientos ya hechos + movimientos que **seguro** habrá que hacer (ver 3.6) |
| 143 | Si ni en el mejor caso se puede mejorar la mejor solución conocida… |
| 144–148 | …poda toda la rama (`return false`) sin explorarla |

#### Ciclo de opciones, validación y poda en la opción

`busqueda/MotorBacktracking.java`, líneas 152–173:

```java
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
```

| Línea | Qué hace |
|---|---|
| 152 | `g` = el invitado que se decide en esta posición, según el orden de búsqueda |
| 157 | **Ciclo de opciones**: `k` recorre las `m` mesas |
| 158 | `mesaCandidata` decide qué mesa toca en el intento `k` (al reorganizar, la mesa anterior va primero) |
| 159 | Cuenta una opción evaluada |
| 164 | **Validación** antes de la llamada recursiva. Devuelve `null` si es válida o un `Rechazo` con la restricción y el motivo |
| 165 | Costo de esta opción: 1 si el invitado ya tenía mesa y esta es otra; 0 si no |
| 166–167 | **Poda por costo** en la opción: aunque sea válida, si sentarlo aquí ya iguala o supera a la mejor conocida, se rechaza |
| 168–173 | **Poda**: cuenta la poda por tipo de restricción y `continue` pasa a la siguiente mesa |

#### Elegir y llamada recursiva

`busqueda/MotorBacktracking.java`, líneas 175–192:

```java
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
```

| Línea | Qué hace |
|---|---|
| 176 | **Elegir**: anota la mesa en la posición `pos` |
| 177 | Anota la mesa del invitado `g` |
| 178 | Ocupa un puesto |
| 179 | Su grupo de unión tiene un miembro menos sin mesa |
| 180 | Suma el costo de la opción (0 o 1 movimiento) |
| 181 | Cuenta la asignación |
| 188 | **Llamada recursiva** con `pos + 1` |
| 189–191 | Si devolvió `true` (solución en modo primera solución, o límite / cancelación), se propaga hacia arriba |

#### Deshacer (retroceso) y fin del ciclo

`busqueda/MotorBacktracking.java`, líneas 194–209:

```java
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

| Línea | Qué hace |
|---|---|
| 195 | **Restaura** el costo (contrario de la 180) |
| 196 | Restaura `sinMesa` (contrario de la 179) |
| 197 | Libera el puesto (contrario de la 178) |
| 198 | Borra la mesa del invitado (contrario de la 177) |
| 199 | Borra la casilla de `sol` (contrario de la 176) |
| 200 | Cuenta el retroceso |
| 203 | Fin del `for`: el ciclo sigue con la siguiente mesa |
| 208 | Ninguna mesa más: `return false` y decide de nuevo el invitado anterior |

Las cinco variables se restauran en **orden inverso** al de las líneas 176–180. La prueba `RestauracionTest` comprueba
que, al terminar una búsqueda completa, todas vuelven a su valor inicial.

### 3.4 `mesaCandidata`: la mesa anterior primero

`busqueda/MotorBacktracking.java`, líneas 211–218:

```java
211      /** k-ésima mesa a probar; con mesaAnteriorPrimero, la mesa anterior va primero. */
212      private int mesaCandidata(int g, int k) {
213          int a = anterior[g];
214          if (!op.mesaAnteriorPrimero() || a < 0) return k;
215          if (k == 0) return a;
216          int i = k - 1;
217          return i < a ? i : i + 1;
218      }
```

| Línea | Qué hace |
|---|---|
| 213 | `a` = mesa anterior del invitado |
| 214 | Si no se reorganiza o no tenía mesa: la mesa `k` tal cual (0, 1, 2…) |
| 215 | Intento 0: la mesa anterior (quedarse donde estaba cuesta 0) |
| 216–217 | Los demás intentos recorren las otras mesas en orden, **saltándose** la anterior para no probarla dos veces |

Ejemplo: Viviana estaba en la mesa 6 (`a = 5`). Orden de prueba: 6, 1, 2, 3, 4, 5, 7, 8.

### 3.5 `costoDe`: qué es un movimiento

`busqueda/MotorBacktracking.java`, líneas 220–224:

```java
220      /** 1 si sentar a g en mesa cuenta como movimiento respecto a la distribución anterior. */
221      private int costoDe(int g, int mesa) {
222          if (!op.minimizarMovimientos() || !estabaUbicado[g]) return 0;
223          return anterior[g] == mesa ? 0 : 1;
224      }
```

| Línea | Qué hace |
|---|---|
| 222 | Si no se minimizan movimientos, o el invitado es nuevo, no cuesta nada |
| 223 | Si vuelve a su mesa anterior cuesta 0; si va a otra, 1 |

### 3.6 `movimientosInevitables`: la cota inferior

`busqueda/MotorBacktracking.java`, líneas 226–239:

```java
226      /**
227       * Cota inferior válida: invitados aún sin decidir que estaban ubicados y
228       * cuya mesa anterior ya NO es posible con la asignación parcial actual
229       * (o dejó de existir). Necesariamente se moverán en cualquier completación.
230       */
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

| Línea | Qué hace |
|---|---|
| 233 | Recorre a los invitados que **faltan** por decidir |
| 235 | Los nuevos no cuentan |
| 236 | Si su mesa anterior ya no existe, o ya **no** es válida con lo que hay sentado, seguro que se moverá: suma 1 |

Por qué es segura: si su mesa anterior ya no es válida ahora, tampoco lo será más abajo en la rama, porque al bajar
solo se sienta a más gente (la mesa se llena más, aparecen más conflictos). El documento 08 lo explica.

### 3.7 `debeDetener`: límites y cancelación

`busqueda/MotorBacktracking.java`, líneas 241–249:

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

| Línea | Qué hace |
|---|---|
| 242–245 | Si el usuario pulsó «Cancelar búsqueda», se detiene |
| 246 | Si se pasó el número máximo de nodos, se detiene |
| 247–248 | El tiempo solo se mira cada 256 llamadas (`& 255`), para no leer el reloj en cada nodo |

---

## 4. La validación parcial: `Restricciones.esValida`

`busqueda/Restricciones.java`, líneas 33–54:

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

| Línea | Restricción | Explicación |
|---|---|---|
| 34–35 | Ubicación | La zona de la mesa no está permitida para `g` |
| 36–37 | Capacidad | La mesa está llena |
| 38–40 | | Recorre a todos los invitados; salta a los que no tienen mesa y a `g` mismo |
| 41 | | Tipo de conflicto entre `g` y `h` |
| 42–43 | Incompatibilidad | Hay conflicto y `h` está en esta mesa |
| 44–45 | Vecindad | Conflicto grave y `h` está en una mesa vecina |
| 46–47 | Unión | Deben ir juntos y `h` está en otra mesa |
| 49–50 | | `necesarios` = miembros del grupo de `g` (incluido `g`) que aún no tienen mesa |
| 51–52 | **Unión anticipada** | Si todo el grupo pendiente no cabe en esta mesa, se rechaza **ya**, sin esperar a sentar a los demás |
| 53 | | Válida |

**Diferencias con la versión académica:**
- comprueba la zona antes que la capacidad (el resultado es el mismo; cambia solo el motivo que se informa);
- recorre a todos los invitados mirando `mesaDe`, porque con el orden heurístico los ya sentados no son «los de
  posición menor»;
- añade la **unión anticipada** (líneas 49–52), que la versión académica no tiene;
- devuelve el **motivo** (`Rechazo`), que la interfaz muestra en la traza.

---

## 5. El orden de búsqueda: `OrdenBusqueda.heuristico`

`busqueda/OrdenBusqueda.java`, líneas 29–45:

```java
29      public static int[] heuristico(Problema p) {
30          List<int[]> grupos = new ArrayList<>(List.of(p.miembros));
31          Comparator<int[]> cmp = Comparator
32                  .comparingInt((int[] gr) -> permitidasGrupo(p, gr))
33                  .thenComparingInt(gr -> -gr.length)
34                  .thenComparingInt(gr -> -conflictosGrupo(p, gr))
35                  .thenComparingInt(gr -> gr[0]);
36          grupos.sort(cmp);
37          int[] o = new int[p.n];
38          int k = 0;
39          for (int[] gr : grupos) {
40              int[] copia = gr.clone();
41              java.util.Arrays.sort(copia);
42              for (int g : copia) o[k++] = g;
43          }
44          return o;
45      }
```

| Línea | Qué hace |
|---|---|
| 30 | Toma los grupos de unión (una persona sola es un grupo de 1) |
| 32 | Primero, los grupos con **menos mesas permitidas** |
| 33 | Luego, los grupos **más grandes** |
| 34 | Luego, los que tienen **más conflictos** |
| 35 | Desempate: el índice más bajo |
| 39–43 | Pone a los miembros de cada grupo **seguidos**: en cuanto se sienta el primero, los demás solo tienen una mesa posible |

El orden **no cambia** qué soluciones existen; solo cambia por dónde se recorre el árbol. Los fallos aparecen arriba,
donde una poda elimina más ramas.

---

## 6. Las dos configuraciones del motor: `Opciones`

`busqueda/Opciones.java`, líneas 13–22:

```java
13  public record Opciones(boolean ordenHeuristico, boolean minimizarMovimientos, boolean mesaAnteriorPrimero,
14                         long maxMilisegundos, long maxNodos, int maxEventos) {
15  
16      public static Opciones solucionInicial() {
17          return new Opciones(true, false, false, 10_000, 20_000_000, 3_000);
18      }
19  
20      public static Opciones reorganizacion() {
21          return new Opciones(true, true, true, 15_000, 30_000_000, 3_000);
22      }
```

| Modo | Orden heurístico | Minimizar movimientos | Mesa anterior primero | Tiempo | Nodos | Eventos |
|---|---|---|---|---|---|---|
| `solucionInicial()` | sí | no | no | 10 s | 20 000 000 | 3 000 |
| `reorganizacion()` | sí | sí | sí | 15 s | 30 000 000 | 3 000 |

---

## 7. La validación de la solución: `ValidadorSolucion`

Es una comprobación **independiente**: no usa ni `Problema` ni `Restricciones`, sino la configuración original con ids.
Si el motor tuviera un error, el validador lo detectaría.

`validacion/ValidadorSolucion.java`, líneas 25–81:

```java
25      public static Informe validar(Configuracion cfg, Map<Integer, Integer> distribucion, boolean exigirCompleta) {
26          List<Violacion> v = new ArrayList<>();
27          Map<Integer, Invitado> invitados = new HashMap<>();
28          cfg.invitados().forEach(i -> invitados.put(i.id(), i));
29          Map<Integer, Mesa> mesas = new HashMap<>();
30          cfg.mesas().forEach(m -> mesas.put(m.id(), m));
31  
32          for (Map.Entry<Integer, Integer> e : distribucion.entrySet()) {
33              if (!invitados.containsKey(e.getKey()))
34                  v.add(new Violacion("INTEGRIDAD", "La distribución incluye un invitado que no existe (" + e.getKey() + ").", List.of(e.getKey())));
35              if (e.getValue() == null || !mesas.containsKey(e.getValue()))
36                  v.add(new Violacion("INTEGRIDAD", "Se usa una mesa inexistente para el invitado " + e.getKey() + ".", List.of(e.getKey())));
37          }
38          boolean completa = true;
39          for (Invitado i : cfg.invitados()) {
40              if (!distribucion.containsKey(i.id())) {
41                  completa = false;
42                  if (exigirCompleta) v.add(new Violacion("INTEGRIDAD", i.nombre() + " no tiene mesa.", List.of(i.id())));
43              }
44          }
45  
46          Map<Integer, Integer> ocupacion = new HashMap<>();
47          for (Map.Entry<Integer, Integer> e : distribucion.entrySet())
48              if (invitados.containsKey(e.getKey()) && mesas.containsKey(e.getValue())) ocupacion.merge(e.getValue(), 1, Integer::sum);
49          for (Mesa m : cfg.mesas()) {
50              int o = ocupacion.getOrDefault(m.id(), 0);
51              if (o > m.capacidad())
52                  v.add(new Violacion("CAPACIDAD", "La mesa " + m.numero() + " tiene " + o + " invitados y su capacidad es " + m.capacidad() + ".", List.of()));
53          }
54  
55          for (Conflicto c : cfg.conflictos()) {
56              Integer ta = mesaValida(distribucion, mesas, c.a()), tb = mesaValida(distribucion, mesas, c.b());
57              if (ta == null || tb == null) continue;
58              String na = nombreDe(invitados, c.a()), nb = nombreDe(invitados, c.b());
59              if (ta.equals(tb))
60                  v.add(new Violacion("INCOMPATIBILIDAD", na + " y " + nb + " comparten la mesa " + mesas.get(ta).numero() + " y tienen un conflicto (" + c.motivo() + ").", List.of(c.a(), c.b())));
61              else if (c.gravedad() == Gravedad.GRAVE && sonVecinas(mesas.get(ta), mesas.get(tb)))
62                  v.add(new Violacion("VECINDAD", na + " y " + nb + " tienen un conflicto grave y ocupan mesas vecinas (" + mesas.get(ta).numero() + " y " + mesas.get(tb).numero() + ").", List.of(c.a(), c.b())));
63          }
64  
65          for (Union u : cfg.uniones()) {
66              Integer ta = mesaValida(distribucion, mesas, u.a()), tb = mesaValida(distribucion, mesas, u.b());
67              if (ta == null || tb == null) continue;
68              if (!ta.equals(tb))
69                  v.add(new Violacion(u.tipo() == TipoUnion.MENOR ? "MENOR" : "UNION",
70                          nombreDe(invitados, u.a()) + " y " + nombreDe(invitados, u.b()) + " deben compartir mesa y están separados.", List.of(u.a(), u.b())));
71          }
72  
73          for (ReglaUbicacion r : cfg.reglasUbicacion()) {
74              Integer t = mesaValida(distribucion, mesas, r.invitado());
75              if (t == null) continue;
76              boolean enZona = mesas.get(t).zona() == r.zona();
77              if ((r.modo() == ModoUbicacion.EVITAR && enZona) || (r.modo() == ModoUbicacion.SOLO && !enZona))
78                  v.add(new Violacion("UBICACION", nombreDe(invitados, r.invitado()) + " no puede ocupar la mesa " + mesas.get(t).numero() + " (" + r.motivo() + ").", List.of(r.invitado())));
79          }
80          return new Informe(v.isEmpty() && (completa || !exigirCompleta), completa, List.copyOf(v));
81      }
```

| Líneas | Qué comprueba |
|---|---|
| 32–37 | Integridad: que no aparezcan invitados ni mesas que no existen |
| 38–44 | Que todos los invitados tengan mesa |
| 46–53 | Capacidad de cada mesa |
| 55–63 | Cada conflicto: no en la misma mesa; si es grave, tampoco en mesas vecinas |
| 65–71 | Cada unión: misma mesa |
| 73–79 | Cada regla de zona (`EVITAR` o `SOLO`) |
| 80 | Es válida si no hay violaciones y está completa |

Dónde se usa (`aplicacion/ServicioDistribucion.java`):

`aplicacion/ServicioDistribucion.java`, líneas 172–175:

```java
172          if (val != null && !val.valida()) {
173              estado = EstadoResultado.ERROR_INTERNO;
174              mensaje = "La validación independiente rechazó la solución del motor. No se confirma.";
175          }
```

Si el validador rechazara la solución del motor, el estado pasa a `ERROR_INTERNO` y la interfaz **no** la confirma.

---

## 8. Cómo encaja todo: `ServicioDistribucion.reorganizar`

`aplicacion/ServicioDistribucion.java`, líneas 67–94:

```java
67      public Respuesta reorganizar(Configuracion cfg, Map<Integer, Integer> anterior, Opciones op, AtomicBoolean cancelar) {
68          ConstructorProblema.Resultado cp = ConstructorProblema.construir(cfg);
69          Map<Integer, Integer> previa = anterior == null ? Map.of() : anterior;
70          Respuesta rechazo = rechazoPrevio(cp, previa);
71          if (rechazo != null) return rechazo;
72          Problema p = cp.problema();
73  
74          // Distribución anterior restringida a los invitados que siguen presentes.
75          Map<Integer, Integer> presentes = new LinkedHashMap<>();
76          for (Invitado i : cfg.invitados()) if (previa.containsKey(i.id())) presentes.put(i.id(), previa.get(i.id()));
77          ValidadorSolucion.Informe infAnterior = ValidadorSolucion.validar(cfg, presentes, false);
78  
79          int[] ant = new int[p.n];
80          boolean[] ubicado = new boolean[p.n];
81          Arrays.fill(ant, -1);
82          for (int g = 0; g < p.n; g++) {
83              Integer mesaId = presentes.get(p.idInvitado[g]);
84              if (mesaId == null) continue;
85              ubicado[g] = true;
86              ant[g] = p.indiceMesa(mesaId); // -1 si esa mesa ya no existe: contará como movimiento
87          }
88          List<UbicacionDirecta> directa = analizarUbicacionDirecta(p, ant, ubicado);
89  
90          ResultadoBusqueda r = new MotorBacktracking(p, op, ant, ubicado, cancelar).buscar();
91          Map<Integer, Integer> dist = r.haySolucion() ? aIds(p, r.mesaDe()) : null;
92          return construirRespuesta(cfg, p, cp, r, dist, new LinkedHashMap<>(previa), infAnterior.valida(), infAnterior.violaciones(),
93                  directa, true);
94      }
```

| Líneas | Paso |
|---|---|
| 68 | Construye `Problema` (matrices) y hace el análisis previo |
| 70–71 | Si hay datos inválidos o es imposible sin buscar (por ejemplo, faltan puestos), responde sin buscar |
| 75–77 | Toma la distribución anterior de los invitados que siguen y la valida |
| 79–87 | Prepara `anterior[]` y `estabaUbicado[]` para el motor |
| 88 | **Primer intento**: ¿caben los nuevos sin mover a nadie? (`analizarUbicacionDirecta`) |
| 90 | Ejecuta `MotorBacktracking` en modo reorganización |
| 92–93 | Construye la respuesta: valida la solución y calcula quién permanece, cambia o es nuevo |

---

## 9. Académica frente a definitiva, en una tabla

| | `BacktrackingBasico` (académica) | `MotorBacktracking` (definitiva) |
|---|---|---|
| Orden de los invitados | Natural: 0, 1, 2… | Heurístico (`OrdenBusqueda`) |
| Orden de las mesas | 0, 1, 2… | Igual, salvo al reorganizar: la mesa anterior primero |
| Validación | `esValida` propia, solo con los ya sentados | `Restricciones.esValida`, con unión anticipada y motivo |
| Al llegar al caso base | Se detiene | Primera solución: se detiene. Reorganizar: guarda una copia y sigue |
| Minimiza movimientos | No | Sí (ramificación y poda) |
| Límites | Solo número de nodos | Nodos, tiempo y cancelación |
| Traza para la interfaz | No | Sí (hasta 3 000 eventos) |
| Boda inicial | 19 885 llamadas, 19 844 retrocesos | 41 llamadas, 0 retrocesos |
| ¿Encuentran lo mismo? | En 120 casos generados, las dos coinciden en si hay solución o no, y la definitiva coincide con una enumeración exhaustiva en el mínimo de movimientos (`MotorTest`) | |
