import { NIVEL_4, NIVEL_5 } from '../model/scenarios.data';
import { buildTrace } from '../model/trace-builder';
import { ES_VALIDA_EXAMPLES } from './es-valida-examples';
import { OCHO_A_LA_40 } from './complexity';

describe('Secciones del laboratorio', () => {
  it('cada ejemplo de esValida muestra el resultado de su propia regla', () => {
    for (const e of ES_VALIDA_EXAMPLES) {
      const own = e.checks.find((c) => c.rule === e.rule)!;
      expect(own).toBeDefined();
      if (e.title === 'Unión pendiente') {
        expect(own.status).toBe('pendiente');
        expect(e.checks.some((c) => c.status === 'incumple')).toBe(false);
      } else {
        expect(own.status).toBe('incumple');
        // Se detiene en la primera regla que falla.
        expect(e.checks[e.checks.length - 1]).toBe(own);
      }
    }
  });

  it('8^40 ≈ 1,329 × 10^36', () => {
    const value = 8 ** 40;
    expect(Math.floor(Math.log10(value))).toBe(OCHO_A_LA_40.exponent);
    expect((value / 10 ** OCHO_A_LA_40.exponent).toFixed(3)).toBe(OCHO_A_LA_40.mantissa.replace(',', '.'));
  });

  it('los contadores del árbol de /historia salen de la traza real del nivel 4', () => {
    const t = buildTrace(NIVEL_4);
    expect(t.steps.filter((s) => s.kind === 'poda').length).toBe(7);
    expect(t.steps.filter((s) => s.kind === 'retroceso').length).toBe(1);
    expect(buildTrace(NIVEL_5).steps.length).toBeGreaterThan(t.steps.length);
  });
});
