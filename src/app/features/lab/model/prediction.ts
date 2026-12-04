import { Injectable, computed, signal } from '@angular/core';
import { EduScenario, RULE_LABEL, TraceStep } from './edu-types';

/**
 * Modo «¿Qué crees que pasa?». Cada pregunta se GENERA a partir del paso que
 * viene a continuación en la traza activa (guion verificado o traza real de
 * Java), así que la respuesta correcta siempre es la que la traza muestra.
 * Responder mal no cambia nada del algoritmo: solo se lleva la cuenta.
 */

export type Concept = 'poda' | 'asignacion' | 'arreglos' | 'recursividad' | 'retroceso' | 'restauracion' | 'caso-base';

export const CONCEPT_LABEL: Record<Concept, string> = {
  poda: 'Poda (esValida falso)',
  asignacion: 'Asignación válida',
  arreglos: 'Arreglos sol[] y ocupacion[]',
  recursividad: 'Llamada recursiva',
  retroceso: 'Retroceso (llamada agotada)',
  restauracion: 'Restauración al deshacer',
  'caso-base': 'Caso base',
};

export interface Question {
  readonly step: number;
  readonly concept: Concept;
  readonly prompt: string;
  readonly options: readonly string[];
  readonly correct: number;
  readonly explanation: string;
}

