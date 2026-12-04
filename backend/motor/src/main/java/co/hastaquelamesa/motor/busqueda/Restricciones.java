package co.hastaquelamesa.motor.busqueda;

import co.hastaquelamesa.motor.problema.Problema;

/**
 * esValida: comprueba si el invitado g puede sentarse en la mesa dada
 * CONSIDERANDO SOLO LOS INVITADOS YA ASIGNADOS (asignación parcial).
 *
 * Validaciones parciales (seguras: nunca descartan una solución válida):
 *  1. Ubicación: la zona de la mesa está permitida para g.
 *  2. Capacidad: ocupacion[mesa] < capacidad[mesa].
 *  3. Incompatibilidad: nadie ya sentado en la mesa tiene conflicto con g.
 *  4. Vecindad: nadie ya sentado en una mesa vecina tiene conflicto GRAVE con g.
 *  5. Unión: si un compañero de unión ya está sentado, debe estar en esta mesa.
 *  6. Unión anticipada: g y los miembros de su grupo que AÚN no tienen mesa
 *     deben caber juntos en esta mesa (todos terminarán aquí).
 * Una unión con alguien todavía sin mesa NO se rechaza: se comprueba cuando
 * ese compañero se asigne.
 */
public final class Restricciones {
    private final Problema p;

    public Restricciones(Problema p) {
        this.p = p;
    }

    /**
     * @param mesaDe     mesa de cada invitado (por índice de invitado), -1 si no tiene
     * @param ocupacion  ocupación actual de cada mesa
     * @param sinMesa    cantidad de miembros SIN mesa de cada grupo de unión
     * @return null si es válida; el motivo de la poda en caso contrario
     */
    public Rechazo esValida(int g, int mesa, int[] mesaDe, int[] ocupacion, int[] sinMesa) {
        if (!p.permitida[g][mesa])
            return new Rechazo(Restriccion.UBICACION, -1, p.nombre[g] + " no puede ocupar la zona de la mesa " + p.numeroMesa[mesa]);
        if (ocupacion[mesa] >= p.capacidad[mesa])
            return new Rechazo(Restriccion.CAPACIDAD, -1, "La mesa " + p.numeroMesa[mesa] + " está llena");
        for (int h = 0; h < p.n; h++) {
            int t = mesaDe[h];
            if (t < 0 || h == g) continue;
            int c = p.conflictos[g][h];
            if (c > 0 && t == mesa)
                return new Rechazo(Restriccion.INCOMPATIBILIDAD, h, "Conflicto con " + p.nombre[h] + " en la mesa " + p.numeroMesa[mesa]);
            if (c == 2 && p.mesasVecinas[mesa][t])
                return new Rechazo(Restriccion.VECINDAD, h, "Conflicto grave con " + p.nombre[h] + ", sentado en la mesa vecina " + p.numeroMesa[t]);
            if (p.juntos[g][h] && t != mesa)
                return new Rechazo(Restriccion.UNION, h, "Debe compartir mesa con " + p.nombre[h] + ", que está en la mesa " + p.numeroMesa[t]);
        }
        int grupo = p.componente[g];
        int necesarios = sinMesa[grupo];
        if (mesaDe[g] < 0 && ocupacion[mesa] + necesarios > p.capacidad[mesa])
            return new Rechazo(Restriccion.UNION, -1, "Su grupo de unión (" + necesarios + " sin mesa) no cabe en la mesa " + p.numeroMesa[mesa]);
        return null;
    }
}
