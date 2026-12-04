package co.hastaquelamesa.motor;

import co.hastaquelamesa.motor.busqueda.BacktrackingBasico;
import co.hastaquelamesa.motor.dominio.*;
import co.hastaquelamesa.motor.problema.ConstructorProblema;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Las cuatro pruebas de escritorio de docs/DESKTOP_TRACE.md. Las tres primeras
 * usan la versión académica y sus contadores se dedujeron a mano; la cuarta
 * usa el motor definitivo y su tabla se transcribió de la traza real que esta
 * prueba imprime. Si el código cambia, esta prueba lo detecta.
 */
@DisplayName("Pruebas de escritorio (DESKTOP_TRACE.md)")
class PruebaEscritorioTest {

    private static List<Invitado> invitados(String... nombres) {
        return java.util.stream.IntStream.range(0, nombres.length).mapToObj(i -> new Invitado(i, nombres[i], false)).toList();
    }

    private static BacktrackingBasico ejecutar(Configuracion cfg) {
        ConstructorProblema.Resultado r = ConstructorProblema.construir(cfg);
        assertFalse(r.hayErrores(), () -> "Configuración inválida: " + r.hallazgos());
        return new BacktrackingBasico(r.problema(), 0);
    }

    @Test
    @DisplayName("1. Con solución: 4 invitados, 2 mesas de 3, conflicto A–B y unión C–D")
    void conSolucion() {
        Configuracion cfg = new Configuracion(invitados("A", "B", "C", "D"),
                List.of(new Mesa(0, 1, 3, Zona.CENTRO, List.of()), new Mesa(1, 2, 3, Zona.CENTRO, List.of())),
                List.of(new Conflicto(0, 1, Gravedad.NORMAL, "discusión")),
                List.of(new Union(2, 3, TipoUnion.PAREJA, "pareja")), List.of());
        BacktrackingBasico b = ejecutar(cfg);
        assertArrayEquals(new int[]{0, 1, 0, 0}, b.resolver());
        assertEquals(5, b.nodos);
        assertEquals(5, b.opciones);
        assertEquals(4, b.asignaciones);
        assertEquals(1, b.podas);
        assertEquals(0, b.retrocesos);
    }

    @Test
    @DisplayName("2. Sin solución: las mismas personas con mesas de 2 obligan a retroceder hasta la raíz")
    void sinSolucion() {
        Configuracion cfg = new Configuracion(invitados("A", "B", "C", "D"),
                List.of(new Mesa(0, 1, 2, Zona.CENTRO, List.of()), new Mesa(1, 2, 2, Zona.CENTRO, List.of())),
                List.of(new Conflicto(0, 1, Gravedad.NORMAL, "discusión")),
                List.of(new Union(2, 3, TipoUnion.PAREJA, "pareja")), List.of());
        BacktrackingBasico b = ejecutar(cfg);
        assertNull(b.resolver());
        assertFalse(b.limiteAlcanzado);
        assertEquals(9, b.nodos);
        assertEquals(18, b.opciones);
        assertEquals(8, b.asignaciones);
        assertEquals(10, b.podas);
        assertEquals(8, b.retrocesos);
    }

    @Test
    @DisplayName("3. Conflicto grave: mesas vecinas en línea 1–2–3, una silla por mesa")
    void conflictoGrave() {
        Configuracion cfg = new Configuracion(invitados("A", "B", "C"),
                List.of(new Mesa(0, 1, 1, Zona.CENTRO, List.of(1)), new Mesa(1, 2, 1, Zona.CENTRO, List.of(0, 2)),
                        new Mesa(2, 3, 1, Zona.CENTRO, List.of(1))),
                List.of(new Conflicto(0, 1, Gravedad.GRAVE, "pelea a gritos")), List.of(), List.of());
        BacktrackingBasico b = ejecutar(cfg);
        assertArrayEquals(new int[]{0, 2, 1}, b.resolver());
        assertEquals(4, b.nodos);
        assertEquals(6, b.opciones);
        assertEquals(3, b.asignaciones);
        assertEquals(3, b.podas);
        assertEquals(0, b.retrocesos);
    }

    /**
     * 4. Reorganización con invitado inesperado (motor DEFINITIVO, mínimos movimientos).
     * A, B en la mesa 1 y C en la mesa 2 (mesas de 2). Llega D, en conflicto con C.
     * A también está en conflicto con C. D no cabe sin mover a nadie; el mínimo es 1.
     * La traza completa se imprime para transcribirla a DESKTOP_TRACE.md.
     */
    @Test
    @DisplayName("4. Reorganización: llega D, en conflicto con C; mínimo de 1 movimiento demostrado")
    void reorganizacionInvitadoInesperado() {
        Configuracion cfg = new Configuracion(invitados("A", "B", "C", "D"),
                List.of(new Mesa(0, 1, 2, Zona.CENTRO, List.of()), new Mesa(1, 2, 2, Zona.CENTRO, List.of())),
                List.of(new Conflicto(0, 2, Gravedad.NORMAL, "rencilla"), new Conflicto(3, 2, Gravedad.NORMAL, "deuda")),
                List.of(), List.of());
        java.util.Map<Integer, Integer> anterior = java.util.Map.of(0, 0, 1, 0, 2, 1);
        co.hastaquelamesa.motor.aplicacion.Respuesta r = new co.hastaquelamesa.motor.aplicacion.ServicioDistribucion()
                .reorganizar(cfg, anterior, co.hastaquelamesa.motor.busqueda.Opciones.reorganizacion(), null);
        for (co.hastaquelamesa.motor.busqueda.Evento e : r.eventos())
            System.out.printf("[ESCRITORIO4] %d %s pos=%d inv=%d mesa=%d nodo=%d padre=%d r=%s costo=%d sol=%s | %s%n",
                    e.paso(), e.tipo(), e.pos(), e.invitadoId(), e.mesaId(), e.nodo(), e.padre(), e.restriccion(), e.costo(),
                    e.sol() == null ? "-" : java.util.Arrays.toString(e.sol()), e.motivo());
        System.out.printf("[ESCRITORIO4] estado=%s mov=%d orden=%s dist=%s llamadas=%d opciones=%d asign=%d podas=%d retro=%d%n",
                r.estado(), r.movimientos(), r.ordenBusqueda(), r.distribucion(), r.metricas().llamadasRecursivas,
                r.metricas().opcionesEvaluadas, r.metricas().asignaciones, r.metricas().podasTotales(), r.metricas().retrocesos);
        assertEquals(co.hastaquelamesa.motor.aplicacion.EstadoResultado.OPTIMO_DEMOSTRADO, r.estado());
        assertEquals(1, r.movimientos());
        assertFalse(r.ubicacionDirecta().get(0).posible());
        assertTrue(r.validacion().valida());
        assertEquals(List.of(2, 0, 3, 1), r.ordenBusqueda());
        assertEquals(java.util.Map.of(0, 0, 1, 1, 2, 1, 3, 0), r.distribucion());
        assertEquals(5, r.metricas().llamadasRecursivas);
        assertEquals(8, r.metricas().opcionesEvaluadas);
        assertEquals(4, r.metricas().asignaciones);
        assertEquals(4, r.metricas().podasTotales());
        assertEquals(1, r.metricas().podasCosto);
        assertEquals(4, r.metricas().retrocesos);
        assertEquals(35, r.eventosTotales());
    }
}
