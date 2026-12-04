package co.hastaquelamesa.motor.dominio;

/** Unión obligatoria: ambos invitados deben compartir mesa. */
public record Union(int a, int b, TipoUnion tipo, String motivo) {
    public Union {
        if (tipo == null) tipo = TipoUnion.FAMILIA;
        motivo = motivo == null ? "" : motivo;
    }
}
