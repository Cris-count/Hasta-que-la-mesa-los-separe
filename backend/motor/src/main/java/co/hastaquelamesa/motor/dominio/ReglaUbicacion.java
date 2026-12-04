package co.hastaquelamesa.motor.dominio;

/** Restricción de ubicación de un invitado respecto a una zona. */
public record ReglaUbicacion(int invitado, ModoUbicacion modo, Zona zona, String motivo) {
    public ReglaUbicacion {
        motivo = motivo == null ? "" : motivo;
    }
}
