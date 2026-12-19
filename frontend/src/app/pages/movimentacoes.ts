import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { diasAtras, dataIso } from '../core/datas';
import { mensagemErro } from '../core/erros';
import { Movimentacao, TipoMov } from '../core/models';
import { ToastService } from '../core/toast.service';

const ROTULOS: Record<TipoMov, string> = {
  Entrada: 'Entrada', Saida: 'Saída (venda)', EstornoEntrada: 'Estorno de entrada', EstornoSaida: 'Estorno de saída',
};

@Component({
  selector: 'app-movimentacoes',
  imports: [CurrencyPipe, DatePipe, DecimalPipe],
  template: `
    <div class="pagina">
      <h1>Movimentações</h1>
      <p class="sub">Histórico imutável: nada é editado nem apagado. Erros são corrigidos por estorno (somente Administrador).</p>
      <div class="barra">
        <label>Tipo
          <select (change)="tipo.set($any($event.target).value)">
            <option value="">Todos</option>
            <option value="Entrada">Entrada</option><option value="Saida">Saída (venda)</option>
            <option value="EstornoEntrada">Estorno de entrada</option><option value="EstornoSaida">Estorno de saída</option>
          </select>
        </label>
        <label>De <input type="date" [value]="de()" (change)="de.set($any($event.target).value)"></label>
        <label>Até <input type="date" [value]="ate()" (change)="ate.set($any($event.target).value)"></label>
        <button (click)="carregar()">Filtrar</button>
      </div>
      <div class="tabela-rolagem"><table>
        <thead><tr><th>Data</th><th>Produto</th><th>Tipo</th><th class="num">Qtd.</th><th class="num">Valor un.</th><th>Origem</th><th>Usuário</th><th></th></tr></thead>
        <tbody>
          @for (m of lista(); track m.id) {
            <tr>
              <td>{{ m.dataHora | date:'dd/MM/yyyy HH:mm' }}</td>
              <td>{{ m.produtoNome }}</td>
              <td><span class="selo" [class.cinza]="m.tipo.startsWith('Estorno')">{{ rotulo(m.tipo) }}</span></td>
              <td class="num">{{ m.quantidade | number:'1.0-3' }}</td>
              <td class="num">{{ m.valorUnitario | currency:'BRL' }}</td>
              <td class="codigo">{{ m.vendaId ? 'Venda ' + m.vendaId : (m.notaFiscal ? 'NF ' + m.notaFiscal : '') }}{{ m.movimentacaoOrigemId ? ' · estorna #' + m.movimentacaoOrigemId : '' }}</td>
              <td>{{ m.usuarioNome }}</td>
              <td>
                @if (m.jaEstornada) { <span class="codigo">estornada</span> }
                @else if (admin && !m.vendaId && (m.tipo === 'Entrada' || m.tipo === 'Saida')) { <button class="perigo mini" (click)="estornar(m)">Estornar</button> }
              </td>
            </tr>
          } @empty { <tr><td colspan="8" class="vazio">Nenhuma movimentação no período.</td></tr> }
        </tbody>
      </table></div>
    </div>
  `,
})
export class MovimentacoesPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  protected admin = inject(AuthService).temPerfil('Administrador');

  protected tipo = signal('');
  protected de = signal(diasAtras(6));
  protected ate = signal(dataIso());
  protected lista = signal<Movimentacao[]>([]);

  ngOnInit() { this.carregar(); }
  protected rotulo(t: TipoMov) { return ROTULOS[t]; }

  protected carregar() {
    this.api.movimentacoes({ tipo: this.tipo() as TipoMov | '', de: this.de(), ate: this.ate(), limite: 300 }).subscribe({
      next: (l) => this.lista.set(l), error: (e) => this.toast.erro(mensagemErro(e)),
    });
  }

  protected estornar(m: Movimentacao) {
    if (!confirm(`Estornar ${m.quantidade} de "${m.produtoNome}"? Será criada uma nova movimentação de efeito contrário.`)) return;
    this.api.estornar(m.id).subscribe({
      next: () => { this.toast.ok('Estorno registrado.'); this.carregar(); },
      error: (e) => this.toast.erro(mensagemErro(e)),
    });
  }
}
