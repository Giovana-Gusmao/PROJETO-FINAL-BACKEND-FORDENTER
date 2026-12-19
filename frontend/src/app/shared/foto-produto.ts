import { Component, computed, input, signal } from '@angular/core';

/** Foto do produto; se não houver foto (ou o endereço falhar), mostra o ícone da marca. */
@Component({
  selector: 'app-foto',
  template: `
    @if (ok()) {
      <img class="foto" [src]="url()" [alt]="nome()" loading="lazy" [style.width]="tam()" [style.height]="tam()" (error)="falhou.set(url())">
    } @else {
      <span class="foto vazia" role="img" [attr.aria-label]="'Sem foto: ' + nome()" [style.width]="tam()" [style.height]="tam()">
        <img src="img/marca.webp" alt="" aria-hidden="true">
      </span>
    }
  `,
})
export class FotoProduto {
  url = input<string | null | undefined>(null);
  nome = input('Produto');
  tam = input('3.2rem');
  protected falhou = signal<string | null | undefined>(null);
  protected ok = computed(() => !!this.url() && this.url() !== this.falhou());
}
