package co.hastaquelamesa.motor.busqueda;

import co.hastaquelamesa.motor.problema.Problema;

import java.util.Arrays;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * VERSIÓN ACADÉMICA del algoritmo (la que se escribe a mano en la sustentación).
 * Orden natural de invitados (pos = índice del invitado), mesas en orden,
 * se detiene en la primera solución. Sin heurísticas ni poda anticipada.
 * Las líneas «traza.…» solo registran lo que ocurre para poder verlo paso a paso
 * (ver TrazaBasica): no deciden nada ni cambian ningún contador.
 */
public final class BacktrackingBasico {
    private final Problema p;
    private final int[] sol;        // sol[pos] = mesa del invitado pos (-1 = sin asignar)
    private final int[] ocupacion;  // ocupacion[mesa] = puestos usados
    private final long maxNodos;
    private final long maxMilisegundos;
    private final AtomicBoolean cancelar;
    private final TrazaBasica traza;
    private long inicioNs;
    public long nodos;
    public long opciones;
    public long asignaciones;
    public int profundidadMaxima;
    public long podas;
    public long retrocesos;
    public boolean limiteAlcanzado;
    public boolean cancelado;

    public BacktrackingBasico(Problema p, long maxNodos) {
        this(p, maxNodos, 0, 0, null);
    }

    /** Con límite de tiempo, cancelación cooperativa y hasta maxEventos eventos guardados (0 = sin traza). */
    public BacktrackingBasico(Problema p, long maxNodos, long maxMilisegundos, int maxEventos, AtomicBoolean cancelar) {
        this.p = p;
        this.sol = new int[p.n];
        this.ocupacion = new int[p.m];
        this.maxNodos = maxNodos;
        this.maxMilisegundos = maxMilisegundos;
        this.cancelar = cancelar == null ? new AtomicBoolean(false) : cancelar;
        Arrays.fill(sol, -1);
        this.traza = new TrazaBasica(p, sol, ocupacion, maxEventos);
    }

    /** @return sol[] (mesa por índice de invitado) o null si no hay solución o se alcanzó el límite. */
    public int[] resolver() {
        inicioNs = System.nanoTime();
        traza.inicio();
        int[] resultado = backtracking(0) ? sol.clone() : null;
        traza.fin(resultado != null, limiteAlcanzado, cancelado);
        return resultado;
    }

    private boolean backtracking(int pos) {
        nodos++;
        profundidadMaxima = Math.max(profundidadMaxima, pos);
        traza.llamada(pos);
        if (debeDetener()) {
            limiteAlcanzado = true;
            return false;
        }
        if (pos == sol.length) {                       // caso base
            traza.solucion(pos);
            return true;
        }
        for (int mesa = 0; mesa < ocupacion.length; mesa++) {   // opciones
            opciones++;
            if (esValida(pos, mesa)) {                 // restricciones
                sol[pos] = mesa;                       // elegir
                ocupacion[mesa]++;
                asignaciones++;
                traza.asignacion(pos, mesa);
                if (backtracking(pos + 1)) {           // llamada recursiva
                    traza.retorno(pos, mesa);
                    return true;
                }
                ocupacion[mesa]--;                     // deshacer
                sol[pos] = -1;
                retrocesos++;
                traza.deshacer(pos, mesa);
                if (limiteAlcanzado) return false;
            } else {
                podas++;                               // poda
                traza.poda(pos, mesa);
            }
        }
        traza.retroceso(pos);                          // ninguna mesa sirvió
        return false;
    }

    private boolean esValida(int pos, int mesa) {
        if (ocupacion[mesa] >= p.capacidad[mesa]) return false;          // capacidad
        if (!p.permitida[pos][mesa]) return false;                      // ubicación
        for (int otro = 0; otro < pos; otro++) {                        // ya sentados
            int c = p.conflictos[pos][otro];
            if (c > 0 && sol[otro] == mesa) return false;               // incompatibilidad
            if (c == 2 && p.mesasVecinas[mesa][sol[otro]]) return false; // conflicto grave en mesa vecina
            if (p.juntos[pos][otro] && sol[otro] != mesa) return false;  // unión obligatoria
        }
        return true;
    }

    private boolean debeDetener() {
        if (cancelar.get()) cancelado = true;
        if (cancelado) return true;
        if (maxNodos > 0 && nodos > maxNodos) return true;
        return maxMilisegundos > 0 && (nodos & 255) == 0 && (System.nanoTime() - inicioNs) / 1_000_000 > maxMilisegundos;
    }

    /** Eventos guardados (como máximo maxEventos) y total emitido. */
    public java.util.List<Evento> eventos() { return traza.eventos(); }

    public long eventosTotales() { return traza.total(); }

    // ---- Acceso para pruebas: el estado debe quedar restaurado tras una búsqueda sin solución ----
    int[] solActual() { return sol.clone(); }
    int[] ocupacionActual() { return ocupacion.clone(); }
}
