import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { dataIso, diasAtras } from '../core/datas';
import { mensagemErro } from '../core/erros';
import { RelatorioLucro, RelatorioVendas } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-relatorios',
  imports: [CurrencyPipe, DatePipe],
  template: `
    <div class="pagina">
      <h1>Relatórios</h1>
      <p class="sub">Vendas e lucro por período. Use "Imprimir / salvar PDF" para exportar.</p>
      <div class="barra sem-impressao">
        <label>De <input type="date" [value]="de()" (change)="de.set($any($event.target).value)"></label>
        <label>Até <input type="date" [value]="ate()" (change)="ate.set($any($event.target).value)"></label>
        <button (click)="gerar()" [disabled]="carregando()">{{ carregando() ? 'Gerando...' : 'Gerar relatório' }}</button>
        <span class="espaco"></span>
        <button class="sec" (click)="exportar()">Exportar CSV</button>
        <button class="sec" (click)="imprimir()">Imprimir / salvar PDF</button>
      </div>

      @if (erro(); as e) { <div class="cartao" style="border-color:var(--perigo)" role="alert"><strong>Não foi possível gerar o relatório.</strong> {{ e }}</div> }
      @if (geradoEm(); as g) { <p class="sub">Gerado em {{ g | date:'dd/MM/yyyy HH:mm:ss' }} · período de {{ de() }} a {{ ate() }}</p> }
      @if (lucro(); as l) {
        <div class="grade cols-4">
          <div class="cartao indicador destaque"><div class="rotulo">Faturamento</div><div class="valor">{{ l.faturamento | currency:'BRL' }}</div></div>
          <div class="cartao indicador"><div class="rotulo">Custo dos produtos vendidos</div><div class="valor">{{ l.custoDosProdutosVendidos | currency:'BRL' }}</div></div>
          <div class="cartao indicador"><div class="rotulo">Lucro bruto</div><div class="valor">{{ l.lucroBruto | currency:'BRL' }}</div></div>
          <div class="cartao indicador"><div class="rotulo">Despesas com compras</div><div class="valor">{{ l.despesasComCompras | currency:'BRL' }}</div></div>
        </div>
      }
      @if (vendas(); as v) {
        <h2 style="margin-top:24px">Vendas do período ({{ v.quantidadeVendas }})</h2>
        <div class="tabela-rolagem"><table>
          <thead><tr><th>Nº</th><th>Data</th><th>Operador</th><th>Pagamento</th><th>Itens</th><th class="num">Total</th></tr></thead>
          <tbody>
            @for (x of v.vendas; track x.id) {
              <tr><td>{{ x.id }}</td><td>{{ x.dataHora | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ x.operador }}</td>
                <td>{{ x.formaPagamento === 'Cartao' ? 'Cartão' : x.formaPagamento }}</td><td>{{ x.itens.length }}</td><td class="num">{{ x.valorTotal | currency:'BRL' }}</td></tr>
            } @empty { <tr><td colspan="6" class="vazio">Nenhuma venda no período.</td></tr> }
          </tbody>
        </table></div>
      }
    </div>
  `,
})
export class RelatoriosPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  protected de = signal(diasAtras(6));
  protected ate = signal(dataIso());
  protected vendas = signal<RelatorioVendas | null>(null);
  protected lucro = signal<RelatorioLucro | null>(null);
  protected carregando = signal(false);
  protected erro = signal<string | null>(null);
  protected geradoEm = signal<Date | null>(null);

  ngOnInit() { this.gerar(); }

  protected gerar() {
    if (this.de() > this.ate()) { this.toast.erro('A data inicial não pode ser maior que a final.'); return; }
    this.carregando.set(true); this.erro.set(null);
    forkJoin({ lucro: this.api.relatorioLucro(this.de(), this.ate()), vendas: this.api.relatorioVendas(this.de(), this.ate()) }).subscribe({
      next: ({ lucro, vendas }) => {
        this.lucro.set(lucro); this.vendas.set(vendas); this.geradoEm.set(new Date()); this.carregando.set(false);
        this.toast.ok(`Relatório gerado: ${vendas.quantidadeVendas} venda(s) no período.`);
      },
      error: (e) => { this.carregando.set(false); this.erro.set(mensagemErro(e)); this.toast.erro(mensagemErro(e)); },
    });
  }

  protected exportar() {
    const v = this.vendas();
    if (!v) { this.toast.erro('Gere o relatório antes de exportar.'); return; }
    const linhas = ['Nº;Data;Operador;Pagamento;Itens;Total', ...v.vendas.map((x) => [x.id, new Date(x.dataHora).toLocaleString('pt-BR'), x.operador, x.formaPagamento, x.itens.length, x.valorTotal.toFixed(2).replace('.', ',')].join(';'))];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + linhas.join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `relatorio-vendas-${this.de()}-a-${this.ate()}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  }

  protected imprimir() { window.print(); }
}
