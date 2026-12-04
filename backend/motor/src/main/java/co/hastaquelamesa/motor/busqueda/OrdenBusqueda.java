package co.hastaquelamesa.motor.busqueda;

import co.hastaquelamesa.motor.problema.Problema;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * Orden en que se decide cada invitado (orden[pos] = índice de invitado).
 * El orden NO cambia el conjunto de soluciones: solo el recorrido del árbol.
 *
 * Heurística (justificada en docs/BACKTRACKING_ALGORITHM.md):
 *  1. Los miembros de un grupo de unión van consecutivos: en cuanto se sienta
 *     el primero, los demás tienen una sola mesa posible.
 *  2. Primero los grupos más restringidos: menos mesas permitidas, luego
 *     grupos más grandes, luego más conflictos. Así los fallos aparecen
 *     arriba del árbol, donde podan más.
 */
public final class OrdenBusqueda {
    private OrdenBusqueda() {}

    public static int[] natural(Problema p) {
        int[] o = new int[p.n];
        for (int i = 0; i < p.n; i++) o[i] = i;
        return o;
    }

    public static int[] heuristico(Problema p) {
        List<int[]> grupos = new ArrayList<>(List.of(p.miembros));
        Comparator<int[]> cmp = Comparator
                .comparingInt((int[] gr) -> permitidasGrupo(p, gr))
                .thenComparingInt(gr -> -gr.length)
                .thenComparingInt(gr -> -conflictosGrupo(p, gr))
                .thenComparingInt(gr -> gr[0]);
        grupos.sort(cmp);
        int[] o = new int[p.n];
        int k = 0;
        for (int[] gr : grupos) {
            int[] copia = gr.clone();
            java.util.Arrays.sort(copia);
            for (int g : copia) o[k++] = g;
        }
        return o;
    }

    private static int permitidasGrupo(Problema p, int[] gr) {
        int k = 0;
        for (int t = 0; t < p.m; t++) {
            boolean ok = p.capacidad[t] >= gr.length;
            for (int g : gr) ok &= p.permitida[g][t];
            if (ok) k++;
        }
        return k;
    }

    private static int conflictosGrupo(Problema p, int[] gr) {
        int s = 0;
        for (int g : gr) for (int h = 0; h < p.n; h++) s += p.conflictos[g][h];
        return s;
    }
}