/** Orden estable pero no siempre igual: la correcta no queda siempre primera. */
function shuffle(options: string[], correct: number, seed: number): { options: string[]; correct: number } {
  const idx = options.map((_, i) => i);
  let s = seed * 9301 + 49297;
  for (let i = idx.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return { options: idx.map((i) => options[i]), correct: idx.indexOf(correct) };
}

export function questionFor(sc: EduScenario, steps: readonly TraceStep[], to: number): Question | null {
  const next = steps[to];
  const cur = steps[to - 1];
  if (!next || !cur) return null;
  const who = sc.guests[next.pos]?.name ?? '';
  const mk = (concept: Concept, prompt: string, options: string[], correct: number, explanation: string): Question => {
    const sh = shuffle(options, correct, to);
    return { step: to, concept, prompt, options: sh.options, correct: sh.correct, explanation };
  };

  switch (next.kind) {
    case 'poda':
    case 'eleccion': {
      if (next.mesa === null) return null;
      const poda = next.kind === 'poda';
      return mk(
        poda ? 'poda' : 'asignacion',
        `¿Puede ${who} sentarse en la mesa ${next.mesa + 1}?`,
        ['Sí: esValida es verdadero y se asigna', 'No: la mesa se poda y no se hace la llamada recursiva'],
        poda ? 1 : 0,
        poda && next.failed ? `No. ${RULE_LABEL[next.failed.rule]}: ${next.failed.detail}.` : `Sí. ${next.text}`,
      );
    }
    case 'asignacion': {
      if (next.mesa === null) return null;
      const m = next.mesa;
      const values = [...new Set([m, -1, ...sc.tables.map((t) => t.index)])].slice(0, 4);
      return mk(
        'arreglos',
        `${who} se sienta. ¿Qué valor queda en sol[${next.pos}]?`,
        values.map((v) => (v === -1 ? '-1 (sin mesa)' : `${v} (Mesa ${v + 1})`)),
        0,
        `sol[${next.pos}] = ${m}: se guarda el ÍNDICE de la mesa (desde 0), que en pantalla es la Mesa ${m + 1}. ocupacion[${m}] pasa a ${next.ocupacion[m]}.`,
      );
    }
    case 'llamada': {
      if (cur.kind !== 'asignacion') return null;
      return mk(
        'recursividad',
        `Ya se sentó ${sc.guests[cur.pos]?.name ?? ''}. ¿Qué hace ahora el algoritmo?`,
        [`Llama a backtracking(${next.pos}) para el siguiente invitado`, `Prueba otra mesa para ${sc.guests[cur.pos]?.name ?? ''}`, 'Termina la búsqueda'],
        0,
        `Hace la llamada recursiva backtracking(${next.pos}): la decisión queda tomada y se pasa al siguiente.`,
      );
    }
    case 'sin-opciones':
      return mk(
        'retroceso',
        `Ya se probaron todas las mesas para ${who}. ¿Qué ocurre?`,
        ['backtracking devuelve false y se regresa a la decisión anterior', 'Se fuerza a sentarlo en la mesa con más espacio', 'Se alcanza el caso base'],
        0,
        `Ninguna mesa sirvió: la llamada devuelve false. La llamada anterior deberá deshacer su decisión y probar otra mesa.`,
      );
    case 'retroceso': {
      if (next.mesa === null) return null;
      return mk(
        'restauracion',
        `Se deshace la decisión de ${who}. ¿Cuánto vale sol[${next.pos}] después?`,
        ['-1 (sin mesa)', `${next.mesa} (Mesa ${next.mesa + 1})`, `${next.pos}`],
        0,
        `Al deshacer se restaura el estado: sol[${next.pos}] = -1 y ocupacion[${next.mesa}] baja a ${next.ocupacion[next.mesa]}.`,
      );
    }
    case 'solucion':
      return mk(
        'caso-base',
        `pos llegó a ${next.pos}. ¿Qué significa?`,
        [`pos == sol.length: caso base, todos tienen mesa`, 'Falta evaluar la última mesa', 'Hay que retroceder'],
        0,
        `Es el caso base: pos == sol.length (${next.pos}). La distribución está completa.`,
      );
    default:
      return null;
  }
}

export const PREDICTION_KEY = 'hqlms.laboratorio.prediccion.v1';

interface Stats {
  readonly answered: number;
  readonly correct: number;
  readonly byConcept: Readonly<Partial<Record<Concept, { ok: number; total: number }>>>;
}

const EMPTY: Stats = { answered: 0, correct: 0, byConcept: {} };

/** Aciertos del modo predicción, persistidos aparte de la boda y del progreso. */
@Injectable({ providedIn: 'root' })
export class PredictionStats {
  private readonly state = signal<Stats>(this.load());
  readonly answered = computed(() => this.state().answered);
  readonly correct = computed(() => this.state().correct);
  readonly wrong = computed(() => this.state().answered - this.state().correct);
  readonly percent = computed(() => (this.state().answered ? Math.round((100 * this.state().correct) / this.state().answered) : 0));
  /** Conceptos con algún error y menos del 70 % de aciertos. */
  readonly toReinforce = computed(() =>
    (Object.entries(this.state().byConcept) as [Concept, { ok: number; total: number }][])
      .filter(([, v]) => v.ok < v.total && v.ok / v.total < 0.7)
      .map(([k]) => CONCEPT_LABEL[k]),
  );

  record(concept: Concept, ok: boolean): void {
    const s = this.state();
    const c = s.byConcept[concept] ?? { ok: 0, total: 0 };
    this.save({
      answered: s.answered + 1,
      correct: s.correct + (ok ? 1 : 0),
      byConcept: { ...s.byConcept, [concept]: { ok: c.ok + (ok ? 1 : 0), total: c.total + 1 } },
    });
  }

  reset(): void {
    this.save(EMPTY);
  }

  private save(s: Stats): void {
    this.state.set(s);
    try {
      localStorage.setItem(PREDICTION_KEY, JSON.stringify(s));
    } catch {
      /* sin almacenamiento */
    }
  }

  private load(): Stats {
    try {
      const raw = localStorage.getItem(PREDICTION_KEY);
      const s = raw ? (JSON.parse(raw) as Stats) : null;
      if (s && typeof s.answered === 'number' && typeof s.correct === 'number' && s.byConcept) return s;
    } catch {
      /* dato corrupto */
    }
    return EMPTY;
  }
}
