
package co.hastaquelamesa.motor.problema;

import co.hastaquelamesa.motor.dominio.*;
import java.util.*;

/**
 * Valida la configuración y construye el {@link Problema}.
 * Detecta entradas inválidas y contradicciones que DEMUESTRAN
 * que no existe solución.
 */
public final class ConstructorProblema {

    public record Resultado(Problema problema, List<Hallazgo> hallazgos) {

        public boolean hayErrores() {
            return hallazgos.stream()
                    .anyMatch(h -> h.tipo() == Hallazgo.Tipo.ERROR);
        }

        public boolean esImposible() {
            return hallazgos.stream()
                    .anyMatch(h -> h.tipo() == Hallazgo.Tipo.IMPOSIBLE);
        }
    }

    private ConstructorProblema() {}

    public static Resultado construir(Configuracion cfg) {

        List<Hallazgo> h = new ArrayList<>();
        List<Invitado> invs = cfg.invitados();
        List<Mesa> mesas = cfg.mesas();

        int n = invs.size();
        int m = mesas.size();

        Map<Integer, Integer> gi = new HashMap<>();

        for (int g = 0; g < n; g++) {
            if (gi.put(invs.get(g).id(), g) != null)
                h.add(error(
                        "INVITADO_DUPLICADO",
                        "El id de invitado " + invs.get(g).id()
                                + " está repetido.",
                        List.of(invs.get(g).id())
                ));
        }

        Map<Integer, Integer> ti = new HashMap<>();

        for (int t = 0; t < m; t++) {

            Mesa me = mesas.get(t);

            if (ti.put(me.id(), t) != null)
                h.add(error(
                        "MESA_DUPLICADA",
                        "El id de mesa " + me.id() + " está repetido.",
                        List.of()
                ));

            if (me.capacidad() < 0)
                h.add(error(
                        "CAPACIDAD_NEGATIVA",
                        "La mesa " + me.numero()
                                + " tiene capacidad negativa.",
                        List.of()
                ));

            if (me.zona() == null)
                h.add(error(
                        "MESA_SIN_ZONA",
                        "La mesa " + me.numero() + " no tiene zona.",
                        List.of()
                ));
        }

        if (m == 0 && n > 0)
            h.add(imposible(
                    "SIN_MESAS",
                    "Hay invitados pero ninguna mesa.",
                    List.of()
            ));

        // Construcción de matrices de restricciones
        int[][] conf = new int[n][n];
        String[][] motivo = new String[n][n];
        boolean[][] juntos = new boolean[n][n];
        boolean[][] vecinas = new boolean[m][m];
        boolean[][] permitida = new boolean[n][m];

        for (boolean[] fila : permitida)
            Arrays.fill(fila, true);

        // Construcción de las relaciones de vecindad
        for (int t = 0; t < m; t++) {

            for (int v : mesas.get(t).vecinas()) {

                Integer u = ti.get(v);

                if (u == null) {

                    h.add(error(
                            "VECINA_INEXISTENTE",
                            "La mesa " + mesas.get(t).numero()
                                    + " declara como vecina una mesa inexistente ("
                                    + v + ").",
                            List.of()
                    ));

                } else if (u == t) {

                    h.add(advertencia(
                            "VECINA_PROPIA",
                            "La mesa " + mesas.get(t).numero()
                                    + " se declara vecina de sí misma; se ignora.",
                            List.of()
                    ));

                } else {

                    if (!mesas.get(u).vecinas()
                            .contains(mesas.get(t).id())) {

                        h.add(advertencia(
                                "VECINDAD_ASIMETRICA",
                                "Las mesas " + mesas.get(t).numero()
                                        + " y " + mesas.get(u).numero()
                                        + " se consideran vecinas aunque solo una lo declara.",
                                List.of()
                        ));
                    }

                    vecinas[t][u] = vecinas[u][t] = true;
                }
            }
        }

        // Construcción de los conflictos originales
        for (Conflicto c : cfg.conflictos()) {

            Integer a = gi.get(c.a());
            Integer b = gi.get(c.b());

            if (a == null || b == null) {

                h.add(error(
                        "CONFLICTO_INVALIDO",
                        "Un conflicto referencia un invitado inexistente ("
                                + c.a() + ", " + c.b() + ").",
                        List.of(c.a(), c.b())
                ));

                continue;
            }

            if (a.equals(b)) {

                h.add(error(
                        "CONFLICTO_PROPIO",
                        "Un invitado no puede tener conflicto consigo mismo ("
                                + c.a() + ").",
                        List.of(c.a())
                ));

                continue;
            }

            int nivel = c.gravedad() == Gravedad.GRAVE ? 2 : 1;

            if (conf[a][b] != 0) {

                h.add(advertencia(
                        "CONFLICTO_DUPLICADO",
                        "El conflicto entre " + invs.get(a).nombre()
                                + " y " + invs.get(b).nombre()
                                + " está repetido; se conserva la gravedad mayor.",
                        List.of(c.a(), c.b())
                ));
            }

            if (nivel >= conf[a][b]) {
                motivo[a][b] = motivo[b][a] = c.motivo();
            }

            conf[a][b] = conf[b][a] =
                    Math.max(conf[a][b], nivel);
        }

        // ==========================================
        // NUEVO CAMBIO: FERNANDO ODIA A TODOS
        // ==========================================

        for (int g = 0; g < n; g++) {

            if ("Fernando".equalsIgnoreCase(invs.get(g).nombre())) {

                for (int i = 0; i < n; i++) {

                    // Evitar conflicto consigo mismo
                    if (i != g) {

                        // Conflicto grave y bidireccional
                        conf[g][i] = 2;
                        conf[i][g] = 2;

                        motivo[g][i] =
                                "Fernando tiene conflicto con todos";

                        motivo[i][g] =
                                "Fernando tiene conflicto con todos";
                    }
                }
            }
        }

        // ==========================================
        // FIN DEL NUEVO CAMBIO
        // ==========================================

        // Construcción de las uniones
        for (Union u : cfg.uniones()) {

            Integer a = gi.get(u.a());
            Integer b = gi.get(u.b());

            if (a == null || b == null) {

                h.add(error(
                        "UNION_INVALIDA",
                        "Una unión referencia un invitado inexistente ("
                                + u.a() + ", " + u.b() + ").",
                        List.of(u.a(), u.b())
                ));

                continue;
            }

            if (a.equals(b)) {

                h.add(error(
                        "UNION_PROPIA",
                        "Un invitado no puede tener una unión consigo mismo.",
                        List.of(u.a())
                ));

                continue;
            }

            juntos[a][b] = juntos[b][a] = true;
        }

        // Restricciones de ubicación
        for (ReglaUbicacion r : cfg.reglasUbicacion()) {

            Integer g = gi.get(r.invitado());

            if (g == null || r.modo() == null || r.zona() == null) {

                h.add(error(
                        "REGLA_INVALIDA",
                        "Una regla de ubicación es inválida o referencia un invitado inexistente ("
                                + r.invitado() + ").",
                        List.of(r.invitado())
                ));

                continue;
            }

            for (int t = 0; t < m; t++) {

                boolean enZona = mesas.get(t).zona() == r.zona();

                if (r.modo() == ModoUbicacion.EVITAR && enZona)
                    permitida[g][t] = false;

                if (r.modo() == ModoUbicacion.SOLO && !enZona)
                    permitida[g][t] = false;
            }
        }

        // Menores: deben tener un adulto responsable
        for (int g = 0; g < n; g++) {

            if (!invs.get(g).esMenor())
                continue;

            boolean tieneAdulto = false;

            for (Union u : cfg.uniones()) {

                if (u.tipo() != TipoUnion.MENOR)
                    continue;

                Integer a = gi.get(u.a());
                Integer b = gi.get(u.b());

                if (a == null || b == null)
                    continue;

                Integer otro = a == g ? b : (b == g ? a : null);

                if (otro != null && !invs.get(otro).esMenor())
                    tieneAdulto = true;
            }

            if (!tieneAdulto) {

                h.add(error(
                        "MENOR_SIN_RESPONSABLE",
                        invs.get(g).nombre()
                                + " es menor de edad y no tiene un adulto responsable registrado.",
                        List.of(invs.get(g).id())
                ));
            }
        }

        boolean errores = h.stream()
                .anyMatch(x -> x.tipo() == Hallazgo.Tipo.ERROR);

        if (errores)
            return new Resultado(null, List.copyOf(h));

        // Construcción de los arreglos de invitados
        int[] idInv = new int[n];
        String[] nombres = new String[n];
        boolean[] menor = new boolean[n];

        for (int g = 0; g < n; g++) {

            idInv[g] = invs.get(g).id();
            nombres[g] = invs.get(g).nombre();
            menor[g] = invs.get(g).esMenor();
        }

        // Construcción de los arreglos de mesas
        int[] idMesa = new int[m];
        int[] num = new int[m];
        int[] cap = new int[m];

        for (int t = 0; t < m; t++) {

            idMesa[t] = mesas.get(t).id();
            num[t] = mesas.get(t).numero();
            cap[t] = mesas.get(t).capacidad();
        }

        Problema p = new Problema(
                idInv,
                nombres,
                menor,
                idMesa,
                num,
                cap,
                conf,
                motivo,
                juntos,
                vecinas,
                permitida
        );

        diagnosticarImposibles(p, h);

        return new Resultado(p, List.copyOf(h));
    }

