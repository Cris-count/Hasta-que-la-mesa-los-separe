package co.hastaquelamesa.motor.aplicacion;

/** Estado final de una solicitud al motor. */
public enum EstadoResultado {
    /** Solución válida (modo primera solución). */
    SOLUCION_ENCONTRADA,
    /** Solución con el mínimo de movimientos DEMOSTRADO. */
    OPTIMO_DEMOSTRADO,
    /** Solución válida; un límite impidió demostrar que es la de menos movimientos. */
    SOLUCION_SIN_OPTIMALIDAD,
    /** Demostrado que no existe solución (por análisis previo o por búsqueda completa). */
    SIN_SOLUCION,
    /** Se alcanzó un límite sin conocer solución: NO es una demostración de imposibilidad. */
    LIMITE_SIN_SOLUCION,
    /** Búsqueda cancelada. */
    CANCELADO,
    /** La solicitud tiene datos inválidos. */
    ENTRADA_INVALIDA,
    /** Error inesperado del servidor. */
    ERROR_INTERNO
}
