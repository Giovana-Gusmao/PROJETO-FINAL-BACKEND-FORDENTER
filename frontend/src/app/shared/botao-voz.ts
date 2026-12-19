import { Component, inject, input, output } from '@angular/core';
import { AcessibilidadeService } from '../core/acessibilidade.service';

/** Botão de microfone: o usuário fala e o texto reconhecido é enviado ao campo. */
@Component({
  selector: 'app-botao-voz',
  template: `
    @if (acess.temDitado) {
      <button type="button" class="voz" [class.ativo]="acess.ouvindo()" [attr.aria-pressed]="acess.ouvindo()"
        [attr.aria-label]="acess.ouvindo() ? 'Parar de ouvir' : rotulo()" [title]="rotulo()" (click)="falar()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" />
        </svg>
      </button>
    }
  `,
})
export class BotaoVoz {
  protected acess = inject(AcessibilidadeService);
  rotulo = input('Falar para preencher o campo');
  texto = output<string>();
  protected falar() { this.acess.ditar((t) => this.texto.emit(t)); }
}
