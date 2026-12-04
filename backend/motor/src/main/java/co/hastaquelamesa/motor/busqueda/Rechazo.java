package co.hastaquelamesa.motor.busqueda;

/**
 * Motivo por el que una opción (invitado, mesa) no es válida.
 * {@code otro} es el índice del invitado involucrado, o -1.
 */
public record Rechazo(Restriccion restriccion, int otro, String detalle) {
}
