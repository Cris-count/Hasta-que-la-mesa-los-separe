import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { COUPLE, GUESTS } from '../../../data/guests/guests.data';
import { Character } from '../../../shared/components/character/character';
import { buildHallLayout } from '../model/hall-layout';
import { circleRadii, project, zIndexOf } from '../model/iso';
import { DEFAULT_CONFIG } from '../model/scene-config';

type Mode = 'svg' | 'hibrido';

interface Result {
  readonly mode: Mode;
  readonly frames: number;
  readonly fps: number;
  readonly avg: number;
  readonly p95: number;
  readonly max: number;
  readonly largos: number;
  readonly montaje: number;
  readonly seleccion: string;
}

const APPEARANCES = [...GUESTS.map((g) => g.appearance), ...COUPLE.map((c) => c.appearance)];

/**
 * PROTOTIPO DE RENDIMIENTO (Fase 05, evaluación técnica). No forma parte de la
 * experiencia: compara dos formas de dibujar el mismo contenido —8 mesas,
 * 48 sillas, 42 personajes, decoración— mientras todos caminan y la cámara
 * se acerca, se aleja y se desplaza.
 *  - «svg»: un único <svg>; personajes clonados como grupos <g> y profundidad
 *    por reordenamiento de nodos.
 *  - «hibrido»: suelo en SVG; mesas, sillas y personajes como elementos HTML
 *    posicionados con SVG propio y profundidad por z-index.
 */
