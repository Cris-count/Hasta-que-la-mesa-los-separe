package co.hastaquelamesa.motor.busqueda;

/** Tipo de restricción que provoca una poda. */
public enum Restriccion {
    /** La mesa ya está llena. */
    CAPACIDAD,
    /** El invitado no puede ocupar la zona de esa mesa. */
    UBICACION,
    /** Comparte mesa con alguien con quien tiene conflicto. */
    INCOMPATIBILIDAD,
    /** Conflicto grave con alguien sentado en una mesa vecina. */
    VECINDAD,
    /** Su unión obligatoria ya está sentada en otra mesa, o su grupo no cabe en esta mesa. */
    UNION,
    /** Poda por costo: esta rama no puede mejorar la mejor solución conocida. */
    COSTO
}
