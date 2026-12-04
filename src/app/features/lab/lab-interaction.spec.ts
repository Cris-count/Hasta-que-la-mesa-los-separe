import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { isNativeKey } from './backtrack-lab/backtrack-lab';
import { LabPage } from './lab-page';
import { LabScene } from './lab-scene/lab-scene';
import { LabHighlight } from './model/lab-highlight';
import { LEVELS } from './model/levels';
import { LabPlayer } from './model/lab-player';
import { LabProgress, PROGRESS_KEY } from './model/progress';
import { PREDICTION_KEY, PredictionStats, questionFor } from './model/prediction';
import { buildTrace } from './model/trace-builder';
import { isPoda, isRetroceso, isSolucion, LabTimeline } from './timeline/timeline';

const NIVEL4 = LEVELS[3].scenario!;
const TRAZA4 = buildTrace(NIVEL4);

describe('Laboratorio · reproductor, línea de tiempo y saltos', () => {
  it('jumpTo salta a la siguiente poda, retroceso y solución de la traza', () => {
    const p = new LabPlayer();
    p.load(TRAZA4.steps.length);
    const steps = TRAZA4.steps;
    expect(p.jumpTo((i) => isPoda(steps[i]))).toBe(true);
    expect(steps[p.index()].kind).toBe('poda');
    const despues = p.index();
    expect(p.jumpTo((i) => isPoda(steps[i]))).toBe(true);
    expect(p.index()).toBeGreaterThan(despues);
    p.toStart();
    expect(p.jumpTo((i) => isRetroceso(steps[i]))).toBe(true);
    expect(['retroceso', 'sin-opciones']).toContain(steps[p.index()].kind);
    expect(p.jumpTo((i) => isSolucion(steps[i]))).toBe(true);
    expect(steps[p.index()].kind).toBe('solucion');
    expect(p.jumpTo((i) => isSolucion(steps[i]))).toBe(false);
  });

  it('la guardia detiene next() y tick(), pero advance() la ignora', () => {
    const p = new LabPlayer();
    p.load(10);
    p.guard = (to) => to !== 3;
    p.next();
    p.next();
    p.next();
    expect(p.index()).toBe(2);
    p.play();
    p.tick();
    expect(p.index()).toBe(2);
    expect(p.playing()).toBe(false);
    p.advance();
    expect(p.index()).toBe(3);
  });

  it('los botones de salto de la línea de tiempo mueven el MISMO reproductor', async () => {
    const fx = TestBed.createComponent(LabTimeline);
    const p = new LabPlayer();
    p.load(TRAZA4.steps.length);
    fx.componentRef.setInput('steps', TRAZA4.steps);
    fx.componentRef.setInput('player', p);
    await fx.whenStable();
    const el: HTMLElement = fx.nativeElement;
    const btn = (t: string) => [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.includes(t))!;
    btn('Siguiente poda').click();
    expect(TRAZA4.steps[p.index()].kind).toBe('poda');
    btn('Ir a la solución').click();
    await fx.whenStable();
    expect(TRAZA4.steps[p.index()].kind).toBe('solucion');
    expect(btn('Ir a la solución').disabled).toBe(true);
    expect(el.querySelectorAll('.leyenda li').length).toBe(5);
  });

  it('isNativeKey no intercepta al escribir ni el Espacio sobre botones', () => {
    const input = document.createElement('input');
    const button = document.createElement('button');
    const div = document.createElement('div');
    expect(isNativeKey(input, 'ArrowRight')).toBe(true);
    expect(isNativeKey(button, ' ')).toBe(true);
    expect(isNativeKey(button, 'ArrowRight')).toBe(false);
    expect(isNativeKey(div, ' ')).toBe(false);
  });
});

