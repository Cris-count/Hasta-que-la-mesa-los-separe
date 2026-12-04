import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WeddingDataService } from '../../core/services/wedding-data.service';

/**
 * «Detrás del algoritmo»: explicación académica del motor Java.
 * Los fragmentos de código se copian de backend/motor (BacktrackingBasico y
 * MotorBacktracking); las cifras de las pruebas de escritorio están
 * verificadas por PruebaEscritorioTest.
 */
@Component({
  selector: 'hq-behind-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './behind-page.html',
  styleUrl: './behind-page.scss',
})
export class BehindPage {
  protected readonly stats = inject(WeddingDataService).stats;

  protected readonly indice: readonly [string, string][] = [
    ['enunciado', 'Enunciado'],
    ['objetivo-general', 'Objetivo general'],
    ['objetivos-especificos', 'Objetivos específicos'],
    ['justificacion', 'Justificación'],
    ['representacion', 'Representación'],
    ['estructuras', 'Estructuras de datos'],
    ['preguntas', 'Las cuatro preguntas'],
    ['caso-base', 'Caso base'],
    ['llamadas', 'Llamadas recursivas'],
    ['ciclo', 'Ciclo de opciones'],
    ['validacion', 'Validación'],
    ['poda', 'Poda'],
    ['retroceso', 'Retroceso'],
    ['deshacer', 'Deshacer'],
    ['arbol', 'Árbol de decisiones'],
    ['escritorio', 'Prueba de escritorio'],
    ['basico', 'Java básico'],
    ['definitivo', 'Java definitivo'],
    ['optimizacion', 'Optimización de movimientos'],
    ['complejidad', 'Complejidad'],
    ['resultados', 'Resultados reales'],
    ['limitaciones', 'Limitaciones'],
    ['conclusiones', 'Conclusiones'],
  ];

  protected readonly codigoBasico = `private boolean backtracking(int pos) {
    if (pos == sol.length) {                        // caso base
        return true;
    }
    for (int mesa = 0; mesa < ocupacion.length; mesa++) {   // opciones
        if (esValida(pos, mesa)) {                  // restricciones
            sol[pos] = mesa;                        // elegir
            ocupacion[mesa]++;
            if (backtracking(pos + 1)) {            // llamada recursiva
                return true;
            }
            ocupacion[mesa]--;                      // deshacer
            sol[pos] = -1;
        }                                           // si no es válida: poda
    }
    return false;                                   // retroceso
}

private boolean esValida(int pos, int mesa) {
    if (ocupacion[mesa] >= capacidad[mesa]) return false;          // capacidad
    if (!permitida[pos][mesa]) return false;                       // ubicación
    for (int otro = 0; otro < pos; otro++) {                       // ya sentados
        int c = conflictos[pos][otro];
        if (c > 0 && sol[otro] == mesa) return false;              // incompatibilidad
        if (c == 2 && mesasVecinas[mesa][sol[otro]]) return false; // grave: mesa vecina
        if (juntos[pos][otro] && sol[otro] != mesa) return false;  // unión obligatoria
    }
    return true;
}`;

  protected readonly codigoCosto = `// Poda por costo (solo al reorganizar):
int cota = costo + movimientosInevitables(pos);
if (mejor != null && cota >= mejorCosto) return false;

// Caso base: se guarda una COPIA de la mejor solución.
if (pos == n) {
    if (costo < mejorCosto) { mejorCosto = costo; mejor = mesaDe.clone(); }
    return !minimizarMovimientos;   // sigue buscando para demostrar el óptimo
}`;
}
