package co.hastaquelamesa.motor.dominio;

/** Incompatibilidad simétrica entre dos invitados (por id). */
public record Conflicto(int a, int b, Gravedad gravedad, String motivo) {
    public Conflicto {
        if (gravedad == null) gravedad = Gravedad.NORMAL;
        motivo = motivo == null ? "" : motivo;
    }
}