describe('Laboratorio · modo predicción', () => {
  beforeEach(() => localStorage.removeItem(PREDICTION_KEY));

  it('cada pregunta tiene como respuesta correcta lo que hace la traza', () => {
    const steps = TRAZA4.steps;
    let preguntas = 0;
    for (let to = 1; to < steps.length; to++) {
      const q = questionFor(NIVEL4, steps, to);
      if (!q) continue;
      preguntas++;
      const correcta = q.options[q.correct];
      const next = steps[to];
      if (next.kind === 'poda') expect(correcta).toMatch(/^No/);
      if (next.kind === 'eleccion') expect(correcta).toMatch(/^Sí/);
      if (next.kind === 'asignacion') expect(correcta.startsWith(`${next.mesa} `)).toBe(true);
      if (next.kind === 'retroceso') expect(correcta).toContain('-1');
      if (next.kind === 'solucion') expect(correcta).toContain('caso base');
      expect(new Set(q.options).size).toBe(q.options.length);
    }
    expect(preguntas).toBeGreaterThan(5);
  });

  it('las estadísticas se guardan, señalan conceptos a reforzar y se reinician', () => {
    const s = TestBed.inject(PredictionStats);
    s.record('poda', true);
    s.record('retroceso', false);
    s.record('retroceso', false);
    expect(s.answered()).toBe(3);
    expect(s.correct()).toBe(1);
    expect(s.toReinforce()).toEqual(['Retroceso (llamada agotada)']);
    expect(JSON.parse(localStorage.getItem(PREDICTION_KEY)!).answered).toBe(3);
    s.reset();
    expect(s.answered()).toBe(0);
  });
});

describe('Laboratorio · progreso por nivel', () => {
  beforeEach(() => {
    localStorage.removeItem(PROGRESS_KEY);
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('visto y completado se guardan aparte de la boda', () => {
    const p = TestBed.inject(LabProgress);
    p.markSeen(2);
    p.markDone(3);
    expect([...p.seen()]).toEqual([2, 3]);
    expect([...p.done()]).toEqual([3]);
    expect(p.overall()).toBeCloseTo(1.5 / 5);
    expect(JSON.parse(localStorage.getItem(PROGRESS_KEY)!)).toEqual({ seen: [2, 3], done: [3] });
    expect(localStorage.getItem('hqlms.boda.v1')).toBeNull();
    p.reset();
    expect(p.overall()).toBe(0);
  });

  it('abrir un nivel no lo marca; avanzar lo marca visto y llegar al final, completado', async () => {
    const fx = TestBed.createComponent(LabPage);
    fx.componentRef.setInput('nivel', '2');
    await fx.whenStable();
    const progress = TestBed.inject(LabProgress);
    expect(progress.seen().has(2)).toBe(false);
    const el: HTMLElement = fx.nativeElement;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await fx.whenStable();
    expect(progress.seen().has(2)).toBe(true);
    expect(progress.done().has(2)).toBe(false);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    await fx.whenStable();
    expect(progress.done().has(2)).toBe(true);
    expect(el.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain('completado');
    expect(el.querySelector('.siguiente button')?.textContent).toContain('Siguiente nivel');
  });

  it('la barra de secciones enlaza las cinco secciones existentes', async () => {
    const fx = TestBed.createComponent(LabPage);
    await fx.whenStable();
    const el: HTMLElement = fx.nativeElement;
    const links = [...el.querySelectorAll<HTMLAnchorElement>('nav.secciones a')];
    expect(links.map((a) => a.textContent!.trim())).toEqual(['Laboratorio', 'Tu propio caso', 'esValida', 'Práctica', 'Complejidad']);
    for (const a of links) expect(el.querySelector(a.getAttribute('href')!)).not.toBeNull();
  });
});

describe('Laboratorio · escena ilustrada', () => {
  it('en una poda muestra el sello ✕ y la regla que falló', async () => {
    const i = TRAZA4.steps.findIndex(isPoda);
    const step = TRAZA4.steps[i];
    TestBed.configureTestingModule({ providers: [LabHighlight] });
    const fx = TestBed.createComponent(LabScene);
    fx.componentRef.setInput('scenario', NIVEL4);
    fx.componentRef.setInput('step', step);
    fx.componentRef.setInput('previous', TRAZA4.steps[i - 1]);
    await fx.whenStable();
    const el: HTMLElement = fx.nativeElement;
    expect(el.querySelector('.sello--poda')?.textContent).toContain('✕');
    expect(el.textContent).toContain(step.failed!.detail);
  });
});
