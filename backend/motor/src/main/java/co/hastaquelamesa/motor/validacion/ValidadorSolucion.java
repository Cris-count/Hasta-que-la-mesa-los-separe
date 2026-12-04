package co.hastaquelamesa.motor.validacion;

import co.hastaquelamesa.motor.dominio.*;

import java.util.*;

/**
 * Validación INDEPENDIENTE de una distribución completa, escrita a partir de
 * la configuración original (ids), sin reutilizar el código de la búsqueda.
 * Se usa para comprobar cada solución del motor y la distribución anterior
 * cuando cambian las restricciones.
 */
public final class ValidadorSolucion {

    public record Violacion(String restriccion, String mensaje, List<Integer> invitados) {}

    public record Informe(boolean valida, boolean completa, List<Violacion> violaciones) {}

    private ValidadorSolucion() {}

    /**
     * @param distribucion id de invitado → id de mesa
     * @param exigirCompleta si todos los invitados deben tener mesa
     */
    public static Informe validar(Configuracion cfg, Map<Integer, Integer> distribucion, boolean exigirCompleta) {
        List<Violacion> v = new ArrayList<>();
        Map<Integer, Invitado> invitados = new HashMap<>();
        cfg.invitados().forEach(i -> invitados.put(i.id(), i));
        Map<Integer, Mesa> mesas = new HashMap<>();
        cfg.mesas().forEach(m -> mesas.put(m.id(), m));

        for (Map.Entry<Integer, Integer> e : distribucion.entrySet()) {
            if (!invitados.containsKey(e.getKey()))
                v.add(new Violacion("INTEGRIDAD", "La distribución incluye un invitado que no existe (" + e.getKey() + ").", List.of(e.getKey())));
            if (e.getValue() == null || !mesas.containsKey(e.getValue()))
                v.add(new Violacion("INTEGRIDAD", "Se usa una mesa inexistente para el invitado " + e.getKey() + ".", List.of(e.getKey())));
        }
        boolean completa = true;
        for (Invitado i : cfg.invitados()) {
            if (!distribucion.containsKey(i.id())) {
                completa = false;
                if (exigirCompleta) v.add(new Violacion("INTEGRIDAD", i.nombre() + " no tiene mesa.", List.of(i.id())));
            }
        }

        Map<Integer, Integer> ocupacion = new HashMap<>();
        for (Map.Entry<Integer, Integer> e : distribucion.entrySet())
            if (invitados.containsKey(e.getKey()) && mesas.containsKey(e.getValue())) ocupacion.merge(e.getValue(), 1, Integer::sum);
        for (Mesa m : cfg.mesas()) {
            int o = ocupacion.getOrDefault(m.id(), 0);
            if (o > m.capacidad())
                v.add(new Violacion("CAPACIDAD", "La mesa " + m.numero() + " tiene " + o + " invitados y su capacidad es " + m.capacidad() + ".", List.of()));
        }

        for (Conflicto c : cfg.conflictos()) {
            Integer ta = mesaValida(distribucion, mesas, c.a()), tb = mesaValida(distribucion, mesas, c.b());
            if (ta == null || tb == null) continue;
            String na = nombreDe(invitados, c.a()), nb = nombreDe(invitados, c.b());
            if (ta.equals(tb))
                v.add(new Violacion("INCOMPATIBILIDAD", na + " y " + nb + " comparten la mesa " + mesas.get(ta).numero() + " y tienen un conflicto (" + c.motivo() + ").", List.of(c.a(), c.b())));
            else if (c.gravedad() == Gravedad.GRAVE && sonVecinas(mesas.get(ta), mesas.get(tb)))
                v.add(new Violacion("VECINDAD", na + " y " + nb + " tienen un conflicto grave y ocupan mesas vecinas (" + mesas.get(ta).numero() + " y " + mesas.get(tb).numero() + ").", List.of(c.a(), c.b())));
        }

        for (Union u : cfg.uniones()) {
            Integer ta = mesaValida(distribucion, mesas, u.a()), tb = mesaValida(distribucion, mesas, u.b());
            if (ta == null || tb == null) continue;
            if (!ta.equals(tb))
                v.add(new Violacion(u.tipo() == TipoUnion.MENOR ? "MENOR" : "UNION",
                        nombreDe(invitados, u.a()) + " y " + nombreDe(invitados, u.b()) + " deben compartir mesa y están separados.", List.of(u.a(), u.b())));
        }

        for (ReglaUbicacion r : cfg.reglasUbicacion()) {
            Integer t = mesaValida(distribucion, mesas, r.invitado());
            if (t == null) continue;
            boolean enZona = mesas.get(t).zona() == r.zona();
            if ((r.modo() == ModoUbicacion.EVITAR && enZona) || (r.modo() == ModoUbicacion.SOLO && !enZona))
                v.add(new Violacion("UBICACION", nombreDe(invitados, r.invitado()) + " no puede ocupar la mesa " + mesas.get(t).numero() + " (" + r.motivo() + ").", List.of(r.invitado())));
        }
        return new Informe(v.isEmpty() && (completa || !exigirCompleta), completa, List.copyOf(v));
    }

    private static Integer mesaValida(Map<Integer, Integer> d, Map<Integer, Mesa> mesas, int invitado) {
        Integer t = d.get(invitado);
        return t != null && mesas.containsKey(t) ? t : null;
    }

    private static boolean sonVecinas(Mesa a, Mesa b) {
        return a.vecinas().contains(b.id()) || b.vecinas().contains(a.id());
    }

    private static String nombreDe(Map<Integer, Invitado> inv, int id) {
        Invitado i = inv.get(id);
        return i == null ? "#" + id : i.nombre();
    }
}
