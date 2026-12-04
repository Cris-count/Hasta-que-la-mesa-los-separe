import { LabPlayer } from './lab-player';

describe('LabPlayer (reproducción)', () => {
  it('carga en pausa al inicio y respeta los límites de anterior y siguiente', () => {
    const p = new LabPlayer();
    p.load(5);
    expect(p.index()).toBe(0);
    expect(p.playing()).toBe(false);
    p.prev();
    expect(p.index()).toBe(0);
    p.toEnd();
    expect(p.index()).toBe(4);
    p.next();
    expect(p.index()).toBe(4);
    expect(p.atEnd()).toBe(true);
  });

  it('tick solo avanza reproduciendo y se detiene al final', () => {
    const p = new LabPlayer();
    p.load(3);
    p.tick();
    expect(p.index()).toBe(0);
    p.play();
    p.tick();
    p.tick();
    expect(p.index()).toBe(2);
    expect(p.playing()).toBe(false);
    p.play(); // «Repetir» desde el final vuelve al inicio
    expect(p.index()).toBe(0);
  });

  it('pausa, reinicio y cambio de velocidad', () => {
    const p = new LabPlayer();
    p.load(10);
    p.setSpeed('rapida');
    p.play();
    p.tick();
    p.pause();
    expect(p.playing()).toBe(false);
    expect(p.index()).toBe(1);
    p.reset();
    expect(p.index()).toBe(0);
    expect(p.speed()).toBe('rapida');
    expect(p.interval()).toBe(500);
  });

  it('el nivel 5 empieza más adelante y no permite ir antes de su primer paso', () => {
    const p = new LabPlayer();
    p.load(60, 31);
    expect(p.index()).toBe(31);
    p.goTo(0);
    expect(p.index()).toBe(31);
    p.toStart();
    expect(p.atStart()).toBe(true);
    expect(p.progress()).toBe(0);
    p.load(4); // cambiar de nivel reinicia
    expect(p.index()).toBe(0);
  });
});
