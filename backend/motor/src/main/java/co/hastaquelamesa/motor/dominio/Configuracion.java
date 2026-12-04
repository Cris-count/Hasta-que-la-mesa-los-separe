package co.hastaquelamesa.motor.dominio;

import java.util.List;

/** Datos completos del problema tal como los envía el frontend. */
public record Configuracion(
        List<Invitado> invitados,
        List<Mesa> mesas,
        List<Conflicto> conflictos,
        List<Union> uniones,
        List<ReglaUbicacion> reglasUbicacion) {
    public Configuracion {
        invitados = invitados == null ? List.of() : List.copyOf(invitados);
        mesas = mesas == null ? List.of() : List.copyOf(mesas);
        conflictos = conflictos == null ? List.of() : List.copyOf(conflictos);
        uniones = uniones == null ? List.of() : List.copyOf(uniones);
        reglasUbicacion = reglasUbicacion == null ? List.of() : List.copyOf(reglasUbicacion);
    }
}
