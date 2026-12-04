package co.hastaquelamesa.motor.problema;

import java.util.Arrays;

/**
 * Representación interna del problema con arreglos y matrices.
 *
 * Correspondencia de índices (NO confundir):
 *  - índice de invitado g (0..n-1)  ↔ id estable: {@code idInvitado[g]}
 *  - índice de mesa t (0..m-1)      ↔ id estable: {@code idMesa[t]}, número visible {@code numeroMesa[t]}
 *  - posición pos del orden de búsqueda ↔ invitado {@code orden[pos]} (ver OrdenBusqueda)
 *
 * Estructuras:
 *  - capacidad[t]          int[m]
 *  - conflictos[g][h]      int[n][n]: 0 sin conflicto, 1 normal, 2 grave (simétrica)
 *  - juntos[g][h]          boolean[n][n]: unión obligatoria (simétrica)
 *  - mesasVecinas[t][u]    boolean[m][m] (simétrica)
 *  - permitida[g][t]       boolean[n][m]: reglas de ubicación por zona
 *  - componente[g]         grupo de unión (cierre transitivo de juntos)
 */
public final class Problema {
    public final int n;
    public final int m;
    public final int[] idInvitado;
    public final String[] nombre;
    public final boolean[] esMenor;
    public final int[] idMesa;
    public final int[] numeroMesa;
    public final int[] capacidad;
    public final int[][] conflictos;
    public final String[][] motivoConflicto;
    public final boolean[][] juntos;
    public final boolean[][] mesasVecinas;
    public final boolean[][] permitida;
    public final int[] componente;
    public final int[][] miembros;

    Problema(int[] idInvitado, String[] nombre, boolean[] esMenor, int[] idMesa, int[] numeroMesa, int[] capacidad,
             int[][] conflictos, String[][] motivoConflicto, boolean[][] juntos, boolean[][] mesasVecinas, boolean[][] permitida) {
        this.n = idInvitado.length;
        this.m = idMesa.length;
        this.idInvitado = idInvitado;
        this.nombre = nombre;
        this.esMenor = esMenor;
        this.idMesa = idMesa;
        this.numeroMesa = numeroMesa;
        this.capacidad = capacidad;
        this.conflictos = conflictos;
        this.motivoConflicto = motivoConflicto;
        this.juntos = juntos;
        this.mesasVecinas = mesasVecinas;
        this.permitida = permitida;
        this.componente = new int[n];
        Arrays.fill(componente, -1);
        int c = 0;
        int[] pila = new int[n];
        for (int g = 0; g < n; g++) {
            if (componente[g] >= 0) continue;
            int tope = 0;
            pila[tope++] = g;
            componente[g] = c;
            while (tope > 0) {
                int x = pila[--tope];
                for (int y = 0; y < n; y++) {
                    if (juntos[x][y] && componente[y] < 0) {
                        componente[y] = c;
                        pila[tope++] = y;
                    }
                }
            }
            c++;
        }
        int[] tam = new int[c];
        for (int g = 0; g < n; g++) tam[componente[g]]++;
        miembros = new int[c][];
        for (int k = 0; k < c; k++) miembros[k] = new int[tam[k]];
        int[] llenado = new int[c];
        for (int g = 0; g < n; g++) miembros[componente[g]][llenado[componente[g]]++] = g;
    }

    /** Índice interno de un invitado a partir de su id, o -1. */
    public int indiceInvitado(int id) {
        for (int g = 0; g < n; g++) if (idInvitado[g] == id) return g;
        return -1;
    }

    /** Índice interno de una mesa a partir de su id, o -1. */
    public int indiceMesa(int id) {
        for (int t = 0; t < m; t++) if (idMesa[t] == id) return t;
        return -1;
    }

    /** Mesas permitidas para el invitado g. */
    public int mesasPermitidas(int g) {
        int k = 0;
        for (int t = 0; t < m; t++) if (permitida[g][t]) k++;
        return k;
    }

    public int capacidadTotal() {
        int s = 0;
        for (int c : capacidad) s += c;
        return s;
    }
}
