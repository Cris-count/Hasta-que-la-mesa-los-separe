package co.hastaquelamesa.motor.dominio;

import java.util.List;

/** Mesa de invitados. La mesa de los novios no participa en la distribución. */
public record Mesa(int id, int numero, int capacidad, Zona zona, List<Integer> vecinas) {
    public Mesa {
        vecinas = vecinas == null ? List.of() : List.copyOf(vecinas);
    }
}
