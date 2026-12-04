package co.hastaquelamesa.motor.busqueda;

import co.hastaquelamesa.motor.Cfg;
import co.hastaquelamesa.motor.aplicacion.EstadoResultado;
import co.hastaquelamesa.motor.aplicacion.Respuesta;
import co.hastaquelamesa.motor.aplicacion.ServicioDistribucion;
import co.hastaquelamesa.motor.dominio.ModoUbicacion;
import co.hastaquelamesa.motor.dominio.Zona;
import co.hastaquelamesa.motor.problema.ConstructorProblema;
import co.hastaquelamesa.motor.problema.Problema;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Traza de la versión académica (BacktrackingBasico + TrazaBasica).
 * La traza solo observa: con o sin eventos, la solución y los contadores son idénticos.
 */
@DisplayName("Traza de la estrategia BASICO")
class TrazaBasicaTest {

    private static Problema problema(Cfg c) {
        return ConstructorProblema.construir(c.build()).problema();
    }

    /** Prueba de escritorio 2 (sin solución): A–B en conflicto, C–D unidos, dos mesas de 2. */
    private static Cfg escritorio2() {
        return Cfg.nueva().invitados(4).mesa(2).mesa(2).conflicto(0, 1).union(2, 3);
    }

    /** Casos variados: con solución, sin solución, vecindad, ubicación y la boda. */
    private static List<Cfg> casos() {
        return List.of(
                Cfg.nueva().invitados(4).mesa(3).mesa(3).conflicto(0, 1).union(2, 3),
                escritorio2(),
                Cfg.nueva().invitados(3).mesa(1, Zona.CENTRO, 1).mesa(1, Zona.CENTRO, 0, 2).mesa(1, Zona.CENTRO, 1).grave(0, 1),
                Cfg.nueva().invitados(5).mesa(2, Zona.CERCA_NOVIOS).mesa(2).mesa(2).conflicto(0, 2).union(3, 4)
                        .regla(1, ModoUbicacion.EVITAR, Zona.CERCA_NOVIOS).grave(1, 3),
                Cfg.nueva().invitados(6).mesa(2).mesa(2).mesa(2).conflicto(0, 1).conflicto(2, 3).union(4, 5).grave(0, 4),
                Cfg.bodaInicial());
    }

    private static long contar(List<Evento> ev, TipoEvento t) {
        return ev.stream().filter(e -> e.tipo() == t).count();
    }

    @Test
    @DisplayName("Cada evento corresponde a una métrica (prueba de escritorio 2, traza completa)")
    void eventosCoincidenConMetricas() {
        BacktrackingBasico b = new BacktrackingBasico(problema(escritorio2()), 0, 0, 10_000, null);
        assertNull(b.resolver());
        List<Evento> ev = b.eventos();
        assertEquals(b.eventosTotales(), ev.size(), "traza completa");
        assertEquals(9, b.nodos);
        assertEquals(b.nodos, contar(ev, TipoEvento.LLAMADA_RECURSIVA));
        assertEquals(b.asignaciones, contar(ev, TipoEvento.ASIGNACION_VALIDA));
        assertEquals(b.podas, contar(ev, TipoEvento.PODA));
        assertEquals(b.retrocesos, contar(ev, TipoEvento.DESHACER_ASIGNACION));
        assertEquals(b.opciones, b.asignaciones + b.podas, "cada opción termina en asignación o en poda");
        assertEquals(b.nodos, contar(ev, TipoEvento.RETROCESO), "sin solución: todas las llamadas se agotan");
        assertEquals(0, contar(ev, TipoEvento.SOLUCION_ENCONTRADA));
        assertEquals(TipoEvento.SEARCH_STARTED, ev.get(0).tipo());
        assertEquals(TipoEvento.SEARCH_FINISHED, ev.get(ev.size() - 1).tipo());
        for (int i = 0; i < ev.size(); i++) assertEquals(i, ev.get(i).paso());
    }