@Component({
  selector: 'hq-render-prototype',
  imports: [Character],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './render-prototype.html',
  styleUrl: './render-prototype.scss',
})
export class RenderPrototype {
  private readonly stage = viewChild.required<ElementRef<HTMLDivElement>>('stage');
  private readonly sprites = viewChild.required<ElementRef<HTMLDivElement>>('sprites');
  protected readonly appearances = APPEARANCES;
  protected readonly results = signal<Result[]>([]);
  protected readonly running = signal<Mode | null>(null);
  protected readonly layout = buildHallLayout(DEFAULT_CONFIG.tables);
  private cancel = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.cancel = true));
  }

  protected async run(mode: Mode, seconds = 6): Promise<void> {
    if (this.running()) return;
    this.running.set(mode);
    const t0 = performance.now();
    const { root, figures, camera } = mode === 'svg' ? this.buildSvg() : this.buildHybrid();
    await new Promise(requestAnimationFrame);
    const montaje = performance.now() - t0;

    // Selección individual: un clic sobre un personaje debe identificarlo.
    const target = figures[17].el;
    let picked = '';
    root.addEventListener('click', (e) => (picked = (e.target as Element).closest('[data-id]')?.getAttribute('data-id') ?? ''), { once: true });
    target.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    // Encuadre: centrar el salón en el escenario y partir de «ajustar».
    const { w, h } = this.origin();
    const sw = this.stage().nativeElement.clientWidth;
    const sh = this.stage().nativeElement.clientHeight;
    const fit = Math.min(sw / w, sh / h);
    const bx = (sw - w) / 2;
    const by = (sh - h) / 2;

    const deltas: number[] = [];
    let last = performance.now();
    const start = last;
    let order = '';
    await new Promise<void>((done) => {
      const frame = (now: number) => {
        deltas.push(now - last);
        last = now;
        const t = (now - start) / 1000;
        // Cámara: acercar/alejar y desplazar.
        // Entre «ajustar» y 2,5 veces más cerca, con desplazamiento.
        const z = fit * (1.75 + 0.75 * Math.sin(t * 1.3));
        camera.style.transform = `translate(${bx + Math.sin(t) * 160}px, ${by + Math.cos(t * 0.7) * 90}px) scale(${z})`;
        // Personajes caminando en círculos alrededor de la pista.
        const c = this.layout.center;
        const items = figures.map((f, i) => {
          const a = t * 0.4 + (i * 2 * Math.PI) / figures.length;
          const r = this.layout.innerAisle + (i % 3) * 3.2;
          const w = { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) };
          const s = project(w);
          return { f, s, z: zIndexOf(w, 3) };
        });
        if (mode === 'svg') {
          for (const it of items) it.f.el.setAttribute('transform', `translate(${it.s.x - 21} ${it.s.y - 87}) scale(0.35)`);
          items.sort((a, b) => a.z - b.z);
          const key = items.map((i) => i.f.id).join();
          if (key !== order) {
            order = key;
            for (const it of items) it.f.el.parentNode!.appendChild(it.f.el);
          }
        } else {
          for (const it of items) {
            it.f.el.style.transform = `translate(${it.s.x - 21}px, ${it.s.y - 87}px)`;
            it.f.el.style.zIndex = String(it.z);
          }
        }
        if (this.cancel || now - start > seconds * 1000) done();
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });

    deltas.shift();
    const sorted = [...deltas].sort((a, b) => a - b);
    const avg = deltas.reduce((a, b) => a + b, 0) / deltas.length;
    this.results.update((r) => [
      ...r,
      {
        mode,
        frames: deltas.length,
        fps: 1000 / avg,
        avg,
        p95: sorted[Math.floor(sorted.length * 0.95)],
        max: sorted[sorted.length - 1],
        largos: deltas.filter((d) => d > 50).length,
        montaje,
        seleccion: picked === figures[17].id ? `correcta (${picked})` : `fallida (${picked || 'nada'})`,
      },
    ]);
    root.remove();
    this.running.set(null);
  }

  private origin() {
    const s = this.layout.size;
    return { ox: (s * 80) / 2 + 40, oy: 160, w: s * 80 + 80, h: s * 40 + 260 };
  }

  private floorSvg(ns: string, svg: SVGElement, ox: number, oy: number): void {
    const s = this.layout.size;
    const pt = (x: number, y: number) => {
      const p = project({ x, y });
      return `${p.x + ox},${p.y + oy}`;
    };
    const floor = document.createElementNS(ns, 'polygon');
    floor.setAttribute('points', [pt(0, 0), pt(s, 0), pt(s, s), pt(0, s)].join(' '));
    floor.setAttribute('fill', 'var(--c-marfil-hondo)');
    floor.setAttribute('stroke', 'var(--c-dorado)');
    svg.appendChild(floor);
    // Decoración: 60 rosas/velas repartidas.
    for (let i = 0; i < 60; i++) {
      const p = project({ x: 0.6 + (i % 10) * (s / 10), y: 0.4 + Math.floor(i / 10) * 0.2 });
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', String(p.x + ox));
      c.setAttribute('cy', String(p.y + oy - 20));
      c.setAttribute('r', '5');
      c.setAttribute('fill', 'var(--c-borgona)');
      svg.appendChild(c);
    }
  }

  private tableSvg(ns: string, r: number): SVGGElement {
    const g = document.createElementNS(ns, 'g') as SVGGElement;
    const { rx, ry } = circleRadii(r);
    g.innerHTML = `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="var(--c-blanco)" stroke="var(--c-dorado)"/>
      <rect x="${-rx}" y="-38" width="${rx * 2}" height="38" fill="var(--c-marfil)"/>
      <ellipse cx="0" cy="-38" rx="${rx}" ry="${ry}" fill="var(--c-blanco)" stroke="var(--c-dorado)"/>
      <circle cx="0" cy="-50" r="9" fill="var(--c-rosa)"/>`;
    return g;
  }

  private buildSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const { ox, oy, w, h } = this.origin();
    const root = document.createElement('div');
    root.className = 'prueba';
    root.style.width = `${w}px`;
    root.style.height = `${h}px`;
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', String(w));
    svg.setAttribute('height', String(h));
    root.appendChild(svg);
    this.floorSvg(ns, svg, ox, oy);
    const objects = document.createElementNS(ns, 'g');
    svg.appendChild(objects);
    for (const t of this.layout.tables) {
      for (const c of t.chairs) {
        const p = project(c.world);
        const r = document.createElementNS(ns, 'rect');
        Object.entries({ x: p.x - 9, y: p.y - 30, width: 18, height: 30, fill: 'var(--c-dorado)' }).forEach(([k, v]) => r.setAttribute(k, String(v)));
        objects.appendChild(r);
      }
      const p = project(t.world);
      const g = this.tableSvg(ns, t.radius);
      g.setAttribute('transform', `translate(${p.x} ${p.y})`);
      objects.appendChild(g);
    }
    const hosts = [...this.sprites().nativeElement.querySelectorAll('hq-character')];
    const figures = hosts.map((host, i) => {
      const g = document.createElementNS(ns, 'g') as SVGGElement;
      g.setAttribute('style', host.getAttribute('style') ?? '');
      g.setAttribute('data-id', `p${i}`);
      g.setAttribute('tabindex', '0');
      const inner = host.querySelector('svg')!.cloneNode(true) as SVGSVGElement;
      inner.setAttribute('width', '120');
      inner.setAttribute('height', '254');
      g.appendChild(inner);
      objects.appendChild(g);
      return { id: `p${i}`, el: g as unknown as HTMLElement };
    });
    objects.setAttribute('transform', `translate(${ox} ${oy})`);
    this.stage().nativeElement.appendChild(root);
    return { root, figures, camera: root };
  }

  private buildHybrid() {
    const ns = 'http://www.w3.org/2000/svg';
    const { ox, oy, w, h } = this.origin();
    const root = document.createElement('div');
    root.className = 'prueba';
    root.style.width = `${w}px`;
    root.style.height = `${h}px`;
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', String(w));
    svg.setAttribute('height', String(h));
    root.appendChild(svg);
    this.floorSvg(ns, svg, ox, oy);
    const layer = document.createElement('div');
    layer.className = 'capa';
    layer.style.transform = `translate(${ox}px, ${oy}px)`;
    root.appendChild(layer);
    const place = (el: HTMLElement, x: number, y: number, z: number) => {
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.style.zIndex = String(z);
      layer.appendChild(el);
    };
    for (const t of this.layout.tables) {
      for (const c of t.chairs) {
        const p = project(c.world);
        const d = document.createElement('div');
        d.className = 'silla';
        place(d, p.x - 9, p.y - 30, zIndexOf(c.world, 2));
      }
      const p = project(t.world);
      const { rx, ry } = circleRadii(t.radius);
      const d = document.createElement('div');
      d.className = 'obj';
      const s = document.createElementNS(ns, 'svg');
      s.setAttribute('width', String(rx * 2));
      s.setAttribute('height', String(ry * 2 + 70));
      s.setAttribute('viewBox', `${-rx} ${-ry - 70} ${rx * 2} ${ry * 2 + 70}`);
      s.appendChild(this.tableSvg(ns, t.radius));
      d.appendChild(s);
      place(d, p.x - rx, p.y - ry - 70, zIndexOf(t.world, 1));
    }
    const hosts = [...this.sprites().nativeElement.querySelectorAll('hq-character')];
    const figures = hosts.map((host, i) => {
      const d = document.createElement('button');
      d.className = 'fig';
      d.setAttribute('data-id', `p${i}`);
      const clone = host.cloneNode(true) as HTMLElement;
      d.appendChild(clone);
      layer.appendChild(d);
      return { id: `p${i}`, el: d as HTMLElement };
    });
    this.stage().nativeElement.appendChild(root);
    return { root, figures, camera: root };
  }
}
