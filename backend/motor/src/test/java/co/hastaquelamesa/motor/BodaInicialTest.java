package co.hastaquelamesa.motor;

import co.hastaquelamesa.motor.aplicacion.EstadoResultado;
import co.hastaquelamesa.motor.aplicacion.Respuesta;
import co.hastaquelamesa.motor.aplicacion.ServicioDistribucion;
import co.hastaquelamesa.motor.busqueda.Opciones;
import co.hastaquelamesa.motor.dominio.*;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Universo real de la boda (40 invitados, 8 mesas de 6). Las cifras se imprimen
 * para el informe de pruebas; las aserciones solo comprueban propiedades.
 */
class BodaInicialTest {
    private final ServicioDistribucion s = new ServicioDistribucion();

    private static void informe(String nombre, Respuesta r) {
        System.out.printf("[%s] estado=%s movimientos=%d llamadas=%d opciones=%d asignaciones=%d podas=%d (cap=%d inc=%d uni=%d ubi=%d vec=%d costo=%d) retrocesos=%d profMax=%d soluciones=%d ms=%d eventos=%d/%d%n",
                nombre, r.estado(), r.movimientos(), r.metricas().llamadasRecursivas, r.metricas().opcionesEvaluadas, r.metricas().asignaciones,
                r.metricas().podasTotales(), r.metricas().podasCapacidad, r.metricas().podasIncompatibilidad, r.metricas().podasUnion,
                r.metricas().podasUbicacion, r.metricas().podasVecindad, r.metricas().podasCosto, r.metricas().retrocesos,
                r.metricas().profundidadMaxima, r.metricas().soluciones, r.metricas().milisegundos, r.eventos().size(), r.eventosTotales());
    }

    @Test
    void escenarioA_distribucionInicialValida() {
        Respuesta r = s.resolver(Cfg.bodaInicial().build(), Opciones.solucionInicial(), null);
        informe("A optimizado", r);
        assertEquals(EstadoResultado.SOLUCION_ENCONTRADA, r.estado(), r.mensaje());
        assertEquals(40, r.distribucion().size());
        assertTrue(r.validacion().valida(), () -> r.validacion().violaciones().toString());
    }

    @Test
    void escenarioA_versionBasicaParaComparar() {
        Respuesta r = s.resolverBasico(Cfg.bodaInicial().build(), 50_000_000);
        informe("A básico", r);
        assertNotEquals(EstadoResultado.ENTRADA_INVALIDA, r.estado());
        if (r.distribucion() != null) assertTrue(r.validacion().valida());
    }

    private Respuesta conInvitado(Cfg c, Map<Integer, Integer> antes, String nombre) {
        Respuesta r = s.reorganizar(c.build(), antes, Opciones.reorganizacion(), null);
        informe(nombre, r);
        assertNotEquals(EstadoResultado.ERROR_INTERNO, r.estado());
        if (r.distribucion() != null) assertTrue(r.validacion().valida());
        return r;
    }

    @Test
    void escenarioD_cristina() {
        Respuesta inicial = s.resolver(Cfg.bodaInicial().build(), Opciones.solucionInicial(), null);
        Cfg c = Cfg.bodaInicial();
        c.invitado(100, "Cristina", false);
        c.conflicto(100, 0).conflicto(100, 1).conflicto(100, 2);
        c.uniones.add(new Union(100, 35, TipoUnion.FAMILIA, "Debe compartir mesa con Alejandra"));
        c.regla(100, ModoUbicacion.EVITAR, Zona.CERCA_NOVIOS);
        Respuesta r = conInvitado(c, inicial.distribucion(), "D Cristina");
        System.out.println("[D Cristina] ubicación directa posible = " + r.ubicacionDirecta().get(0).posible());
        assertTrue(r.estado() == EstadoResultado.OPTIMO_DEMOSTRADO || r.estado() == EstadoResultado.SOLUCION_SIN_OPTIMALIDAD
                || r.estado() == EstadoResultado.SIN_SOLUCION);
    }

    @Test
    void escenarioB_invitadoSinConflictos() {
        Respuesta inicial = s.resolver(Cfg.bodaInicial().build(), Opciones.solucionInicial(), null);
        Cfg c = Cfg.bodaInicial().invitado(101, "Invitado tranquilo", false);
        Respuesta r = conInvitado(c, inicial.distribucion(), "B sin conflictos");
        assertEquals(EstadoResultado.OPTIMO_DEMOSTRADO, r.estado());
        assertEquals(0, r.movimientos());
    }

    @Test
    void escenarioF_capacidadAgotada() {
        Cfg c = Cfg.bodaInicial();
        for (int i = 0; i < 9; i++) c.invitado(200 + i, "Extra " + i, false);
        Respuesta r = s.resolver(c.build(), Opciones.solucionInicial(), null);
        assertEquals(EstadoResultado.SIN_SOLUCION, r.estado());
        assertTrue(r.hallazgos().stream().anyMatch(h -> h.codigo().equals("CAPACIDAD_INSUFICIENTE")));
    }
}
