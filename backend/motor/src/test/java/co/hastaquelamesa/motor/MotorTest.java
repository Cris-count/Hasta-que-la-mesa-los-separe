package co.hastaquelamesa.motor;

import co.hastaquelamesa.motor.aplicacion.EstadoResultado;
import co.hastaquelamesa.motor.aplicacion.Respuesta;
import co.hastaquelamesa.motor.aplicacion.ServicioDistribucion;
import co.hastaquelamesa.motor.busqueda.Evento;
import co.hastaquelamesa.motor.busqueda.Opciones;
import co.hastaquelamesa.motor.busqueda.TipoEvento;
import co.hastaquelamesa.motor.dominio.*;
import co.hastaquelamesa.motor.problema.Hallazgo;
import co.hastaquelamesa.motor.validacion.ValidadorSolucion;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;

class MotorTest {
    private final ServicioDistribucion s = new ServicioDistribucion();

    private Respuesta resolver(Cfg c) {
        return s.resolver(c.build(), Opciones.solucionInicial(), null);
    }

    private Respuesta reorganizar(Cfg c, Map<Integer, Integer> anterior) {
        return s.reorganizar(c.build(), anterior, Opciones.reorganizacion(), null);
    }

    private static boolean tieneHallazgo(Respuesta r, String codigo) {
        return r.hallazgos().stream().anyMatch(h -> h.codigo().equals(codigo));
    }

    @Nested
    @DisplayName("Casos básicos")
    class Basicos {
        @Test void problemaVacio() {
            Respuesta r = resolver(Cfg.nueva().mesa(2));
            assertEquals(EstadoResultado.SOLUCION_ENCONTRADA, r.estado());
            assertTrue(r.distribucion().isEmpty());
        }

        @Test void unInvitadoUnaMesa() {
            Respuesta r = resolver(Cfg.nueva().invitados(1).mesa(1));
            assertEquals(Map.of(0, 0), r.distribucion());
            assertTrue(r.validacion().valida());
        }

        @Test void unaMesaVariosInvitados() {
            Respuesta r = resolver(Cfg.nueva().invitados(3).mesa(3));
            assertEquals(EstadoResultado.SOLUCION_ENCONTRADA, r.estado());
            assertEquals(Set.of(0), new HashSet<>(r.distribucion().values()));
        }

        @Test void capacidadInsuficienteSeDemuestraSinBuscar() {
            Respuesta r = resolver(Cfg.nueva().invitados(5).mesa(2).mesa(2));
            assertEquals(EstadoResultado.SIN_SOLUCION, r.estado());
            assertTrue(tieneHallazgo(r, "CAPACIDAD_INSUFICIENTE"));
            assertEquals(0, r.metricas().llamadasRecursivas);
        }

        @Test void sinMesasConInvitados() {
            assertEquals(EstadoResultado.SIN_SOLUCION, resolver(Cfg.nueva().invitados(1)).estado());
        }
    }

    @Nested
    @DisplayName("Restricciones")
    class RestriccionesTest {
        @Test void incompatiblesSeSeparan() {
            Respuesta r = resolver(Cfg.nueva().invitados(2).mesa(2).mesa(2).conflicto(0, 1));
            assertNotEquals(r.distribucion().get(0), r.distribucion().get(1));
            assertTrue(r.metricas().podasIncompatibilidad > 0);
        }

        @Test void incompatiblesSinAlternativaNoTienenSolucionPorBusqueda() {
            Respuesta r = resolver(Cfg.nueva().invitados(2).mesa(2).conflicto(0, 1));
            assertEquals(EstadoResultado.SIN_SOLUCION, r.estado());
            assertTrue(r.metricas().llamadasRecursivas > 0, "se demostró buscando");
            assertTrue(r.hallazgos().stream().noneMatch(h -> h.tipo() == Hallazgo.Tipo.IMPOSIBLE));
        }

        @Test void conflictoGraveEvitaMesasVecinas() {
            Cfg c = Cfg.nueva().invitados(2).mesa(1, Zona.CENTRO, 1).mesa(1, Zona.CENTRO, 0).mesa(1).grave(0, 1);
            Respuesta r = resolver(c);
            int a = r.distribucion().get(0), b = r.distribucion().get(1);
            assertFalse((a == 0 && b == 1) || (a == 1 && b == 0));
            assertTrue(r.validacion().valida());
        }

