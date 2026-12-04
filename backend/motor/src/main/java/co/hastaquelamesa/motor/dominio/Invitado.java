package co.hastaquelamesa.motor.dominio;

/** Invitado con identificador estable (nunca su posición en un arreglo). */
public record Invitado(int id, String nombre, boolean esMenor) {
    public Invitado {
        nombre = nombre == null ? "" : nombre.trim();
    }
}
