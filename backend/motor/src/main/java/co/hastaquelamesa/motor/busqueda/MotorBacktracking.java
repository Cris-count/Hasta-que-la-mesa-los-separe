package co.hastaquelamesa.motor.busqueda;

import co.hastaquelamesa.motor.problema.Problema;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Motor DEFINITIVO de backtracking.
 *
 * Metodología (las cuatro preguntas):
 *  1. ¿Qué va en cada casilla?  sol[pos] = mesa del invitado orden[pos].
 *  2. ¿Cuándo está completa?    pos == n (todos los invitados tienen mesa).
 *  3. ¿Qué opciones se prueban? cada una de las m mesas.
 *  4. ¿Qué restricciones?       Restricciones.esValida (antes de la llamada recursiva).
 *
 * Dos modos:
 *  - Primera solución: se detiene en el primer caso base alcanzado.
 *  - Mínimos movimientos (ramificación y poda): recorre todo el árbol podado
 *    guardando la mejor solución; poda una rama cuando
 *    costoActual + movimientosInevitables >= mejorCosto. Si termina sin
 *    interrupciones, el óptimo queda DEMOSTRADO.
 *
 * Estado compartido que se deshace al retroceder: sol, mesaDe, ocupacion,
 * sinMesa y costo. La mejor solución se guarda como COPIA (clone).
 */
public final class MotorBacktracking {
    private static final int INFINITO = Integer.MAX_VALUE;

    private final Problema p;
    private final Opciones op;
    private final Restricciones restricciones;
    private final AtomicBoolean cancelar;

    private final int[] orden;      // orden[pos] = índice de invitado
    private final int[] sol;        // sol[pos]   = índice de mesa, -1 sin asignar
    private final int[] mesaDe;     // mesaDe[g]  = índice de mesa del invitado g, -1 sin asignar
    private final int[] ocupacion;  // ocupacion[t] = puestos usados en la mesa t
    private final int[] sinMesa;    // sinMesa[c] = miembros del grupo de unión c aún sin mesa
    private final int[] anterior;   // anterior[g] = mesa anterior (-1 si no tenía o ya no existe)
    private final boolean[] estabaUbicado; // tenía mesa en la distribución anterior

    private int costo;
    private int[] mejor;
    private int mejorCosto = INFINITO;

    private final Metricas met = new Metricas();
    private final List<Evento> eventos = new ArrayList<>();
    private long eventosTotales;
    private long siguienteNodo;
    private boolean detenido;
    private boolean porCancelacion;
    private long inicioNs;

    /**
     * @param anterior       mesa anterior por índice de invitado (puede ser null: sin distribución previa)
     * @param estabaUbicado  si cada invitado tenía mesa antes (null = nadie)
     */
    public MotorBacktracking(Problema p, Opciones op, int[] anterior, boolean[] estabaUbicado, AtomicBoolean cancelar) {
        this.p = p;
        this.op = op;
        this.restricciones = new Restricciones(p);
        this.cancelar = cancelar == null ? new AtomicBoolean(false) : cancelar;
        this.orden = op.ordenHeuristico() ? OrdenBusqueda.heuristico(p) : OrdenBusqueda.natural(p);
        this.sol = new int[p.n];
        this.mesaDe = new int[p.n];
        Arrays.fill(sol, -1);
        Arrays.fill(mesaDe, -1);
        this.ocupacion = new int[p.m];
        this.sinMesa = new int[p.miembros.length];
        for (int c = 0; c < p.miembros.length; c++) sinMesa[c] = p.miembros[c].length;
        this.anterior = anterior == null ? filled(p.n, -1) : anterior.clone();
        this.estabaUbicado = estabaUbicado == null ? new boolean[p.n] : estabaUbicado.clone();
    }

    private static int[] filled(int n, int v) {
        int[] a = new int[n];
        Arrays.fill(a, v);
        return a;
    }

