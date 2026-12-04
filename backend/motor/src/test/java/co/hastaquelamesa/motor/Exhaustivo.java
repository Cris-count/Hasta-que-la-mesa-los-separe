package co.hastaquelamesa.motor;

import co.hastaquelamesa.motor.dominio.Configuracion;
import co.hastaquelamesa.motor.validacion.ValidadorSolucion;

import java.util.HashMap;
import java.util.Map;

/**
 * Enumeración exhaustiva INDEPENDIENTE (sin backtracking ni poda): recorre las
 * m^n asignaciones completas y las comprueba con el validador independiente.
 * Solo para problemas pequeños.
 */
public final class Exhaustivo {
    public record Resultado(long soluciones, int minimoMovimientos) {}

    private Exhaustivo() {}

    public static Resultado enumerar(Configuracion cfg, Map<Integer, Integer> anterior) {
        int n = cfg.invitados().size();
        int m = cfg.mesas().size();
        int[] a = new int[n];
        long soluciones = 0;
        int minimo = Integer.MAX_VALUE;
        long total = (long) Math.pow(m, n);
        for (long k = 0; k < total; k++) {
            long x = k;
            for (int i = 0; i < n; i++) { a[i] = (int) (x % m); x /= m; }
            Map<Integer, Integer> d = new HashMap<>();
            for (int i = 0; i < n; i++) d.put(cfg.invitados().get(i).id(), cfg.mesas().get(a[i]).id());
            if (!ValidadorSolucion.validar(cfg, d, true).valida()) continue;
            soluciones++;
            if (anterior != null) {
                int mov = 0;
                for (Map.Entry<Integer, Integer> e : anterior.entrySet())
                    if (d.containsKey(e.getKey()) && !d.get(e.getKey()).equals(e.getValue())) mov++;
                minimo = Math.min(minimo, mov);
            }
        }
        return new Resultado(soluciones, minimo == Integer.MAX_VALUE ? -1 : minimo);
    }
}
