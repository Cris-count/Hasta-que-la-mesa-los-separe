package co.hastaquelamesa.motor.busqueda;

/** Cómo terminó una búsqueda. Nunca se confunde un límite con «sin solución». */
public enum EstadoBusqueda {
    /** Se encontró una solución válida (modo primera solución). */
    SOLUCION_ENCONTRADA,
    /** Se recorrió todo el árbol podado: la mejor solución es óptima (mínimo de movimientos demostrado). */
    OPTIMO_DEMOSTRADO,
    /** Hay solución válida, pero un límite interrumpió la búsqueda antes de demostrar el óptimo. */
    SOLUCION_SIN_OPTIMALIDAD,
    /** Se recorrió todo el árbol podado sin encontrar solución: está demostrado que no existe. */
    SIN_SOLUCION,
    /** Un límite interrumpió la búsqueda sin conocer ninguna solución (NO significa que no exista). */
    LIMITE_SIN_SOLUCION,
    /** La búsqueda fue cancelada. */
    CANCELADO
}