        @Test void conflictoGraveSinMesasNoVecinas() {
            Respuesta r = resolver(Cfg.nueva().invitados(2).mesa(1, Zona.CENTRO, 1).mesa(1, Zona.CENTRO, 0).grave(0, 1));
            assertEquals(EstadoResultado.SIN_SOLUCION, r.estado());
            assertTrue(r.metricas().podasVecindad > 0);
        }

        @Test void unionObligatoriaCompartenMesa() {
            Respuesta r = resolver(Cfg.nueva().invitados(4).mesa(2).mesa(2).union(0, 3).conflicto(0, 1));
            assertEquals(r.distribucion().get(0), r.distribucion().get(3));
        }

        @Test void unionQueNoCabeEnNingunaMesa() {
            Respuesta r = resolver(Cfg.nueva().invitados(2).mesa(1).mesa(1).union(0, 1));
            assertEquals(EstadoResultado.SIN_SOLUCION, r.estado());
            assertTrue(tieneHallazgo(r, "GRUPO_DEMASIADO_GRANDE"));
        }

        @Test void menorConSuResponsable() {
            Cfg c = Cfg.nueva().invitado(0, "Adulto", false).invitado(1, "Niña", true).invitados(2).mesa(2).mesa(2).menor(1, 0).conflicto(0, 2);
            Respuesta r = resolver(c);
            assertEquals(r.distribucion().get(0), r.distribucion().get(1));
        }

        @Test void menorSinResponsableEsEntradaInvalida() {
            Respuesta r = resolver(Cfg.nueva().invitado(0, "Niño", true).mesa(2));
            assertEquals(EstadoResultado.ENTRADA_INVALIDA, r.estado());
            assertTrue(tieneHallazgo(r, "MENOR_SIN_RESPONSABLE"));
        }

        @Test void reglasDeUbicacion() {
            Cfg c = Cfg.nueva().invitados(2).mesa(2, Zona.CERCA_NOVIOS).mesa(2, Zona.FONDO)
                    .regla(0, ModoUbicacion.EVITAR, Zona.CERCA_NOVIOS).regla(1, ModoUbicacion.SOLO, Zona.CERCA_NOVIOS);
            Respuesta r = resolver(c);
            assertEquals(1, r.distribucion().get(0));
            assertEquals(0, r.distribucion().get(1));
        }

        @Test void invitadoSinMesaPermitida() {
            Cfg c = Cfg.nueva().invitados(1).mesa(2, Zona.CERCA_NOVIOS).regla(0, ModoUbicacion.EVITAR, Zona.CERCA_NOVIOS);
            Respuesta r = resolver(c);
            assertEquals(EstadoResultado.SIN_SOLUCION, r.estado());
            assertTrue(tieneHallazgo(r, "SIN_MESA_PERMITIDA"));
        }

        @Test void unionContradictoriaSeDetecta() {
            // Escenario I: deben compartir mesa y tienen prohibido compartirla.
            Respuesta r = resolver(Cfg.nueva().invitados(2).mesa(4).mesa(4).union(0, 1).conflicto(0, 1));
            assertEquals(EstadoResultado.SIN_SOLUCION, r.estado());
            assertTrue(tieneHallazgo(r, "UNION_CONTRADICTORIA"));
        }

        @Test void unionTransitivaContradictoria() {
            Respuesta r = resolver(Cfg.nueva().invitados(3).mesa(4).union(0, 1).union(1, 2).conflicto(0, 2));
            assertTrue(tieneHallazgo(r, "UNION_CONTRADICTORIA"));
        }

        @Test void referenciasInexistentesSonEntradaInvalida() {
            Respuesta r = resolver(Cfg.nueva().invitados(1).mesa(2).conflicto(0, 9));
            assertEquals(EstadoResultado.ENTRADA_INVALIDA, r.estado());
        }

