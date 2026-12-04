package co.hastaquelamesa.motor.busqueda;

import co.hastaquelamesa.motor.Cfg;
import co.hastaquelamesa.motor.problema.ConstructorProblema;
import co.hastaquelamesa.motor.problema.Problema;
import org.junit.jupiter.api.Test;

import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.*;

/** Al terminar un recorrido completo, deshacer debe haber restaurado TODO el estado compartido. */
class RestauracionTest {

    private static Problema problema(Cfg c) {
        return ConstructorProblema.construir(c.build()).problema();
    }

    @Test
    void sinSolucionDejaElEstadoComoAlInicio() {
        Problema p = problema(Cfg.nueva().invitados(5).mesa(2).mesa(3).conflicto(0, 1).conflicto(1, 2).conflicto(0, 2).conflicto(3, 4).conflicto(2, 3).conflicto(2, 4).conflicto(0,3).conflicto(1,4));
        MotorBacktracking m = new MotorBacktracking(p, Opciones.solucionInicial(), null, null, null);
        ResultadoBusqueda r = m.buscar();
        assertEquals(EstadoBusqueda.SIN_SOLUCION, r.estado());
        assertTrue(r.metricas().retrocesos > 0);
        assertTrue(Arrays.stream(m.solActual()).allMatch(x -> x == -1));
        assertTrue(Arrays.stream(m.ocupacionActual()).allMatch(x -> x == 0));
        for (int c = 0; c < p.miembros.length; c++) assertEquals(p.miembros[c].length, m.sinMesaActual()[c]);
        assertEquals(0, m.costoActual());
    }

    @Test
    void ramificacionYPodaRestauraYGuardaCopiaDeLaMejor() {
        Problema p = problema(Cfg.nueva().invitados(4).mesa(2).mesa(2).conflicto(0, 3));
        int[] ant = {0, 0, 1, 0};
        boolean[] ub = {true, true, true, true};
        MotorBacktracking m = new MotorBacktracking(p, Opciones.reorganizacion(), ant, ub, null);
        ResultadoBusqueda r = m.buscar();
        assertEquals(EstadoBusqueda.OPTIMO_DEMOSTRADO, r.estado());
        assertEquals(1, r.costo());
        assertTrue(Arrays.stream(m.solActual()).allMatch(x -> x == -1), "el estado de trabajo se restauró");
        assertNotNull(r.mesaDe(), "la mejor solución es una copia independiente");
        assertTrue(r.metricas().podasCosto > 0);
    }

    @Test
    void basicoYDefinitivoCoincidenEnExistencia() {
        Cfg c = Cfg.nueva().invitados(6).mesa(2).mesa(2).mesa(2).conflicto(0, 1).conflicto(2, 3).union(4, 5).grave(0, 4);
        Problema p = problema(c);
        int[] b = new BacktrackingBasico(p, 0).resolver();
        ResultadoBusqueda d = new MotorBacktracking(p, Opciones.solucionInicial(), null, null, null).buscar();
        assertEquals(b != null, d.haySolucion());
    }
}
