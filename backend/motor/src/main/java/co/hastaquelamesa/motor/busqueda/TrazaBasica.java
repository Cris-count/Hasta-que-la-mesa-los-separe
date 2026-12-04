package co.hastaquelamesa.motor.busqueda;

import co.hastaquelamesa.motor.problema.Problema;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

/**
 * Registro de eventos de {@link BacktrackingBasico}. Solo LEE sol[] y ocupacion[]
 * (los mismos arreglos del algoritmo); nunca los modifica ni decide nada.
 *
 * Semántica (ver docs/TRACE_EVENT_CONTRACT.md, «Traza de la estrategia BASICO»):
 *  - LLAMADA_RECURSIVA: entra backtracking(pos). nodo = esta llamada, padre = quien la hizo.
 *  - PODA: esValida(pos, mesa) fue falso; restriccion y motivo dicen cuál regla falló.
 *  - ASIGNACION_VALIDA: sol[pos] = mesa; ocupacion[mesa]++.
 *  - RETORNO: la llamada siguiente devolvió true; se propaga sin deshacer.
 *  - DESHACER_ASIGNACION: ocupacion[mesa]--; sol[pos] = -1 (cuenta como retroceso en las métricas).
 *  - RETROCESO: el for terminó sin éxito; backtracking(pos) devuelve false (llamada agotada).
 *  - SOLUCION_ENCONTRADA: caso base pos == n.
 * Las métricas no dependen de maxEventos; con maxEventos = 0 no se guarda nada.
 */
final class TrazaBasica {
    private static final String M = "BacktrackingBasico.backtracking";

    private final Problema p;
    private final int[] sol;
    private final int[] ocupacion;
    private final int maxEventos;
    private final List<Evento> eventos = new ArrayList<>();
    private final Deque<Long> pila = new ArrayDeque<>();
    private long total;
    private long siguienteNodo;

    TrazaBasica(Problema p, int[] sol, int[] ocupacion, int maxEventos) {
        this.p = p;
        this.sol = sol;
        this.ocupacion = ocupacion;
        this.maxEventos = Math.max(0, maxEventos);
    }

    List<Evento> eventos() { return List.copyOf(eventos); }

    long total() { return total; }

    void inicio() {
        emitir(TipoEvento.SEARCH_STARTED, -1, -1, 0, -1, -1, null,
                "Inicia la búsqueda académica: " + p.n + " invitados en orden natural, " + p.m + " mesas.", "BacktrackingBasico.resolver", false);
    }

    void llamada(int pos) {
        long padre = pila.isEmpty() ? -1 : pila.peek();
        long nodo = siguienteNodo++;
        pila.push(nodo);
        emitir(TipoEvento.LLAMADA_RECURSIVA, pos, -1, pos, nodo, padre, null,
                pos < p.n ? "Entra backtracking(" + pos + "): se busca mesa para " + p.nombre[pos] + "."
                          : "Entra backtracking(" + pos + "): pos == sol.length.",
                M + " › firma", false);
    }

    void solucion(int pos) {
        emitir(TipoEvento.SOLUCION_ENCONTRADA, pos, -1, pos, nodo(), padre(), null,
                "Caso base: pos == sol.length (" + pos + "). Todos tienen mesa.", M + " › caso base", true);
        pila.pop();
    }

    void asignacion(int pos, int mesa) {
        emitir(TipoEvento.ASIGNACION_VALIDA, pos, mesa, pos, nodo(), padre(), null,
                p.nombre[pos] + " se sienta en la mesa " + p.numeroMesa[mesa] + ": sol[" + pos + "] = " + mesa + "; ocupacion[" + mesa + "]++.",
                M + " › elegir", true);
    }

    void retorno(int pos, int mesa) {
        emitir(TipoEvento.RETORNO, pos, mesa, pos, nodo(), padre(), null,
                "backtracking(" + (pos + 1) + ") devolvió true: se conserva la decisión de " + p.nombre[pos] + ".", M + " › return true", false);
        pila.pop();
    }

    void deshacer(int pos, int mesa) {
        emitir(TipoEvento.DESHACER_ASIGNACION, pos, mesa, pos, nodo(), padre(), null,
                "Se deshace: ocupacion[" + mesa + "]--; sol[" + pos + "] = -1. " + p.nombre[pos] + " deja la mesa " + p.numeroMesa[mesa] + ".",
                M + " › deshacer", true);
    }