    public ResultadoBusqueda buscar() {
        inicioNs = System.nanoTime();
        emitir(TipoEvento.SEARCH_STARTED, -1, -1, -1, 0, -1, -1, null,
                "Inicia la búsqueda: " + p.n + " invitados, " + p.m + " mesas" + (op.minimizarMovimientos() ? ", minimizando movimientos." : "."),
                "MotorBacktracking.buscar", false);
        backtracking(0, -1);
        met.milisegundos = (System.nanoTime() - inicioNs) / 1_000_000;

        EstadoBusqueda estado;
        if (porCancelacion) {
            estado = EstadoBusqueda.CANCELADO;
            emitir(TipoEvento.SEARCH_CANCELLED, -1, -1, -1, 0, -1, -1, null, "Búsqueda cancelada.", "MotorBacktracking.debeDetener", false);
        } else if (detenido) {
            estado = mejor != null ? EstadoBusqueda.SOLUCION_SIN_OPTIMALIDAD : EstadoBusqueda.LIMITE_SIN_SOLUCION;
            emitir(TipoEvento.LIMIT_REACHED, -1, -1, -1, 0, -1, -1, null,
                    mejor != null ? "Límite alcanzado: hay solución válida, pero su optimalidad no quedó demostrada."
                                  : "Límite alcanzado sin conocer una solución. Esto NO demuestra que no exista.",
                    "MotorBacktracking.debeDetener", false);
        } else if (mejor == null) {
            estado = EstadoBusqueda.SIN_SOLUCION;
        } else {
            estado = op.minimizarMovimientos() ? EstadoBusqueda.OPTIMO_DEMOSTRADO : EstadoBusqueda.SOLUCION_ENCONTRADA;
        }
        emitir(TipoEvento.SEARCH_FINISHED, -1, -1, -1, 0, -1, -1, null, "Fin de la búsqueda: " + estado + ".", "MotorBacktracking.buscar", false);
        return new ResultadoBusqueda(estado, mejor == null ? null : mejor.clone(), mejor == null ? -1 : mejorCosto,
                orden.clone(), met, List.copyOf(eventos), eventosTotales);
    }

    /**
     * Llamada recursiva. Devuelve true para detener todo el recorrido
     * (solución en modo primera solución, o límite / cancelación).
     */
    private boolean backtracking(int pos, long padre) {
        long nodo = siguienteNodo++;
        met.llamadasRecursivas++;
        met.profundidadMaxima = Math.max(met.profundidadMaxima, pos);
        if (debeDetener()) {
            detenido = true;
            return true;
        }

        // ---------------- CASO BASE: todos los invitados tienen mesa ----------------
        if (pos == p.n) {
            met.soluciones++;
            if (costo < mejorCosto) {
                mejorCosto = costo;
                mejor = mesaDe.clone();             // copia: no una referencia mutable
                met.mejorCosto = costo;
                emitir(op.minimizarMovimientos() ? TipoEvento.MEJOR_SOLUCION_ENCONTRADA : TipoEvento.SOLUCION_ENCONTRADA,
                        pos, -1, -1, pos, nodo, padre, null,
                        op.minimizarMovimientos() ? "Nueva mejor solución con " + costo + " movimiento(s)." : "Caso base: todos los invitados tienen mesa.",
                        "MotorBacktracking.backtracking › caso base", true);
            }
            return !op.minimizarMovimientos();
        }

        // ---------------- PODA POR COSTO (cota inferior) ----------------
        if (op.minimizarMovimientos() && mejor != null) {
            int cota = costo + movimientosInevitables(pos);
            if (cota >= mejorCosto) {
                met.contarPoda(Restriccion.COSTO);
                emitir(TipoEvento.PODA, pos, -1, -1, pos, nodo, padre, Restriccion.COSTO,
                        "Esta rama necesita al menos " + cota + " movimiento(s) y ya se conoce una solución con " + mejorCosto + ".",
                        "MotorBacktracking.backtracking › poda por costo", false);
                return false;
            }
        }

        int g = orden[pos];
        emitir(TipoEvento.INVITADO_SELECCIONADO, pos, g, -1, pos, nodo, padre, null,
                "Se decide la mesa de " + p.nombre[g] + " (pos = " + pos + ").", "MotorBacktracking.backtracking", false);

        // ---------------- CICLO DE OPCIONES: cada mesa ----------------
        for (int k = 0; k < p.m; k++) {
            int mesa = mesaCandidata(g, k);
            met.opcionesEvaluadas++;
            emitir(TipoEvento.MESA_EVALUADA, pos, g, mesa, pos, nodo, padre, null,
                    "¿Puede " + p.nombre[g] + " sentarse en la mesa " + p.numeroMesa[mesa] + "?", "MotorBacktracking.backtracking › for", false);

            // VALIDACIÓN antes de la llamada recursiva
            Rechazo rechazo = restricciones.esValida(g, mesa, mesaDe, ocupacion, sinMesa);
            int costoOpcion = costoDe(g, mesa);
            if (rechazo == null && op.minimizarMovimientos() && mejor != null && costo + costoOpcion >= mejorCosto)
                rechazo = new Rechazo(Restriccion.COSTO, -1, "Moverlo alcanzaría " + (costo + costoOpcion) + " movimiento(s); la mejor solución conocida tiene " + mejorCosto + ".");
            if (rechazo != null) {
                met.contarPoda(rechazo.restriccion());
                emitir(TipoEvento.PODA, pos, g, mesa, pos, nodo, padre, rechazo.restriccion(), rechazo.detalle(),
                        "Restricciones.esValida", false);
                continue;
            }

            // ELEGIR
            sol[pos] = mesa;
            mesaDe[g] = mesa;
            ocupacion[mesa]++;
            sinMesa[p.componente[g]]--;
            costo += costoOpcion;
            met.asignaciones++;
            emitir(TipoEvento.ASIGNACION_VALIDA, pos, g, mesa, pos, nodo, padre, null,
                    p.nombre[g] + " se sienta (provisionalmente) en la mesa " + p.numeroMesa[mesa] + ".", "MotorBacktracking.backtracking › elegir", true);

            // LLAMADA RECURSIVA
            emitir(TipoEvento.LLAMADA_RECURSIVA, pos + 1, -1, -1, pos + 1, nodo, padre, null,
                    "backtracking(pos = " + (pos + 1) + ")", "MotorBacktracking.backtracking › llamada recursiva", false);
            if (backtracking(pos + 1, nodo)) {
                emitir(TipoEvento.RETORNO, pos, g, mesa, pos, nodo, padre, null, "La llamada devolvió true: se propaga hacia arriba.",
                        "MotorBacktracking.backtracking › return true", false);
                return true;
            }

            // DESHACER (retroceso)
            costo -= costoOpcion;
            sinMesa[p.componente[g]]++;
            ocupacion[mesa]--;
            mesaDe[g] = -1;
            sol[pos] = -1;
            met.retrocesos++;
            emitir(TipoEvento.DESHACER_ASIGNACION, pos, g, mesa, pos, nodo, padre, null,
                    "Se deshace: " + p.nombre[g] + " deja la mesa " + p.numeroMesa[mesa] + ".", "MotorBacktracking.backtracking › deshacer", true);
        }

        // Ninguna mesa sirvió: se vuelve a la decisión anterior.
        emitir(TipoEvento.RETROCESO, pos, g, -1, pos, nodo, padre, null,
                "Ninguna mesa más para " + p.nombre[g] + ": se retrocede a pos = " + (pos - 1) + ".", "MotorBacktracking.backtracking › return false", false);
        return false;
    }