    /**
     * Contradicciones que demuestran la ausencia de solución.
     */
    static void diagnosticarImposibles(
            Problema p, List<Hallazgo> h) {

        if (p.n > p.capacidadTotal()) {

            h.add(imposible(
                    "CAPACIDAD_INSUFICIENTE",
                    "Hay " + p.n + " invitados y solo "
                            + p.capacidadTotal() + " puestos.",
                    List.of()
            ));
        }

        int maxCap = 0;

        for (int c : p.capacidad)
            maxCap = Math.max(maxCap, c);

        for (int[] grupo : p.miembros) {

            List<Integer> ids = new ArrayList<>();

            for (int g : grupo)
                ids.add(p.idInvitado[g]);

            for (int i = 0; i < grupo.length; i++) {

                for (int j = i + 1; j < grupo.length; j++) {

                    if (p.conflictos[grupo[i]][grupo[j]] > 0) {

                        h.add(imposible(
                                "UNION_CONTRADICTORIA",
                                p.nombre[grupo[i]] + " y "
                                        + p.nombre[grupo[j]]
                                        + " deben compartir mesa (directa o indirectamente por uniones) pero tienen un conflicto.",
                                List.of(
                                        p.idInvitado[grupo[i]],
                                        p.idInvitado[grupo[j]]
                                )
                        ));
                    }
                }
            }

            if (grupo.length > maxCap && p.m > 0) {

                h.add(imposible(
                        "GRUPO_DEMASIADO_GRANDE",
                        "Un grupo de " + grupo.length
                                + " personas que debe compartir mesa no cabe en ninguna mesa (máximo "
                                + maxCap + ").",
                        ids
                ));
            }

            boolean alguna = false;

            for (int t = 0; t < p.m && !alguna; t++) {

                boolean ok = p.capacidad[t] >= grupo.length;

                for (int g : grupo)
                    ok &= p.permitida[g][t];

                alguna = ok;
            }

            if (!alguna && grupo.length <= maxCap && p.m > 0) {

                String quien = grupo.length == 1
                        ? p.nombre[grupo[0]]
                                + " no tiene ninguna mesa permitida."
                        : "El grupo de unión de "
                                + p.nombre[grupo[0]]
                                + " no tiene ninguna mesa permitida común con capacidad suficiente.";

                h.add(imposible(
                        "SIN_MESA_PERMITIDA",
                        quien,
                        ids
                ));
            }
        }
    }

    private static Hallazgo error(
            String c, String msg, List<Integer> ids) {

        return new Hallazgo(
                Hallazgo.Tipo.ERROR, c, msg, ids
        );
    }

    private static Hallazgo imposible(
            String c, String msg, List<Integer> ids) {

        return new Hallazgo(
                Hallazgo.Tipo.IMPOSIBLE, c, msg, ids
        );
    }

    private static Hallazgo advertencia(
            String c, String msg, List<Integer> ids) {

        return new Hallazgo(
                Hallazgo.Tipo.ADVERTENCIA, c, msg, ids
        );
    }
}
