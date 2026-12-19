import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { Venda } from '../core/models';

@Component({
  selector: 'app-comprovante',
  imports: [CurrencyPipe, DatePipe, DecimalPipe],
  styles: [`
    .papel { font-family: ui-monospace, Consolas, monospace; font-size: .85rem; border: 1px dashed #9aa9a1; padding: 16px; background: #fffef8; color: #1d1b2e; }
    .papel h3 { margin: 0 0 2px; text-align: center; }
    .papel p { margin: 0; text-align: center; color: #5c5a6e; }
    .linha { display: flex; justify-content: space-between; gap: 8px; }
    hr { border: 0; border-top: 1px dashed #9aa9a1; margin: 10px 0; }
    .total { font-weight: 700; font-size: 1.05rem; }
  `],
  template: `
    @let v = venda();
    <div class="papel">
      <h3>GUSMÃO ALIMENTOS</h3>
      <p>Comprovante de venda · documento sem valor fiscal</p>
      <hr>
      <div class="linha"><span>Venda nº {{ v.id }}</span><span>{{ v.dataHora | date:'dd/MM/yyyy HH:mm' }}</span></div>
      <div>Operador: {{ v.operador }}</div>
      @if (v.cpfCliente) { <div>CPF: {{ v.cpfCliente }}</div> }
      @if (v.status === 'Cancelada') { <div><strong>*** VENDA CANCELADA ***</strong></div> }
      <hr>
      @for (i of v.itens; track i.produtoId) {
        <div>{{ i.produtoNome }}</div>
        <div class="linha"><span>{{ i.quantidade | number:'1.0-3' }} {{ i.unidadeMedida === 'Quilo' ? 'kg' : 'un' }} x {{ i.precoUnitario | currency:'BRL' }}</span><span>{{ i.subtotal | currency:'BRL' }}</span></div>
      }
      <hr>
      <div class="linha total"><span>TOTAL</span><span>{{ v.valorTotal | currency:'BRL' }}</span></div>
      <div class="linha"><span>Pagamento</span><span>{{ v.formaPagamento === 'Cartao' ? 'Cartão' : v.formaPagamento }}</span></div>
      @if (v.formaPagamento === 'Dinheiro') {
        <div class="linha"><span>Recebido</span><span>{{ v.valorRecebido | currency:'BRL' }}</span></div>
        <div class="linha"><span>Troco</span><span>{{ v.troco | currency:'BRL' }}</span></div>
      }
    </div>
  `,
})
export class Comprovante {
  venda = input.required<Venda>();
}
