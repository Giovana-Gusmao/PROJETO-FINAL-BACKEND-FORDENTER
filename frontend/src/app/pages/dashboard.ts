import { CurrencyPipe, DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { mensagemErro } from '../core/erros';
import { Dashboard } from '../core/models';
import { ToastService } from '../core/toast.service';
import { FotoProduto } from '../shared/foto-produto';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, NgTemplateOutlet, RouterLink, FotoProduto],
  styles: [`
    .banner { position: relative; overflow: hidden; border-radius: 20px; padding: 1.6rem 1.8rem; color: #fff; margin-bottom: 1.25rem;
      background: radial-gradient(60% 120% at 100% 0%, rgba(34, 196, 255, .45), transparent 60%), radial-gradient(60% 120% at 0% 100%, rgba(217, 79, 240, .45), transparent 60%), linear-gradient(120deg, #1a0b4a, #5a1fa8); }
    .banner h1 { color: #fff; margin: 0; }
    .banner h1::after { background: linear-gradient(90deg, #22c4ff, #d94ff0); }
    .banner p { margin: .6rem 0 0; color: #e4dcff; }
    .banner img { position: absolute; right: 1rem; top: 50%; translate: 0 -50%; height: 135%; opacity: .22; pointer-events: none; }
    .item-lista { display: flex; align-items: center; gap: .75rem; padding: .5rem 0; border-bottom: 1px solid var(--linha); }
    .item-lista:last-child { border-bottom: 0; }
    .item-lista .nome { flex: 1; min-width: 0; font-weight: 600; }
    .item-lista .qtd { font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .ia-atalho { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; justify-content: space-between; margin-top: 1rem; border-style: dashed; }
  `],
  template: `
    <div class="pagina">
      <section class="banner">
        <h1>Olá, {{ primeiroNome }}!</h1>
        <p>Resumo de hoje, {{ hoje | date:'EEEE, d \\'de\\' MMMM':'':'pt-BR' }}. Os números se atualizam sozinhos a cada 20 segundos.</p>
        <img src="img/marca.webp" alt="" aria-hidden="true">
      </section>

      @if (d(); as d) {
        <div class="grade cols-4">
          <div class="cartao indicador destaque kpi">
            <span class="icone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></span>
            <div><div class="rotulo">Faturamento de hoje</div><div class="valor">{{ d.faturamentoHoje | currency:'BRL' }}</div></div>
          </div>
          <div class="cartao indicador kpi">
            <span class="icone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6"/></svg></span>
            <div><div class="rotulo">Vendas de hoje</div><div class="valor">{{ d.vendasHoje }}</div></div>
          </div>
          <div class="cartao indicador kpi">
            <span class="icone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/></svg></span>
            <div><div class="rotulo">Unidades vendidas hoje</div><div class="valor">{{ d.unidadesVendidasHoje | number:'1.0-0' }}</div></div>
          </div>
          <div class="cartao indicador kpi">
            <span class="icone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg></span>
            <div><div class="rotulo">Lucro de hoje</div><div class="valor">{{ d.lucroHoje | currency:'BRL' }}</div></div>
          </div>
          <div class="cartao indicador kpi">
            <span class="icone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></svg></span>
            <div><div class="rotulo">Despesas de hoje (compras)</div><div class="valor">{{ d.despesasHoje | currency:'BRL' }}</div></div>
          </div>
          <div class="cartao indicador kpi">
            <span class="icone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-6 9 6v11H3zM9 20v-6h6v6"/></svg></span>
            <div><div class="rotulo">Valor em estoque (custo)</div><div class="valor">{{ d.valorEmEstoque | currency:'BRL' }}</div></div>
          </div>
          <a class="cartao indicador kpi" routerLink="/alertas" style="text-decoration:none;color:inherit">
            <span class="icone" [style.background]="d.alertasAbertos > 0 ? 'var(--crit-bg)' : ''" [style.color]="d.alertasAbertos > 0 ? 'var(--crit-tx)' : ''"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 21a2 2 0 0 0 4 0"/></svg></span>
            <div><div class="rotulo">Alertas abertos</div><div class="valor" [style.color]="d.alertasAbertos > 0 ? 'var(--perigo)' : 'inherit'">{{ d.alertasAbertos }}</div></div>
          </a>
        </div>

        <div class="grade cols-2" style="margin-top:1rem">
          <div class="cartao"><h2>Vendidos hoje (contagem automática)</h2>
            <ng-container *ngTemplateOutlet="lista; context: { $implicit: d.vendidosHoje, vazio: 'Nenhuma venda registrada hoje.' }" />
          </div>
          <div class="cartao"><h2>Mais vendidos (30 dias)</h2>
            <ng-container *ngTemplateOutlet="lista; context: { $implicit: d.maisVendidos, vazio: 'Ainda não há vendas no período.' }" />
          </div>
          <div class="cartao"><h2>Menos vendidos (30 dias)</h2>
            <ng-container *ngTemplateOutlet="lista; context: { $implicit: d.menosVendidos, vazio: 'Nenhum produto cadastrado.' }" />
          </div>
        </div>

        <div class="cartao ia-atalho">
          <div><strong>Quer saber o que comprar primeiro?</strong><br><span class="codigo">O assistente com IA analisa os alertas e sugere a ordem de compra.</span></div>
          <a class="botao" routerLink="/alertas">Abrir alertas e análise com IA</a>
        </div>
      } @else {
        <div class="vazio">Carregando indicadores...</div>
      }
    </div>

    <ng-template #lista let-itens let-vazio="vazio">
      @for (r of itens; track r.produtoId) {
        <div class="item-lista">
          <app-foto [url]="r.fotoUrl" [nome]="r.nome" tam="2.6rem" />
          <span class="nome">{{ r.nome }}</span>
          <span class="qtd">{{ r.quantidade | number:'1.0-3' }} {{ r.unidade === 'Quilo' ? 'kg' : 'un' }}</span>
        </div>
      } @empty { <p class="codigo">{{ vazio }}</p> }
    </ng-template>
  `,
})
export class DashboardPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);
  protected primeiroNome = (inject(AuthService).sessao()?.nome ?? '').split(' ')[0];
  protected hoje = new Date();
  protected d = signal<Dashboard | null>(null);

  ngOnInit() {
    this.carregar();
    const t = setInterval(() => this.carregar(), 20000);
    this.destroyRef.onDestroy(() => clearInterval(t));
  }

  private carregar() {
    this.api.dashboard().subscribe({ next: (r) => this.d.set(r), error: (e) => this.toast.erro(mensagemErro(e)) });
  }
}

