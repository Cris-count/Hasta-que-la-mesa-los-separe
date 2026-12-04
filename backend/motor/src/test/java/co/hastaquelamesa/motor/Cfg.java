package co.hastaquelamesa.motor;

import co.hastaquelamesa.motor.dominio.*;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

/** Constructor fluido de configuraciones para las pruebas. */
public final class Cfg {
    public final List<Invitado> invitados = new ArrayList<>();
    public final List<Mesa> mesas = new ArrayList<>();
    public final List<Conflicto> conflictos = new ArrayList<>();
    public final List<Union> uniones = new ArrayList<>();
    public final List<ReglaUbicacion> reglas = new ArrayList<>();

    public static Cfg nueva() { return new Cfg(); }

    public Cfg invitados(int n) {
        for (int i = 0; i < n; i++) invitado(invitados.size(), "I" + invitados.size(), false);
        return this;
    }

    public Cfg invitado(int id, String nombre, boolean menor) {
        invitados.add(new Invitado(id, nombre, menor));
        return this;
    }

    public Cfg mesa(int capacidad, Zona zona, Integer... vecinas) {
        int id = mesas.size();
        mesas.add(new Mesa(id, id + 1, capacidad, zona, List.of(vecinas)));
        return this;
    }

    public Cfg mesa(int capacidad) { return mesa(capacidad, Zona.CENTRO); }

    public Cfg conflicto(int a, int b) { conflictos.add(new Conflicto(a, b, Gravedad.NORMAL, "prueba")); return this; }
    public Cfg grave(int a, int b) { conflictos.add(new Conflicto(a, b, Gravedad.GRAVE, "prueba grave")); return this; }
    public Cfg union(int a, int b) { uniones.add(new Union(a, b, TipoUnion.PAREJA, "prueba")); return this; }
    public Cfg menor(int menor, int adulto) { uniones.add(new Union(menor, adulto, TipoUnion.MENOR, "prueba")); return this; }
    public Cfg regla(int g, ModoUbicacion modo, Zona z) { reglas.add(new ReglaUbicacion(g, modo, z, "prueba")); return this; }

    public Configuracion build() {
        return new Configuracion(invitados, mesas, conflictos, uniones, reglas);
    }

    /** Universo inicial exportado desde los datos del frontend (tools/export-wedding.mjs). */
    public static Cfg bodaInicial() {
        try (InputStream in = Cfg.class.getResourceAsStream("/boda-inicial.json")) {
            JsonNode raiz = new ObjectMapper().readTree(in);
            Cfg c = new Cfg();
            for (JsonNode i : raiz.get("invitados")) c.invitado(i.get("id").asInt(), i.get("nombre").asString(), i.get("esMenor").asBoolean());
            for (JsonNode m : raiz.get("mesas")) {
                List<Integer> v = new ArrayList<>();
                m.get("vecinas").forEach(x -> v.add(x.asInt()));
                c.mesas.add(new Mesa(m.get("id").asInt(), m.get("numero").asInt(), m.get("capacidad").asInt(), Zona.valueOf(m.get("zona").asString()), v));
            }
            for (JsonNode x : raiz.get("conflictos"))
                c.conflictos.add(new Conflicto(x.get("a").asInt(), x.get("b").asInt(), Gravedad.valueOf(x.get("gravedad").asString()), x.get("motivo").asString()));
            for (JsonNode x : raiz.get("uniones"))
                c.uniones.add(new Union(x.get("a").asInt(), x.get("b").asInt(), TipoUnion.valueOf(x.get("tipo").asString()), x.get("motivo").asString()));
            for (JsonNode x : raiz.get("reglasUbicacion"))
                c.reglas.add(new ReglaUbicacion(x.get("invitado").asInt(), ModoUbicacion.valueOf(x.get("modo").asString()), Zona.valueOf(x.get("zona").asString()), x.get("motivo").asString()));
            return c;
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo leer boda-inicial.json", e);
        }
    }
}