        @Test void idsDuplicados() {
            Respuesta r = resolver(Cfg.nueva().invitado(1, "A", false).invitado(1, "B", false).mesa(2));
            assertTrue(tieneHallazgo(r, "INVITADO_DUPLICADO"));
        }
    }

    @Nested
    @DisplayName("Validación independiente")
    class Validacion {
        @Test void detectaMesaInexistenteYAusencias() {
            Configuracion cfg = Cfg.nueva().invitados(2).mesa(2).build();
            ValidadorSolucion.Informe i = ValidadorSolucion.validar(cfg, Map.of(0, 7), true);
            assertFalse(i.valida());
            assertTrue(i.violaciones().stream().anyMatch(v -> v.mensaje().contains("inexistente")));
            assertTrue(i.violaciones().stream().anyMatch(v -> v.mensaje().contains("no tiene mesa")));
        }

        @Test void detectaCapacidadExcedida() {
            Configuracion cfg = Cfg.nueva().invitados(3).mesa(2).mesa(2).build();
            assertFalse(ValidadorSolucion.validar(cfg, Map.of(0, 0, 1, 0, 2, 0), true).valida());
        }
    }

    @Nested
    @DisplayName("Reorganización")
    class Reorganizacion {
        @Test void invitadoNuevoUbicableDirectamenteNoMueveANadie() {
            // Escenario B
            Cfg c = Cfg.nueva().invitados(3).mesa(2).mesa(2).conflicto(0, 1);
            Respuesta r = reorganizar(c, Map.of(0, 0, 1, 1));
            assertEquals(EstadoResultado.OPTIMO_DEMOSTRADO, r.estado());
            assertEquals(0, r.movimientos());
            assertTrue(r.ubicacionDirecta().get(0).posible());
            assertEquals(Respuesta.TipoCambio.NUEVO, r.cambios().get(2).tipo());
        }

        @Test void invitadoQueObligaAReorganizarConUnMovimiento() {
            // Escenario C: hay puesto libre (mesa 1), ninguna ubicación directa es válida
            // y existe una nueva distribución moviendo a una persona.
            Cfg c = Cfg.nueva().invitados(3).mesa(2).mesa(1).conflicto(2, 0);
            Map<Integer, Integer> antes = Map.of(0, 0, 1, 1);
            Respuesta r = reorganizar(c, antes);
            assertFalse(r.ubicacionDirecta().get(0).posible(), "no hay ubicación directa");
            assertEquals(EstadoResultado.OPTIMO_DEMOSTRADO, r.estado());
            assertEquals(1, r.movimientos());
            assertTrue(r.metricas().retrocesos > 0, "retrocede para reorganizar");
            assertEquals(1, r.cambios().stream().filter(x -> x.tipo() == Respuesta.TipoCambio.CAMBIA).count());
            assertEquals(Exhaustivo.enumerar(c.build(), antes).minimoMovimientos(), r.movimientos());
        }

        @Test void reorganizacionConVariosMovimientos() {
            // Tres mesas de 2. Llega una pareja (4, 5) que necesita una mesa entera;
            // 2 y 3 no pueden compartir mesa: hay que mover a dos personas.
            Cfg c = Cfg.nueva().invitados(6).mesa(2).mesa(2).mesa(2).conflicto(2, 3).union(4, 5);
            Map<Integer, Integer> antes = Map.of(0, 0, 1, 0, 2, 1, 3, 2);
            Respuesta r = reorganizar(c, antes);
            assertEquals(Exhaustivo.enumerar(c.build(), antes).minimoMovimientos(), r.movimientos());
            assertTrue(r.movimientos() >= 2);
            assertEquals(EstadoResultado.OPTIMO_DEMOSTRADO, r.estado());
        }

        @Test void conflictoNuevoInvalidaLaDistribucionAnterior() {
            // Escenario H: dos personas que comparten mesa pasan a tener un conflicto.
            Cfg c = Cfg.nueva().invitados(2).mesa(2).mesa(2).conflicto(0, 1);
            Respuesta r = reorganizar(c, Map.of(0, 0, 1, 0));
            assertEquals(Boolean.FALSE, r.anteriorValida());
            assertFalse(r.violacionesAnterior().isEmpty());
            assertEquals(1, r.movimientos());
        }