    @Test
    @DisplayName("Cada poda nombra la restricción que falló")
    void podasConMotivo() {
        // Prueba de escritorio 1: la única poda es B en la mesa 1 por su conflicto con A.
        BacktrackingBasico b = new BacktrackingBasico(problema(Cfg.nueva().invitados(4).mesa(3).mesa(3).conflicto(0, 1).union(2, 3)), 0, 0, 1000, null);
        assertArrayEquals(new int[]{0, 1, 0, 0}, b.resolver());
        List<Evento> podas = b.eventos().stream().filter(e -> e.tipo() == TipoEvento.PODA).toList();
        assertEquals(1, podas.size());
        assertEquals(Restriccion.INCOMPATIBILIDAD, podas.get(0).restriccion());
        assertEquals(1, podas.get(0).invitadoId());
        assertEquals(0, podas.get(0).mesaId());
        assertTrue(podas.get(0).motivo().contains("I0"), podas.get(0).motivo());
        assertEquals("BacktrackingBasico.esValida", podas.get(0).referencia());

        for (Cfg c : casos()) {
            BacktrackingBasico x = new BacktrackingBasico(problema(c), 0, 0, 20_000, null);
            x.resolver();
            for (Evento e : x.eventos())
                if (e.tipo() == TipoEvento.PODA) {
                    assertNotNull(e.restriccion());
                    assertNotEquals(Restriccion.COSTO, e.restriccion(), "la versión académica no poda por costo");
                    assertFalse(e.motivo().isBlank());
                }
        }
        // Vecindad y unión aparecen con su nombre.
        BacktrackingBasico v = new BacktrackingBasico(problema(casos().get(2)), 0, 0, 1000, null);
        v.resolver();
        assertTrue(v.eventos().stream().anyMatch(e -> e.restriccion() == Restriccion.VECINDAD));
        BacktrackingBasico u = new BacktrackingBasico(problema(escritorio2()), 0, 0, 1000, null);
        u.resolver();
        assertTrue(u.eventos().stream().anyMatch(e -> e.restriccion() == Restriccion.UNION));
        assertTrue(u.eventos().stream().anyMatch(e -> e.restriccion() == Restriccion.CAPACIDAD));
    }

    @Test
    @DisplayName("Con y sin traza: misma solución y mismos contadores")
    void trazaNoCambiaResultados() {
        for (Cfg c : casos()) {
            Problema p = problema(c);
            BacktrackingBasico sin = new BacktrackingBasico(p, 0);
            BacktrackingBasico con = new BacktrackingBasico(p, 0, 0, 3_000, null);
            assertArrayEquals(sin.resolver(), con.resolver());
            assertEquals(sin.nodos, con.nodos);
            assertEquals(sin.opciones, con.opciones);
            assertEquals(sin.asignaciones, con.asignaciones);
            assertEquals(sin.podas, con.podas);
            assertEquals(sin.retrocesos, con.retrocesos);
            assertEquals(sin.profundidadMaxima, con.profundidadMaxima);
            assertTrue(sin.eventos().isEmpty(), "maxEventos = 0 no guarda eventos");
            assertEquals(sin.eventosTotales(), con.eventosTotales(), "el total emitido no depende de maxEventos");
        }
    }

