// ARCHIVO GENERADO por tools/sincronizar-fuente-java.mjs. No editar a mano.
// Copia literal de los métodos del motor Java con sus números de línea reales.
// SHA-256 de los archivos copiados (los comprueba FuenteSincronizadaTest.java):
//   BacktrackingBasico.java 861950d31ce69b7c766de599f45e336774cd29ac6c0de5713ac5ce557a7e3b12
//   MotorBacktracking.java b78d560c1e75c5d8b1e44a92fe6c12a133c34001abf8454102d297087d2a0837
//   Restricciones.java 61094b3d88ad845204ec6ef56d29dca23bc679643685fa7fb8741c2c420e09d3

export interface JavaBloque {
  readonly archivo: string;
  /** Número de línea real (en el archivo) de lineas[0]. */
  readonly inicio: number;
  readonly lineas: readonly string[];
  /** Marca semántica → números de línea reales. */
  readonly marcas: Readonly<Record<string, readonly number[]>>;
}

export const JAVA_FUENTE: Readonly<Record<'basico' | 'basicoValida' | 'motor' | 'restricciones', JavaBloque>> = {
  "basico": {
    "archivo": "backend/motor/src/main/java/co/hastaquelamesa/motor/busqueda/BacktrackingBasico.java",
    "inicio": 58,
    "lineas": [
      "    private boolean backtracking(int pos) {",
      "        nodos++;",
      "        profundidadMaxima = Math.max(profundidadMaxima, pos);",
      "        traza.llamada(pos);",
      "        if (debeDetener()) {",
      "            limiteAlcanzado = true;",
      "            return false;",
      "        }",
      "        if (pos == sol.length) {                       // caso base",
      "            traza.solucion(pos);",
      "            return true;",
      "        }",
      "        for (int mesa = 0; mesa < ocupacion.length; mesa++) {   // opciones",
      "            opciones++;",
      "            if (esValida(pos, mesa)) {                 // restricciones",
      "                sol[pos] = mesa;                       // elegir",
      "                ocupacion[mesa]++;",
      "                asignaciones++;",
      "                traza.asignacion(pos, mesa);",
      "                if (backtracking(pos + 1)) {           // llamada recursiva",
      "                    traza.retorno(pos, mesa);",
      "                    return true;",
      "                }",
      "                ocupacion[mesa]--;                     // deshacer",
      "                sol[pos] = -1;",
      "                retrocesos++;",
      "                traza.deshacer(pos, mesa);",
      "                if (limiteAlcanzado) return false;",
      "            } else {",
      "                podas++;                               // poda",
      "                traza.poda(pos, mesa);",
      "            }",
      "        }",
      "        traza.retroceso(pos);                          // ninguna mesa sirvió",
      "        return false;",
      "    }"
    ],
    "marcas": {
      "firma": [
        58
      ],
      "caso-base": [
        66,
        67,
        68
      ],
      "for": [
        70
      ],
      "es-valida": [
        72
      ],
      "poda": [
        72,
        87,
        88
      ],
      "asignar-sol": [
        73,
        74,
        75,
        76
      ],
      "llamada": [
        77
      ],
      "exito": [
        77,
        78,
        79
      ],
      "deshacer": [
        81,
        82,
        83,
        84
      ],
      "fin-for": [
        91,
        92
      ]
    }
  },
  "basicoValida": {
    "archivo": "backend/motor/src/main/java/co/hastaquelamesa/motor/busqueda/BacktrackingBasico.java",
    "inicio": 95,
    "lineas": [
      "    private boolean esValida(int pos, int mesa) {",
      "        if (ocupacion[mesa] >= p.capacidad[mesa]) return false;          // capacidad",
      "        if (!p.permitida[pos][mesa]) return false;                      // ubicación",
      "        for (int otro = 0; otro < pos; otro++) {                        // ya sentados",
      "            int c = p.conflictos[pos][otro];",
      "            if (c > 0 && sol[otro] == mesa) return false;               // incompatibilidad",
      "            if (c == 2 && p.mesasVecinas[mesa][sol[otro]]) return false; // conflicto grave en mesa vecina",
      "            if (p.juntos[pos][otro] && sol[otro] != mesa) return false;  // unión obligatoria",
      "        }",
      "        return true;",
      "    }"
    ],
    "marcas": {
      "capacidad": [
        96
      ],
      "ubicacion": [
        97
      ],
      "recorrido": [
        98,
        99
      ],
      "incompatibilidad": [
        100
      ],
      "vecindad": [
        101
      ],
      "union": [
        102
      ]
    }
  },
  "motor": {
    "archivo": "backend/motor/src/main/java/co/hastaquelamesa/motor/busqueda/MotorBacktracking.java",
    "inicio": 116,
    "lineas": [
      "    private boolean backtracking(int pos, long padre) {",
      "        long nodo = siguienteNodo++;",
      "        met.llamadasRecursivas++;",
      "        met.profundidadMaxima = Math.max(met.profundidadMaxima, pos);",
      "        if (debeDetener()) {",
      "            detenido = true;",
      "            return true;",
      "        }",
      "",
      "        // ---------------- CASO BASE: todos los invitados tienen mesa ----------------",
      "        if (pos == p.n) {",
      "            met.soluciones++;",
      "            if (costo < mejorCosto) {",
      "                mejorCosto = costo;",
      "                mejor = mesaDe.clone();             // copia: no una referencia mutable",
      "                met.mejorCosto = costo;",
      "                emitir(op.minimizarMovimientos() ? TipoEvento.MEJOR_SOLUCION_ENCONTRADA : TipoEvento.SOLUCION_ENCONTRADA,",
      "                        pos, -1, -1, pos, nodo, padre, null,",
      "                        op.minimizarMovimientos() ? \"Nueva mejor solución con \" + costo + \" movimiento(s).\" : \"Caso base: todos los invitados tienen mesa.\",",
      "                        \"MotorBacktracking.backtracking › caso base\", true);",
      "            }",
      "            return !op.minimizarMovimientos();",
      "        }",
      "",
      "        // ---------------- PODA POR COSTO (cota inferior) ----------------",
      "        if (op.minimizarMovimientos() && mejor != null) {",
      "            int cota = costo + movimientosInevitables(pos);",
      "            if (cota >= mejorCosto) {",
      "                met.contarPoda(Restriccion.COSTO);",
      "                emitir(TipoEvento.PODA, pos, -1, -1, pos, nodo, padre, Restriccion.COSTO,",
      "                        \"Esta rama necesita al menos \" + cota + \" movimiento(s) y ya se conoce una solución con \" + mejorCosto + \".\",",
      "                        \"MotorBacktracking.backtracking › poda por costo\", false);",
      "                return false;",
      "            }",
      "        }",
      "",
      "        int g = orden[pos];",
      "        emitir(TipoEvento.INVITADO_SELECCIONADO, pos, g, -1, pos, nodo, padre, null,",
      "                \"Se decide la mesa de \" + p.nombre[g] + \" (pos = \" + pos + \").\", \"MotorBacktracking.backtracking\", false);",
      "",
      "        // ---------------- CICLO DE OPCIONES: cada mesa ----------------",
      "        for (int k = 0; k < p.m; k++) {",
      "            int mesa = mesaCandidata(g, k);",
      "            met.opcionesEvaluadas++;",
      "            emitir(TipoEvento.MESA_EVALUADA, pos, g, mesa, pos, nodo, padre, null,",
      "                    \"¿Puede \" + p.nombre[g] + \" sentarse en la mesa \" + p.numeroMesa[mesa] + \"?\", \"MotorBacktracking.backtracking › for\", false);",
      "",
      "            // VALIDACIÓN antes de la llamada recursiva",
      "            Rechazo rechazo = restricciones.esValida(g, mesa, mesaDe, ocupacion, sinMesa);",
      "            int costoOpcion = costoDe(g, mesa);",
      "            if (rechazo == null && op.minimizarMovimientos() && mejor != null && costo + costoOpcion >= mejorCosto)",
      "                rechazo = new Rechazo(Restriccion.COSTO, -1, \"Moverlo alcanzaría \" + (costo + costoOpcion) + \" movimiento(s); la mejor solución conocida tiene \" + mejorCosto + \".\");",
      "            if (rechazo != null) {",
      "                met.contarPoda(rechazo.restriccion());",
      "                emitir(TipoEvento.PODA, pos, g, mesa, pos, nodo, padre, rechazo.restriccion(), rechazo.detalle(),",
      "                        \"Restricciones.esValida\", false);",
      "                continue;",
      "            }",
      "",
      "            // ELEGIR",
      "            sol[pos] = mesa;",
      "            mesaDe[g] = mesa;",
      "            ocupacion[mesa]++;",
      "            sinMesa[p.componente[g]]--;",
      "            costo += costoOpcion;",
      "            met.asignaciones++;",
      "            emitir(TipoEvento.ASIGNACION_VALIDA, pos, g, mesa, pos, nodo, padre, null,",
      "                    p.nombre[g] + \" se sienta (provisionalmente) en la mesa \" + p.numeroMesa[mesa] + \".\", \"MotorBacktracking.backtracking › elegir\", true);",
      "",
      "            // LLAMADA RECURSIVA",
      "            emitir(TipoEvento.LLAMADA_RECURSIVA, pos + 1, -1, -1, pos + 1, nodo, padre, null,",
      "                    \"backtracking(pos = \" + (pos + 1) + \")\", \"MotorBacktracking.backtracking › llamada recursiva\", false);",
      "            if (backtracking(pos + 1, nodo)) {",
      "                emitir(TipoEvento.RETORNO, pos, g, mesa, pos, nodo, padre, null, \"La llamada devolvió true: se propaga hacia arriba.\",",
      "                        \"MotorBacktracking.backtracking › return true\", false);",
      "                return true;",
      "            }",
      "",
      "            // DESHACER (retroceso)",
      "            costo -= costoOpcion;",
      "            sinMesa[p.componente[g]]++;",
      "            ocupacion[mesa]--;",
      "            mesaDe[g] = -1;",
      "            sol[pos] = -1;",
      "            met.retrocesos++;",
      "            emitir(TipoEvento.DESHACER_ASIGNACION, pos, g, mesa, pos, nodo, padre, null,",
      "                    \"Se deshace: \" + p.nombre[g] + \" deja la mesa \" + p.numeroMesa[mesa] + \".\", \"MotorBacktracking.backtracking › deshacer\", true);",
      "        }",
      "",
      "        // Ninguna mesa sirvió: se vuelve a la decisión anterior.",
      "        emitir(TipoEvento.RETROCESO, pos, g, -1, pos, nodo, padre, null,",
      "                \"Ninguna mesa más para \" + p.nombre[g] + \": se retrocede a pos = \" + (pos - 1) + \".\", \"MotorBacktracking.backtracking › return false\", false);",
      "        return false;",
      "    }"
    ],
    "marcas": {
      "firma": [
        116
      ],
      "caso-base": [
        126,
        130
      ],
      "for": [
        157,
        158
      ],
      "evaluar": [
        158,
        159
      ],
      "es-valida": [
        164
      ],
      "poda": [
        164,
        168,
        172
      ],
      "asignar-sol": [
        176,
        177,
        178,
        179,
        180,
        181
      ],
      "llamada": [
        188
      ],
      "exito": [
        188,
        191
      ],
      "deshacer": [
        195,
        196,
        197,
        198,
        199,
        200
      ],
      "fin-for": [
        205,
        208
      ]
    }
  },
  "restricciones": {
    "archivo": "backend/motor/src/main/java/co/hastaquelamesa/motor/busqueda/Restricciones.java",
    "inicio": 33,
    "lineas": [
      "    public Rechazo esValida(int g, int mesa, int[] mesaDe, int[] ocupacion, int[] sinMesa) {",
      "        if (!p.permitida[g][mesa])",
      "            return new Rechazo(Restriccion.UBICACION, -1, p.nombre[g] + \" no puede ocupar la zona de la mesa \" + p.numeroMesa[mesa]);",
      "        if (ocupacion[mesa] >= p.capacidad[mesa])",
      "            return new Rechazo(Restriccion.CAPACIDAD, -1, \"La mesa \" + p.numeroMesa[mesa] + \" está llena\");",
      "        for (int h = 0; h < p.n; h++) {",
      "            int t = mesaDe[h];",
      "            if (t < 0 || h == g) continue;",
      "            int c = p.conflictos[g][h];",
      "            if (c > 0 && t == mesa)",
      "                return new Rechazo(Restriccion.INCOMPATIBILIDAD, h, \"Conflicto con \" + p.nombre[h] + \" en la mesa \" + p.numeroMesa[mesa]);",
      "            if (c == 2 && p.mesasVecinas[mesa][t])",
      "                return new Rechazo(Restriccion.VECINDAD, h, \"Conflicto grave con \" + p.nombre[h] + \", sentado en la mesa vecina \" + p.numeroMesa[t]);",
      "            if (p.juntos[g][h] && t != mesa)",
      "                return new Rechazo(Restriccion.UNION, h, \"Debe compartir mesa con \" + p.nombre[h] + \", que está en la mesa \" + p.numeroMesa[t]);",
      "        }",
      "        int grupo = p.componente[g];",
      "        int necesarios = sinMesa[grupo];",
      "        if (mesaDe[g] < 0 && ocupacion[mesa] + necesarios > p.capacidad[mesa])",
      "            return new Rechazo(Restriccion.UNION, -1, \"Su grupo de unión (\" + necesarios + \" sin mesa) no cabe en la mesa \" + p.numeroMesa[mesa]);",
      "        return null;",
      "    }"
    ],
    "marcas": {
      "ubicacion": [
        34,
        35
      ],
      "capacidad": [
        36,
        37
      ],
      "recorrido": [
        38,
        39,
        40,
        41
      ],
      "incompatibilidad": [
        42,
        43
      ],
      "vecindad": [
        44,
        45
      ],
      "union": [
        46,
        47
      ],
      "union-anticipada": [
        49,
        50,
        51,
        52
      ]
    }
  }
};