        @Test void nuevaMesaPermiteResolver() {
            // Escenario G
            Cfg c = Cfg.nueva().invitados(3).mesa(2).conflicto(0, 2).conflicto(1, 2);
            assertEquals(EstadoResultado.SIN_SOLUCION, resolver(c).estado());
            c.mesa(2);
            Respuesta r = reorganizar(c, Map.of(0, 0, 1, 0));
            assertEquals(0, r.movimientos());
            assertEquals(1, r.distribucion().get(2));
        }

        @Test void invitadoImposibleConservaLaAnterior() {
            // Escenario E
            Cfg c = Cfg.nueva().invitados(3).mesa(2).mesa(2).conflicto(2, 0).conflicto(2, 1).union(0, 1)
                    .regla(2, ModoUbicacion.SOLO, Zona.FONDO);
            Respuesta r = reorganizar(c, Map.of(0, 0, 1, 0));
            assertEquals(EstadoResultado.SIN_SOLUCION, r.estado());
            assertNull(r.distribucion());
            assertEquals(Map.of(0, 0, 1, 0), r.distribucionAnterior());
        }

        @Test void retiradoNoCuentaComoMovimiento() {
            Cfg c = Cfg.nueva().invitados(1).mesa(2);
            Respuesta r = reorganizar(c, Map.of(0, 0, 5, 0));
            assertEquals(0, r.movimientos());
            assertTrue(r.cambios().stream().anyMatch(x -> x.tipo() == Respuesta.TipoCambio.RETIRADO));
        }
    }

    @Nested
    @DisplayName("Control de ejecución y eventos")
    class Control {
        private Cfg dificil() {
            // 12 invitados, 4 mesas de 3, cadena de conflictos que obliga a explorar mucho.
            Cfg c = Cfg.nueva().invitados(12).mesa(3).mesa(3).mesa(3).mesa(3);
            for (int i = 0; i < 12; i++) for (int j = i + 1; j < 12; j++) if ((i * 7 + j * 3) % 5 == 0) c.conflicto(i, j);
            c.conflicto(0, 1).conflicto(0, 2).conflicto(1, 2).conflicto(0, 3).conflicto(1, 3).conflicto(2, 3).conflicto(0, 4).conflicto(1, 4).conflicto(2, 4).conflicto(3, 4);
            return c;
        }

        @Test void limiteDeNodosNoSeConfundeConSinSolucion() {
            Respuesta r = s.resolver(dificil().build(), Opciones.solucionInicial().conLimites(0, 3, 100), null);
            assertTrue(r.estado() == EstadoResultado.LIMITE_SIN_SOLUCION || r.estado() == EstadoResultado.SOLUCION_ENCONTRADA);
            assertNotEquals(EstadoResultado.SIN_SOLUCION, r.estado());
        }

        @Test void limiteEnReorganizacionDevuelveSolucionSinOptimalidad() {
            Cfg c = Cfg.nueva().invitados(9).mesa(3).mesa(3).mesa(3).mesa(3);
            Map<Integer, Integer> antes = new HashMap<>();
            for (int i = 0; i < 9; i++) antes.put(i, i % 3);
            c.conflicto(0, 3).conflicto(1, 4).conflicto(2, 5);
            Respuesta r = s.reorganizar(c.build(), antes, Opciones.reorganizacion().conLimites(0, 12, 100), null);
            assertNotEquals(EstadoResultado.OPTIMO_DEMOSTRADO, r.estado());
            assertFalse(r.optimalidadDemostrada());
        }

        @Test void cancelacion() {
            Respuesta r = s.resolver(dificil().build(), Opciones.solucionInicial(), new AtomicBoolean(true));
            assertEquals(EstadoResultado.CANCELADO, r.estado());
        }

