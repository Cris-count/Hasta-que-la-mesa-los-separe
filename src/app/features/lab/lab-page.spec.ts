import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BacktrackSketch } from '../story/backtrack-sketch/backtrack-sketch';
import { LabPage } from './lab-page';

describe('Página «El algoritmo al rescate»', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  for (const nivel of ['1', '2', '3', '4', '5']) {
    it(`renderiza el nivel ${nivel} sin errores`, async () => {
      const fx = TestBed.createComponent(LabPage);
      fx.componentRef.setInput('nivel', nivel);
      await fx.whenStable();
      const el: HTMLElement = fx.nativeElement;
      expect(el.querySelector('h1')?.textContent).toContain('El algoritmo al rescate');
      expect(el.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain(`Nivel ${nivel}`);
      expect(el.querySelector('hq-player-controls')).not.toBeNull();
    });
  }

  it('un nivel inexistente vuelve al nivel 1', async () => {
    const fx = TestBed.createComponent(LabPage);
    fx.componentRef.setInput('nivel', '9');
    await fx.whenStable();
    expect(fx.nativeElement.querySelector('hq-recursion-lab')).not.toBeNull();
  });

  it('el paso siguiente actualiza sol[] y los contadores (nivel 4)', async () => {
    const fx = TestBed.createComponent(LabPage);
    fx.componentRef.setInput('nivel', '4');
    await fx.whenStable();
    const el: HTMLElement = fx.nativeElement;
    const next = [...el.querySelectorAll<HTMLButtonElement>('hq-player-controls button')].find((b) => b.textContent!.includes('Paso siguiente'))!;
    for (let i = 0; i < 4; i++) next.click();
    await fx.whenStable();
    expect(el.querySelector('.literal')?.textContent).toContain('int[] sol = {0, -1, -1, -1, -1, -1};');
    expect(el.querySelector('hq-player-controls .t-numero')?.textContent).toContain('Paso 5 de');
  });

  it('el árbol de /historia lista cada poda con invitado, mesa, regla y causa', async () => {
    const fx = TestBed.createComponent(BacktrackSketch);
    await fx.whenStable();
    const items = [...(fx.nativeElement as HTMLElement).querySelectorAll('.podas li')];
    expect(items.length).toBe(7);
    for (const li of items) expect(li.textContent).toMatch(/^\s*\S+, mesa \d · .+: .+\.\s*$/);
  });
});
