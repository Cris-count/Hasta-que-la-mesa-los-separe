package co.hastaquelamesa.motor.busqueda;

/**
 * Contadores exactos de una búsqueda (no dependen del límite de eventos).
 *  - llamadasRecursivas: invocaciones de backtracking(pos), incluida la inicial (= nodos del árbol visitados).
 *  - opcionesEvaluadas: pares (invitado, mesa) sometidos a esValida.
 *  - asignaciones: veces que se escribió sol[pos] = mesa.
 *  - podas*: opciones o ramas descartadas, por restricción.
 *  - retrocesos: asignaciones deshechas (sol[pos] = -1 tras volver de la recursión).
 *  - profundidadMaxima: mayor pos alcanzada.
 *  - soluciones: soluciones completas encontradas (casos base alcanzados).
 */
public final class Metricas {
    public long llamadasRecursivas;
    public long opcionesEvaluadas;
    public long asignaciones;
    public long podasCapacidad;
    public long podasIncompatibilidad;
    public long podasUnion;
    public long podasUbicacion;
    public long podasVecindad;
    public long podasCosto;
    /** Solo en la versión académica, que no distingue el tipo de restricción. */
    public long podasSinClasificar;
    public long retrocesos;
    public int profundidadMaxima;
    public long soluciones;
    public int mejorCosto = -1;
    public long milisegundos;

    public long podasTotales() {
        return podasCapacidad + podasIncompatibilidad + podasUnion + podasUbicacion + podasVecindad + podasCosto + podasSinClasificar;
    }

    void contarPoda(Restriccion r) {
        switch (r) {
            case CAPACIDAD -> podasCapacidad++;
            case INCOMPATIBILIDAD -> podasIncompatibilidad++;
            case UNION -> podasUnion++;
            case UBICACION -> podasUbicacion++;
            case VECINDAD -> podasVecindad++;
            case COSTO -> podasCosto++;
        }
    }
}
