package co.hastaquelamesa.motor.busqueda;

/**
 * Parámetros de una búsqueda.
 *
 * @param ordenHeuristico     ordenar invitados (grupos de unión juntos, menos mesas permitidas primero)
 * @param minimizarMovimientos ramificación y poda por costo respecto a {@code solAnterior}
 * @param mesaAnteriorPrimero probar primero la mesa anterior de cada invitado
 * @param maxMilisegundos     límite de tiempo (0 = sin límite)
 * @param maxNodos            límite de llamadas recursivas (0 = sin límite)
 * @param maxEventos          eventos que se guardan para visualizar (las métricas siempre son exactas)
 */
public record Opciones(boolean ordenHeuristico, boolean minimizarMovimientos, boolean mesaAnteriorPrimero,
                       long maxMilisegundos, long maxNodos, int maxEventos) {

    public static Opciones solucionInicial() {
        return new Opciones(true, false, false, 10_000, 20_000_000, 3_000);
    }

    public static Opciones reorganizacion() {
        return new Opciones(true, true, true, 15_000, 30_000_000, 3_000);
    }

    public Opciones conLimites(long ms, long nodos, int eventos) {
        return new Opciones(ordenHeuristico, minimizarMovimientos, mesaAnteriorPrimero, ms, nodos, eventos);
    }
}
