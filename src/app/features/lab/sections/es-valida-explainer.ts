import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { Character } from '../../../shared/components/character/character';
import { Icon } from '../../../shared/components/icon/icon';
import { appearanceOf } from '../lab-view';
import { RULE_LABEL } from '../model/edu-types';
import { fragmento } from '../model/java-code';
import { JAVA_FUENTE } from '../model/java-fuente.generated';
import { CardId, ES_VALIDA_CARDS, ValidaExample } from './es-valida-examples';

/**
 * «Qué revisa esValida»: UNA tarjeta con selector de regla (en lugar de siete
 * tarjetas a la vez). Distingue tres cosas:
 *  - el validador educativo (TypeScript) que calcula los ejemplos;
 *  - las restricciones reales del motor Java (el código que se muestra);
 *  - el validador independiente de soluciones completas (ValidadorSolucion.java).
 */
@Component({
  selector: 'hq-es-valida-explainer',
  imports: [Icon, Character],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="intro">
      <code>esValida(pos, mesa)</code> responde una sola pregunta: ¿puede el invitado <code>pos</code> sentarse en <code>mesa</code>
      sin romper ninguna regla con quienes YA tienen mesa? Se detiene en la primera regla que falla y no mira hacia adelante.
    </p>
    <div class="selector" role="tablist" aria-label="Regla que se explica">
      @for (c of cards; track c.id; let i = $index) {
        <button type="button" role="tab" class="regla" [attr.aria-selected]="sel() === c.id" [attr.tabindex]="sel() === c.id ? 0 : -1"
          [id]="'ev-tab-' + c.id" aria-controls="ev-panel" (click)="sel.set(c.id)" (keydown)="onKey($event, i)">
          <span class="n">{{ i + 1 }}</span> {{ c.label }}
        </button>
      }
    </div>
    @if (card(); as c) {
      <article class="tarjeta" id="ev-panel" role="tabpanel" [attr.aria-labelledby]="'ev-tab-' + c.id">
        <div class="col">
          <p class="explica">{{ c.explanation }}</p>
          <ul class="datos" aria-label="Datos involucrados">
            @for (d of c.data; track d) { <li><code>{{ d }}</code></li> }
          </ul>
          <div class="ejemplos">
            @for (e of [c.valid, c.invalid]; track $index; let ok = $first) {
              <div class="ejemplo" [attr.data-ok]="ok">
                <p class="ejemplo__t"><hq-icon [name]="ok ? 'valido' : 'poda'" [size]="14" /> {{ ok ? 'Resultado válido' : 'Resultado inválido' }}</p>
                <div class="mini-escena" aria-hidden="true">
                  @for (g of people(e); track g.key) {
                    <span class="quien" [class.quien--prueba]="g.trying">
                      <hq-character class="fig" [appearance]="g.appearance" [name]="g.name" [expression]="g.trying ? (ok ? 'feliz' : 'preocupacion') : 'tranquilo'" />
                      <small>{{ g.name }} · {{ g.where }}</small>
                    </span>
                  }
                </div>
                <p class="situacion">{{ e.situation }}</p>
                <p class="llamada"><code>{{ e.call }}</code> → <strong>{{ verdict(e) ? 'true' : 'false' }}</strong></p>
                <ul class="checks">
                  @for (k of e.checks; track $index) {
                    <li [attr.data-estado]="k.status"><strong>{{ statusLabel[k.status] }}</strong> · {{ ruleLabel[k.rule] }}: {{ k.detail }}</li>
                  }
                </ul>
              </div>
            }
          </div>
        </div>
        <div class="col col--codigo">
          <div class="version" role="radiogroup" aria-label="Versión del código">
            <label><input type="radio" name="ev-version" [checked]="version() === 'opt'" (change)="version.set('opt')" /> Optimizada (<code>Restricciones.java</code>)</label>
            <label><input type="radio" name="ev-version" [checked]="version() === 'basico'" (change)="version.set('basico')" /> Académica (<code>BacktrackingBasico.java</code>)</label>
          </div>
          <pre class="java" aria-label="Fragmento real de Java"><code>@for (l of java(); track l.n) {<span class="ln"><span class="num">{{ l.n }}</span>{{ l.texto }}</span>}</code></pre>
          <p class="motivo"><strong>Motivo de rechazo:</strong> {{ c.reason }}</p>
          @if (c.note) { <p class="nota-r">{{ c.note }}</p> }
        </div>
      </article>
    }
    <p class="nota">
      Los ejemplos los calcula el <strong>validador educativo</strong> del laboratorio (TypeScript), que imita a esValida para explicar.
      Las distribuciones reales las validan las <strong>restricciones del motor Java</strong> (el código de la derecha, con sus números de
      línea reales) y, al final, un <strong>validador independiente</strong> (<code>ValidadorSolucion.java</code>) que revisa la solución completa.
    </p>
  `,
  styles: `
    :host { display: grid; gap: var(--sp-3); }
    p { margin: 0; }
    code { font-family: var(--font-code); }
    .intro { max-width: 75ch; }
    .selector { display: flex; gap: 4px; overflow-x: auto; padding-bottom: 2px; }
    .regla { flex: none; display: inline-flex; align-items: center; gap: 6px; padding: var(--sp-1) var(--sp-3); border: 1px solid var(--c-linea); border-radius: 999px; background: var(--c-blanco); font: inherit; font-size: var(--fs-sm); cursor: pointer; color: inherit; }
    .regla[aria-selected='true'] { background: var(--c-borgona); border-color: var(--c-borgona); color: var(--c-blanco); }
    .n { font-family: var(--font-code); font-size: var(--fs-xs); opacity: 0.8; }
    .tarjeta { display: grid; gap: var(--sp-3); padding: var(--sp-3); border: 1px solid var(--c-linea); border-radius: var(--r-tarjeta); background: var(--c-blanco); min-height: 23rem; }
    @media (min-width: 1024px) { .tarjeta { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); } }
    .col { display: grid; gap: var(--sp-2); align-content: start; min-width: 0; }
    .explica { font-size: var(--fs-md); }
    .datos { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px; font-size: var(--fs-xs); }
    .datos li { padding: 1px 8px; background: var(--c-marfil-hondo); border-radius: 999px; }
    .ejemplos { display: grid; gap: var(--sp-2); grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); }
    .ejemplo { display: grid; gap: 4px; align-content: start; padding: var(--sp-2); border-radius: var(--r-control); border-left: 4px solid var(--c-valido); background: var(--c-valido-velo); font-size: var(--fs-sm); }
    .ejemplo[data-ok='false'] { border-left-color: var(--c-conflicto); background: var(--c-conflicto-velo); }
    .ejemplo__t { display: flex; gap: 4px; align-items: center; font-weight: 700; }
    .mini-escena { display: flex; flex-wrap: wrap; gap: 4px; }
    .quien { display: grid; justify-items: center; font-size: 0.7rem; line-height: 1.1; }
    .quien--prueba .fig { outline: 2px dashed var(--c-borgona); border-radius: 50%; }
    .fig { width: 30px; }
    .llamada { font-size: var(--fs-xs); overflow-x: auto; }
    .checks { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; font-size: var(--fs-xs); }
    .checks [data-estado='incumple'] { color: var(--c-conflicto); }
    .checks [data-estado='cumple'] { color: var(--c-valido); }
    .checks [data-estado='pendiente'] { color: var(--c-retroceso-texto); }
    .version { display: flex; flex-wrap: wrap; gap: var(--sp-1) var(--sp-3); font-size: var(--fs-xs); }
    .java { margin: 0; padding: var(--sp-2) 0; background: var(--c-chocolate); color: var(--c-marfil); border-radius: var(--r-control); overflow-x: auto; font-size: var(--fs-xs); line-height: 1.55; }
    .ln { display: block; white-space: pre; padding-right: var(--sp-3); }
    .num { display: inline-block; width: 3em; padding-right: 0.8em; text-align: right; color: color-mix(in srgb, var(--c-marfil) 50%, transparent); user-select: none; }
    .motivo { font-size: var(--fs-sm); }
    .nota-r, .nota { font-size: var(--fs-xs); color: var(--c-texto-suave); }
  `,
})
export class EsValidaExplainer {
  protected readonly cards = ES_VALIDA_CARDS;
  protected readonly ruleLabel = RULE_LABEL;
  protected readonly statusLabel = { cumple: 'Cumple', incumple: 'No cumple', pendiente: 'Pendiente' } as const;
  protected readonly sel = signal<CardId>('capacidad');
  protected readonly version = signal<'opt' | 'basico'>('opt');
  protected readonly card = computed(() => this.cards.find((c) => c.id === this.sel())!);

  protected readonly java = computed(() => {
    const c = this.card();
    const opt = this.version() === 'opt';
    const b = opt ? JAVA_FUENTE.restricciones : JAVA_FUENTE.basicoValida;
    const lines = (opt ? c.javaOpt : c.javaBasico).flatMap((m) => b.marcas[m] ?? []);
    return fragmento(b, lines);
  });

  protected verdict(e: ValidaExample): boolean {
    return !e.checks.some((k) => k.status === 'incumple');
  }

  /** Quiénes aparecen en el ejemplo: los ya sentados y quien prueba la mesa. */
  protected people(e: ValidaExample) {
    const sc = this.card().scenario;
    const m = /^esValida\((\d+), (\d+), \{([^}]*)\}/.exec(e.call);
    if (!m) return [];
    const pos = Number(m[1]);
    const mesa = Number(m[2]);
    const sol = m[3].split(',').map((x) => Number(x.trim()));
    return sc.guests
      .filter((g) => g.pos === pos || sol[g.pos] >= 0)
      .map((g) => ({
        key: g.key,
        name: g.name,
        appearance: appearanceOf(g),
        trying: g.pos === pos,
        where: g.pos === pos ? `prueba M${mesa + 1}` : `M${sol[g.pos] + 1}`,
      }));
  }

  protected onKey(e: KeyboardEvent, i: number): void {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (i + d + this.cards.length) % this.cards.length;
    this.sel.set(this.cards[next].id);
    (e.currentTarget as HTMLElement).parentElement?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  }
}