    @Test
    @DisplayName("Reproducir los eventos reconstruye sol[] y coincide con cada fotografía")
    void reproduccionCoherente() {
        for (Cfg c : casos().subList(0, 5)) {
            Problema p = problema(c);
            BacktrackingBasico b = new BacktrackingBasico(p, 0, 0, 20_000, null);
            b.resolver();
            int[] sol = new int[p.n];
            Arrays.fill(sol, -1);
            java.util.ArrayDeque<Integer> pila = new java.util.ArrayDeque<>();
            for (Evento e : b.eventos()) {
                switch (e.tipo()) {
                    case LLAMADA_RECURSIVA -> {
                        if (!pila.isEmpty()) assertEquals(pila.peek() + 1, e.pos(), "cada llamada es pos + 1");
                        pila.push(e.pos());
                    }
                    case ASIGNACION_VALIDA -> sol[e.pos()] = e.mesaId();
                    case DESHACER_ASIGNACION -> sol[e.pos()] = -1;
                    default -> { }
                }
                if (e.pos() >= 0 && e.tipo() != TipoEvento.LLAMADA_RECURSIVA) assertEquals(pila.peek(), e.pos(), "paso " + e.paso());
                if (e.tipo() == TipoEvento.RETROCESO || e.tipo() == TipoEvento.RETORNO || e.tipo() == TipoEvento.SOLUCION_ENCONTRADA) pila.pop();
                if (e.sol() != null) assertArrayEquals(sol, e.sol(), "paso " + e.paso());
            }
            assertTrue(pila.isEmpty(), "todas las llamadas terminaron");
        }
    }

    @Test
    @DisplayName("Truncamiento: se guardan maxEventos y las métricas siguen exactas")
    void truncamiento() {
        Respuesta r = new ServicioDistribucion().resolverBasico(escritorio2().build(),
                new Opciones(false, false, false, 0, 0, 5), null);
        assertEquals(5, r.eventos().size());
        assertTrue(r.trazaTruncada());
        assertTrue(r.eventosTotales() > 5);
        assertEquals(9, r.metricas().llamadasRecursivas);
        assertEquals(8, r.metricas().retrocesos);

        Respuesta cero = new ServicioDistribucion().resolverBasico(escritorio2().build(),
                new Opciones(false, false, false, 0, 0, 0), null);
        assertTrue(cero.eventos().isEmpty());
        assertEquals(r.eventosTotales(), cero.eventosTotales());
        assertEquals(9, cero.metricas().llamadasRecursivas);
    }

    @Test
    @DisplayName("La boda con traza conserva las cifras de la estrategia básica (19 885 llamadas)")
    void bodaConTraza() {
        Respuesta r = new ServicioDistribucion().resolverBasico(Cfg.bodaInicial().build(), Opciones.solucionInicial(), null);
        assertEquals(EstadoResultado.SOLUCION_ENCONTRADA, r.estado());
        assertEquals(19_885, r.metricas().llamadasRecursivas);
        assertEquals(19_844, r.metricas().retrocesos);
        assertEquals(3_000, r.eventos().size());
        assertTrue(r.trazaTruncada());
        assertTrue(r.validacion().valida());
    }

    @Test
    @DisplayName("Cancelación cooperativa y límite de nodos")
    void cancelacionYLimite() {
        Respuesta c = new ServicioDistribucion().resolverBasico(Cfg.bodaInicial().build(), Opciones.solucionInicial(), new AtomicBoolean(true));
        assertEquals(EstadoResultado.CANCELADO, c.estado());
        assertNull(c.distribucion());
        assertEquals(TipoEvento.SEARCH_CANCELLED, c.eventos().get(c.eventos().size() - 2).tipo());

        Respuesta l = new ServicioDistribucion().resolverBasico(Cfg.bodaInicial().build(),
                Opciones.solucionInicial().conLimites(0, 100, 50), null);
        assertEquals(EstadoResultado.LIMITE_SIN_SOLUCION, l.estado());
        assertEquals(101, l.metricas().llamadasRecursivas);
    }

    @Test
    @DisplayName("Sin solución: el estado compartido queda restaurado")
    void restauracion() {
        BacktrackingBasico b = new BacktrackingBasico(problema(escritorio2()), 0, 0, 100, null);
        assertNull(b.resolver());
        assertTrue(Arrays.stream(b.solActual()).allMatch(x -> x == -1));
        assertTrue(Arrays.stream(b.ocupacionActual()).allMatch(x -> x == 0));
    }
}
