import { Injectable, signal } from '@angular/core';

/**
 * Resaltado enlazado del laboratorio. Se provee en cada laboratorio (no es
 * global): señalar a un invitado en la escena, la fila de espera, sol[], el
 * árbol, la lista o la prueba de escritorio lo resalta en todos a la vez.
 * Se identifica por la clave estable del invitado (EduGuest.key), nunca por nombre.
 */
@Injectable()
export class LabHighlight {
  /** Clave del invitado resaltado por el puntero o el foco. */
  readonly hovered = signal<string | null>(null);
  /** Clave fijada con clic, Intro o toque (persiste hasta volver a pulsar). */
  readonly pinned = signal<string | null>(null);

  key(): string | null {
    return this.hovered() ?? this.pinned();
  }

  is(key: string | null | undefined): boolean {
    return !!key && this.key() === key;
  }

  enter(key: string): void {
    this.hovered.set(key);
  }

  leave(key: string): void {
    if (this.hovered() === key) this.hovered.set(null);
  }

  toggle(key: string): void {
    this.pinned.update((k) => (k === key ? null : key));
  }

  clear(): void {
    this.hovered.set(null);
    this.pinned.set(null);
  }
}
