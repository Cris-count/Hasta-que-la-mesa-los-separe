package co.hastaquelamesa.api;

import co.hastaquelamesa.motor.busqueda.Opciones;
import co.hastaquelamesa.motor.dominio.Configuracion;

import java.util.Map;

/** Cuerpos de las solicitudes REST (ver docs/API_CONTRACT.md). */
public final class Solicitudes {
    private Solicitudes() {}

    /** Límites máximos que el servidor acepta, para no bloquearse. */
    static final long TOPE_MS = 60_000;
    static final long TOPE_NODOS = 200_000_000;
    static final int TOPE_EVENTOS = 20_000;

    public enum Estrategia { OPTIMIZADO, BASICO }

    public record Limites(Long maxMilisegundos, Long maxNodos, Integer maxEventos) {
        Opciones aplicar(Opciones base) {
            long ms = maxMilisegundos == null ? base.maxMilisegundos() : Math.min(Math.max(1, maxMilisegundos), TOPE_MS);
            long nodos = maxNodos == null ? base.maxNodos() : Math.min(Math.max(1, maxNodos), TOPE_NODOS);
            int ev = maxEventos == null ? base.maxEventos() : Math.min(Math.max(0, maxEventos), TOPE_EVENTOS);
            return base.conLimites(ms, nodos, ev);
        }
    }

    public record Resolver(Configuracion configuracion, Estrategia estrategia, Limites limites) {}

    public record Reorganizar(Configuracion configuracion, Map<Integer, Integer> distribucionAnterior, Limites limites) {}

    public record ValidarSolucion(Configuracion configuracion, Map<Integer, Integer> distribucion) {}

    /** Trabajo asíncrono: tipo = RESOLVER o REORGANIZAR. */
    public record Trabajo(String tipo, Configuracion configuracion, Estrategia estrategia,
                          Map<Integer, Integer> distribucionAnterior, Limites limites) {}
}
