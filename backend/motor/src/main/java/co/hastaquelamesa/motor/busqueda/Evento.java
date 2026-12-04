package co.hastaquelamesa.motor.busqueda;

/**
 * Evento real emitido por el motor durante la búsqueda.
 *
 * @param paso        número de evento (0, 1, 2…), en orden de emisión
 * @param tipo        tipo de evento
 * @param pos         posición en el orden de búsqueda (-1 si no aplica)
 * @param invitadoId  id estable del invitado (-1 si no aplica)
 * @param mesaId      id estable de la mesa (-1 si no aplica)
 * @param profundidad profundidad de la llamada recursiva
 * @param nodo        identificador del nodo del árbol (la llamada recursiva)
 * @param padre       nodo padre (-1 en la raíz)
 * @param restriccion restricción que provocó una poda (null si no aplica)
 * @param motivo      explicación en español
 * @param referencia  método y bloque del código Java que lo produjo
 * @param sol         copia de sol[] por posición (null si no aplica)
 * @param costo       movimientos acumulados en la rama
 */
public record Evento(long paso, TipoEvento tipo, int pos, int invitadoId, int mesaId, int profundidad,
                     long nodo, long padre, Restriccion restriccion, String motivo, String referencia,
                     int[] sol, int costo) {
}
