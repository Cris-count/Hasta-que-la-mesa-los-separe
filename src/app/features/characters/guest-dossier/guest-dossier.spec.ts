import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RespuestaMotor } from '../../../core/interfaces/seating-engine.port';
import { SeatingSessionService } from '../../../core/services/seating-session.service';
import { WeddingDataService } from '../../../core/services/wedding-data.service';
import { GuestDossier } from './guest-dossier';

describe('Expediente: mesa asignada', () => {
  beforeEach(() => {
    globalThis.localStorage?.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  async function render(): Promise<HTMLElement> {
    const fx = TestBed.createComponent(GuestDossier);
    fx.componentRef.setInput('guestId', 0);
    await fx.whenStable();
    return fx.nativeElement as HTMLElement;
  }

  function confirmar(): void {
    const session = TestBed.inject(SeatingSessionService);
    session.current.set({
      tipo: 'inicial',
      asignacion: { '0': 2 },
      respuesta: {} as RespuestaMotor,
      huella: session.huellaActual(),
      fecha: '2026-12-04T00:00:00Z',
    });
  }

  it('sin distribución dice «Sin asignar»', async () => {
    const el = await render();
    expect(el.textContent).toContain('Sin asignar');
    expect(el.textContent).toContain('La calculará el motor de backtracking en Java.');
  });

  it('con una distribución vigente muestra la mesa que dio el motor', async () => {
    confirmar();
    const el = await render();
    expect(el.textContent).toContain('Mesa 3');
    expect(el.textContent).toContain('Según la distribución vigente del motor Java.');
  });

  it('si los datos cambiaron después, no presenta la mesa como vigente', async () => {
    confirmar();
    TestBed.inject(WeddingDataService).removeGuest(39);
    const el = await render();
    expect(el.textContent).not.toContain('Mesa 3');
    expect(el.textContent).toContain('Los datos cambiaron después de la última distribución');
  });
});