    void poda(int pos, int mesa) {
        long paso = total++;
        if (eventos.size() >= maxEventos) return;
        Rechazo r = motivo(pos, mesa);
        eventos.add(new Evento(paso, TipoEvento.PODA, pos, p.idInvitado[pos], p.idMesa[mesa], pos, nodo(), padre(),
                r.restriccion(), r.detalle(), "BacktrackingBasico.esValida", null, 0));
    }

    void retroceso(int pos) {
        emitir(TipoEvento.RETROCESO, pos, -1, pos, nodo(), padre(), null,
                "Ninguna mesa sirve para " + p.nombre[pos] + ": backtracking(" + pos + ") devuelve false" + (pos > 0 ? " y se vuelve a pos = " + (pos - 1) : "") + ".",
                M + " › return false", false);
        pila.pop();
    }

    void fin(boolean haySolucion, boolean limite, boolean cancelado) {
        if (cancelado)
            emitir(TipoEvento.SEARCH_CANCELLED, -1, -1, 0, -1, -1, null, "Búsqueda cancelada.", "BacktrackingBasico.debeDetener", false);
        else if (limite)
            emitir(TipoEvento.LIMIT_REACHED, -1, -1, 0, -1, -1, null,
                    "Límite alcanzado sin conocer una solución. Esto NO demuestra que no exista.", "BacktrackingBasico.debeDetener", false);
        emitir(TipoEvento.SEARCH_FINISHED, -1, -1, 0, -1, -1, null,
                haySolucion ? "Fin: se encontró una distribución válida." : limite || cancelado ? "Fin: búsqueda interrumpida." : "Fin: no existe distribución válida.",
                "BacktrackingBasico.resolver", false);
    }

    /**
     * Repite las comprobaciones de esValida EN EL MISMO ORDEN para nombrar la
     * primera regla que falla. Solo se llama después de que esValida dijo «no».
     */
    Rechazo motivo(int pos, int mesa) {
        if (ocupacion[mesa] >= p.capacidad[mesa])
            return new Rechazo(Restriccion.CAPACIDAD, -1, "La mesa " + p.numeroMesa[mesa] + " está llena (" + ocupacion[mesa] + " de " + p.capacidad[mesa] + ")");
        if (!p.permitida[pos][mesa])
            return new Rechazo(Restriccion.UBICACION, -1, p.nombre[pos] + " no puede ocupar la zona de la mesa " + p.numeroMesa[mesa]);
        for (int otro = 0; otro < pos; otro++) {
            int c = p.conflictos[pos][otro];
            if (c > 0 && sol[otro] == mesa)
                return new Rechazo(Restriccion.INCOMPATIBILIDAD, otro, "Conflicto con " + p.nombre[otro] + ", que ya está en la mesa " + p.numeroMesa[mesa]);
            if (c == 2 && p.mesasVecinas[mesa][sol[otro]])
                return new Rechazo(Restriccion.VECINDAD, otro, "Conflicto grave con " + p.nombre[otro] + ", sentado en la mesa vecina " + p.numeroMesa[sol[otro]]);
            if (p.juntos[pos][otro] && sol[otro] != mesa)
                return new Rechazo(Restriccion.UNION, otro, "Debe compartir mesa con " + p.nombre[otro] + ", que está en la mesa " + p.numeroMesa[sol[otro]]);
        }
        throw new IllegalStateException("esValida rechazó la mesa sin motivo: pos=" + pos + ", mesa=" + mesa);
    }

    private long nodo() { return pila.isEmpty() ? -1 : pila.peek(); }

    private long padre() {
        if (pila.size() < 2) return -1;
        var it = pila.iterator();
        it.next();
        return it.next();
    }

    private void emitir(TipoEvento tipo, int pos, int mesa, int profundidad, long nodo, long padre, Restriccion r,
                        String motivo, String referencia, boolean conSol) {
        long paso = total++;
        if (eventos.size() >= maxEventos) return;
        int[] copia = null;
        if (conSol) {
            copia = new int[p.n];
            for (int i = 0; i < p.n; i++) copia[i] = sol[i] < 0 ? -1 : p.idMesa[sol[i]];
        }
        int invitado = pos >= 0 && pos < p.n ? p.idInvitado[pos] : -1;
        eventos.add(new Evento(paso, tipo, pos, invitado, mesa < 0 ? -1 : p.idMesa[mesa], profundidad, nodo, padre, r, motivo, referencia, copia, 0));
    }
}
