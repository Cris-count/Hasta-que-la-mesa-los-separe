package co.hastaquelamesa.motor.problema;

import java.util.List;

/**
 * Resultado del análisis previo de una configuración.
 * ERROR: entrada inválida (no se puede construir el problema).
 * IMPOSIBLE: el problema está bien formado pero se DEMUESTRA que no tiene solución.
 * ADVERTENCIA: dato corregido o sospechoso que no impide buscar.
 */
public record Hallazgo(Tipo tipo, String codigo, String mensaje, List<Integer> invitados) {
    public enum Tipo { ERROR, IMPOSIBLE, ADVERTENCIA }

    public Hallazgo {
        invitados = invitados == null ? List.of() : List.copyOf(invitados);
    }
}
