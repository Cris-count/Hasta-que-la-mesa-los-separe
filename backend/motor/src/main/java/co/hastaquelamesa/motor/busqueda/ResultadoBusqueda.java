package co.hastaquelamesa.motor.busqueda;

import java.util.List;

/**
 * Resultado de una búsqueda.
 *
 * @param mesaDe          mejor solución por ÍNDICE de invitado (índice de mesa), o null si no hay
 * @param costo           movimientos de la solución devuelta (-1 si no hay)
 * @param orden           orden de búsqueda usado: orden[pos] = índice de invitado
 * @param eventos         eventos guardados (como máximo maxEventos)
 * @param eventosTotales  eventos emitidos en total
 */
public record ResultadoBusqueda(EstadoBusqueda estado, int[] mesaDe, int costo, int[] orden, Metricas metricas,
                                List<Evento> eventos, long eventosTotales) {
    public boolean trazaTruncada() {
        return eventosTotales > eventos.size();
    }

    public boolean haySolucion() {
        return mesaDe != null;
    }
}
