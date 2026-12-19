import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; texto: string; tipo: 'ok' | 'erro' | 'alerta'; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly itens = signal<Toast[]>([]);
  private seq = 0;

  ok(texto: string) { this.mostrar(texto, 'ok'); }
  erro(texto: string) { this.mostrar(texto, 'erro', 7000); }
  alerta(texto: string) { this.mostrar(texto, 'alerta', 8000); }

  private mostrar(texto: string, tipo: Toast['tipo'], ms = 4500) {
    const id = ++this.seq;
    this.itens.update((l) => [...l, { id, texto, tipo }]);
    setTimeout(() => this.itens.update((l) => l.filter((t) => t.id !== id)), ms);
  }
}
