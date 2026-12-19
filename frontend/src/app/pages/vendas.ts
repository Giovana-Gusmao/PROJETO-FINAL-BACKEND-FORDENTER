import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { dataIso } from '../core/datas';
import { mensagemErro } from '../core/erros';
import { Venda } from '../core/models';
import { ToastService } from '../core/toast.service';
import { Comprovante } from './comprovante';

@Component({
  selector: 'app-vendas',
  imports: [CurrencyPipe, DatePipe, Comprovante],
  template: `
    <div class="pagina">
      <h1>Vendas</h1>
      <p class="sub">{{ admin ? 'Todas as vendas do período.' : 'Suas vendas do período.' }}</p>
      <div class="barra">
        <label>De <input type="date" [value]="de()" (change)="de.set($any($event.target).value)"></label>
        <label>Até <input type="date" [value]="ate()" (change)="ate.set($any($event.target).value)"></label>
        <button (click)="carregar()">Filtrar</button>
      </div>
      @if (lista().length === 0) {
        <div class="vazio">Nenhuma venda no período.</div>
      } @else {
        <div class="tabela-rolagem"><table>
          <thead><tr><th>Nº</th><th>Data</th><th>Operador</th><th>Pagamento</th><th class="num">Total</th><th>Situação</th><th></th></tr></thead>
          <tbody>
            @for (v of lista(); track v.id) {
              <tr>
                <td>{{ v.id }}</td><td>{{ v.dataHora | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ v.operador }}</td>
                <td>{{ v.formaPagamento === 'Cartao' ? 'Cartão' : v.formaPagamento }}</td>
                <td class="num">{{ v.valorTotal | currency:'BRL' }}</td>
                <td><span class="selo" [class.perigo]="v.status === 'Cancelada'">{{ v.status === 'Cancelada' ? 'Cancelada' : 'Finalizada' }}</span></td>
                <td style="white-space:nowrap">
                  <button class="sec mini" (click)="ver.set(v)">Comprovante</button>
                  @if (admin && v.status === 'Finalizada') { <button class="perigo mini" (click)="cancelar(v)">Cancelar venda</button> }
                </td>
              </tr>
            }
          </tbody>
        </table></div>
      }
    </div>
    @if (ver(); as v) {
      <div class="modal-fundo" (click)="ver.set(null)">
        <div class="modal estreito" (click)="$event.stopPropagation()">
          <app-comprovante [venda]="v" />
          <div class="modal-acoes sem-impressao"><button class="sec" (click)="imprimir()">Imprimir</button><button (click)="ver.set(null)">Fechar</button></div>
        </div>
      </div>
    }
  `,
})
export class VendasPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  protected admin = inject(AuthService).temPerfil('Administrador');

  protected de = signal(dataIso());
  protected ate = signal(dataIso());
  protected lista = signal<Venda[]>([]);
  protected ver = signal<Venda | null>(null);

  ngOnInit() { this.carregar(); }

  protected carregar() {
    this.api.vendas({ de: this.de(), ate: this.ate() }).subscribe({
      next: (l) => this.lista.set(l), error: (e) => this.toast.erro(mensagemErro(e)),
    });
  }

  protected cancelar(v: Venda) {
    if (!confirm(`Cancelar a venda nº ${v.id}? Todos os itens voltarão ao estoque.`)) return;
    this.api.cancelarVenda(v.id).subscribe({
      next: () => { this.toast.ok('Venda cancelada e estoque devolvido.'); this.carregar(); },
      error: (e) => this.toast.erro(mensagemErro(e)),
    });
  }

  protected imprimir() { window.print(); }
}