    /** k-ésima mesa a probar; con mesaAnteriorPrimero, la mesa anterior va primero. */
    private int mesaCandidata(int g, int k) {
        int a = anterior[g];
        if (!op.mesaAnteriorPrimero() || a < 0) return k;
        if (k == 0) return a;
        int i = k - 1;
        return i < a ? i : i + 1;
    }

    /** 1 si sentar a g en mesa cuenta como movimiento respecto a la distribución anterior. */
    private int costoDe(int g, int mesa) {
        if (!op.minimizarMovimientos() || !estabaUbicado[g]) return 0;
        return anterior[g] == mesa ? 0 : 1;
    }

    /**
     * Cota inferior válida: invitados aún sin decidir que estaban ubicados y
     * cuya mesa anterior ya NO es posible con la asignación parcial actual
     * (o dejó de existir). Necesariamente se moverán en cualquier completación.
     */
    private int movimientosInevitables(int pos) {
        int k = 0;
        for (int q = pos; q < p.n; q++) {
            int h = orden[q];
            if (!estabaUbicado[h]) continue;
            if (anterior[h] < 0 || restricciones.esValida(h, anterior[h], mesaDe, ocupacion, sinMesa) != null) k++;
        }
        return k;
    }

    private boolean debeDetener() {
        if (cancelar.get()) {
            porCancelacion = true;
            return true;
        }
        if (op.maxNodos() > 0 && met.llamadasRecursivas > op.maxNodos()) return true;
        return op.maxMilisegundos() > 0 && (met.llamadasRecursivas & 255) == 0
                && (System.nanoTime() - inicioNs) / 1_000_000 > op.maxMilisegundos();
    }

    private void emitir(TipoEvento tipo, int pos, int g, int mesa, int profundidad, long nodo, long padre,
                        Restriccion r, String motivo, String referencia, boolean conSol) {
        long paso = eventosTotales++;
        if (eventos.size() >= op.maxEventos()) return;
        int[] copia = null;
        if (conSol) {
            copia = new int[p.n];
            for (int i = 0; i < p.n; i++) copia[i] = sol[i] < 0 ? -1 : p.idMesa[sol[i]];
        }
        eventos.add(new Evento(paso, tipo, pos, g < 0 ? -1 : p.idInvitado[g], mesa < 0 ? -1 : p.idMesa[mesa], profundidad,
                nodo, padre, r, motivo, referencia, copia, costo));
    }

    // ---- Acceso para pruebas: el estado debe quedar restaurado tras una búsqueda completa ----
    int[] solActual() { return sol.clone(); }
    int[] ocupacionActual() { return ocupacion.clone(); }
    int[] sinMesaActual() { return sinMesa.clone(); }
    int costoActual() { return costo; }
}
