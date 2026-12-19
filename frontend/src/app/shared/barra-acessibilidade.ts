import { Component, inject } from '@angular/core';
import { AcessibilidadeService } from '../core/acessibilidade.service';

/** Controles de acessibilidade: tema claro/escuro, tamanho da letra, leitura em voz alta e aviso sonoro. */
@Component({
  selector: 'app-barra-acessibilidade',
  styles: [`
    .barra-a11y { display: inline-flex; align-items: center; gap: .25rem; padding: .25rem; border-radius: 999px;
      background: var(--superficie); border: 1px solid var(--linha-forte); box-shadow: var(--sombra); }
    button { background: transparent; color: var(--ink); box-shadow: none; min-height: 2.4rem; min-width: 2.4rem; padding: 0 .55rem; border-radius: 999px; font-size: .95rem; }
    button:hover { background: var(--primaria-suave); filter: none; transform: none; }
    button[aria-pressed="true"] { background: var(--grad); color: #fff; }
    button svg { width: 1.2rem; height: 1.2rem; }
    .pct { font-size: .8rem; font-weight: 700; min-width: 2.6rem; text-align: center; color: var(--ink-soft); font-variant-numeric: tabular-nums; }
    .sep { width: 1px; height: 1.4rem; background: var(--linha-forte); margin: 0 .15rem; }
  `],
  template: `
    <div class="barra-a11y" role="toolbar" aria-label="Acessibilidade">
      <button type="button" (click)="a.alternarTema()"
        [attr.aria-label]="a.tema() === 'escuro' ? 'Ativar modo claro' : 'Ativar modo escuro'"
        [title]="a.tema() === 'escuro' ? 'Modo claro' : 'Modo escuro'">
        @if (a.tema() === 'escuro') {
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
        } @else {
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
        }
      </button>
      <span class="sep"></span>
      <button type="button" (click)="a.menosFonte()" [disabled]="!a.podeDiminuir()" aria-label="Diminuir o tamanho da letra" title="Diminuir a letra">A−</button>
      <span class="pct" aria-live="polite">{{ a.percentual() }}%</span>
      <button type="button" (click)="a.maisFonte()" [disabled]="!a.podeAumentar()" aria-label="Aumentar o tamanho da letra" title="Aumentar a letra">A+</button>
      @if (a.temFala) {
        <span class="sep"></span>
        <button type="button" (click)="a.alternarLeitura()" [attr.aria-pressed]="a.lendo()"
          [attr.aria-label]="a.lendo() ? 'Parar a leitura' : 'Ouvir esta página em voz alta'" [title]="a.lendo() ? 'Parar a leitura' : 'Ouvir a página (ou o texto selecionado)'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>
        </button>
        <button type="button" (click)="a.alternarAvisoSonoro()" [attr.aria-pressed]="a.avisoSonoro()"
          aria-label="Aviso sonoro quando surgir um alerta de estoque" title="Aviso sonoro de alertas">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 21a2 2 0 0 0 4 0"/></svg>
        </button>
      }
    </div>
  `,
})
export class BarraAcessibilidade {
  protected a = inject(AcessibilidadeService);
}