        @Test void integridadDeEventosYMetricas() {
            Cfg c = Cfg.nueva().invitados(4).mesa(2).mesa(2).conflicto(0, 1).conflicto(0, 2).union(2, 3);
            Respuesta r = resolver(c);
            List<Evento> ev = r.eventos();
            assertFalse(r.trazaTruncada());
            assertEquals(TipoEvento.SEARCH_STARTED, ev.get(0).tipo());
            assertEquals(TipoEvento.SEARCH_FINISHED, ev.get(ev.size() - 1).tipo());
            for (int i = 0; i < ev.size(); i++) assertEquals(i, ev.get(i).paso());
            assertEquals(r.metricas().asignaciones, ev.stream().filter(e -> e.tipo() == TipoEvento.ASIGNACION_VALIDA).count());
            assertEquals(r.metricas().retrocesos, ev.stream().filter(e -> e.tipo() == TipoEvento.DESHACER_ASIGNACION).count());
            assertEquals(r.metricas().podasTotales(), ev.stream().filter(e -> e.tipo() == TipoEvento.PODA).count());
            assertEquals(r.metricas().opcionesEvaluadas, ev.stream().filter(e -> e.tipo() == TipoEvento.MESA_EVALUADA).count());
        }

        @Test void trazaAcotadaConservaMetricasExactas() {
            Configuracion cfg = dificil().build();
            Respuesta completa = s.resolver(cfg, Opciones.solucionInicial().conLimites(0, 0, 1_000_000), null);
            Respuesta acotada = s.resolver(cfg, Opciones.solucionInicial().conLimites(0, 0, 20), null);
            assertEquals(20, acotada.eventos().size());
            assertTrue(acotada.trazaTruncada());
            assertEquals(completa.eventosTotales(), acotada.eventosTotales());
            assertEquals(completa.metricas().llamadasRecursivas, acotada.metricas().llamadasRecursivas);
        }
    }

    @Nested
    @DisplayName("Comparación con enumeración exhaustiva independiente")
    class ContraExhaustivo {
        @Test void existenciaYOptimalidadEnProblemasAleatorios() {
            Random rnd = new Random(20261203);
            int comprobados = 0;
            for (int caso = 0; caso < 120; caso++) {
                int n = 4 + rnd.nextInt(4);
                int m = 2 + rnd.nextInt(2);
                Cfg c = Cfg.nueva().invitados(n);
                for (int t = 0; t < m; t++) {
                    List<Integer> vec = new ArrayList<>();
                    if (t > 0 && rnd.nextBoolean()) vec.add(t - 1);
                    c.mesas.add(new Mesa(t, t + 1, 1 + rnd.nextInt(n), t == 0 ? Zona.CERCA_NOVIOS : Zona.FONDO, vec));
                }
                for (int i = 0; i < n; i++)
                    for (int j = i + 1; j < n; j++) {
                        int x = rnd.nextInt(10);
                        if (x == 0) c.grave(i, j);
                        else if (x < 3) c.conflicto(i, j);
                        else if (x == 3) c.union(i, j);
                    }
                if (rnd.nextInt(3) == 0) c.regla(rnd.nextInt(n), ModoUbicacion.EVITAR, Zona.CERCA_NOVIOS);
                Configuracion cfg = c.build();
                Map<Integer, Integer> antes = new HashMap<>();
                for (int i = 0; i < n - 1; i++) antes.put(i, rnd.nextInt(m));

                Exhaustivo.Resultado ex = Exhaustivo.enumerar(cfg, antes);
                Respuesta sol = s.resolver(cfg, Opciones.solucionInicial(), null);
                Respuesta basico = s.resolverBasico(cfg, 0);
                Respuesta reo = s.reorganizar(cfg, antes, Opciones.reorganizacion(), null);
                if (ex.soluciones() > 0) {
                    assertTrue(sol.validacion().valida(), "caso " + caso);
                    assertTrue(basico.validacion().valida(), "caso " + caso);
                    assertEquals(EstadoResultado.OPTIMO_DEMOSTRADO, reo.estado(), "caso " + caso);
                    assertEquals(ex.minimoMovimientos(), reo.movimientos(), "caso " + caso);
                } else {
                    assertEquals(EstadoResultado.SIN_SOLUCION, sol.estado(), "caso " + caso);
                    assertEquals(EstadoResultado.SIN_SOLUCION, basico.estado(), "caso " + caso);
                    assertEquals(EstadoResultado.SIN_SOLUCION, reo.estado(), "caso " + caso);
                }
                comprobados++;
            }
            assertEquals(120, comprobados);
        }
    }
}
