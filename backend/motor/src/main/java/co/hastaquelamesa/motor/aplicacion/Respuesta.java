package co.hastaquelamesa.motor.aplicacion;

import co.hastaquelamesa.motor.busqueda.Evento;
import co.hastaquelamesa.motor.busqueda.Metricas;
import co.hastaquelamesa.motor.problema.Hallazgo;
import co.hastaquelamesa.motor.validacion.ValidadorSolucion;

import java.util.List;
import java.util.Map;

/**
 * Respuesta completa del motor a una solicitud (resolver o reorganizar).
 *
 * @param estado                 resultado (ver {@link EstadoResultado})
 * @param distribucion           id de invitado → id de mesa (null si no hay solución)
 * @param movimientos            invitados previamente ubicados que cambian de mesa (-1 si no aplica)
 * @param optimalidadDemostrada  true solo si la búsqueda recorrió todo el árbol podado
 * @param ordenBusqueda          ids de invitados en el orden en que se decidieron (pos → id)
 * @param validacion             validación independiente de la distribución devuelta
 * @param distribucionAnterior   distribución recibida como referencia (reorganización)
 * @param anteriorValida         si la distribución anterior cumple las restricciones NUEVAS
 * @param violacionesAnterior    restricciones nuevas que la distribución anterior incumple
 * @param ubicacionDirecta       análisis de cada invitado nuevo con el resto fijo
 * @param cambios                comparación invitado por invitado
 */
public record Respuesta(
        EstadoResultado estado,
        String mensaje,
        Map<Integer, Integer> distribucion,
        int movimientos,
        boolean optimalidadDemostrada,
        List<Integer> ordenBusqueda,
        Metricas metricas,
        List<Evento> eventos,
        long eventosTotales,
        boolean trazaTruncada,
        List<Hallazgo> hallazgos,
        ValidadorSolucion.Informe validacion,
        Map<Integer, Integer> distribucionAnterior,
        Boolean anteriorValida,
        List<ValidadorSolucion.Violacion> violacionesAnterior,
        List<UbicacionDirecta> ubicacionDirecta,
        List<Cambio> cambios) {

    public enum TipoCambio { PERMANECE, CAMBIA, NUEVO, RETIRADO }

    public record Cambio(int invitadoId, String nombre, Integer mesaAnterior, Integer mesaNueva, TipoCambio tipo) {}

    public record OpcionDirecta(int mesaId, int numero, boolean valida, String motivo) {}

    /** Mesas que se probaron para un invitado nuevo SIN mover a nadie. */
    public record UbicacionDirecta(int invitadoId, String nombre, List<OpcionDirecta> mesas) {
        public boolean posible() {
            return mesas.stream().anyMatch(OpcionDirecta::valida);
        }
    }
}
