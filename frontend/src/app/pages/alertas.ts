import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { AcessibilidadeService } from '../core/acessibilidade.service';
import { ApiService } from '../core/api.service';
import { mensagemErro } from '../core/erros';
import { AnaliseIa, Alerta } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-alertas',
  imports: [DatePipe, DecimalPipe],
  styles: [`
    .ia { position: relative; margin-bottom: 1.4rem; border: 1px solid transparent;
      background: linear-gradient(var(--superficie), var(--superficie)) padding-box, var(--grad-frio) border-box; }
    .ia-topo { display: flex; gap: .9rem; align-items: flex-start; }
    .ia-icone { flex: none; width: 2.9rem; height: 2.9rem; border-radius: 12px; background: var(--grad-frio); color: #fff; display: grid; place-items: center; }
    .ia-icone svg { width: 1.5rem; height: 1.5rem; }
    .ia h2 { margin: 0; }
    .ia .sub { margin: .2rem 0 1rem; }
    .ia-texto { white-space: pre-wrap; font: inherit; background: var(--superficie-2); border: 1px solid var(--linha); border-radius: 12px; padding: 1rem; margin: .9rem 0 .4rem; line-height: 1.6; }
  `],
  template: `
    <div class="pagina">
      <h1>Alertas de estoque</h1>
      <p class="sub">Reposição: o estoque chegou à metade do ideal. Crítico: restam poucas unidades. O alerta se encerra sozinho quando uma entrada recoloca o estoque acima do limite. Atualiza a cada 20 segundos.</p>

      <section class="cartao ia" aria-labelledby="ia-titulo">
        <div class="ia-topo">
          <span class="ia-icone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg></span>
          <div>
            <h2 id="ia-titulo">Assistente de reposição (IA)</h2>
            <p class="sub">Usa o Google Gemini para priorizar o que comprar. Os números (estoque, vendas e dias restantes) vêm do sistema; a IA só organiza e explica. Nenhum dado de cliente é enviado.</p>
          </div>
        </div>
        <div class="barra" style="margin-bottom:0">
          <button type="button" (click)="analisar()" [disabled]="carregandoIa()">{{ carregandoIa() ? 'Analisando...' : 'Analisar estoque com IA' }}</button>
          @if (ia(); as r) {
            <button type="button" class="sec" (click)="ouvir(r.texto)">Ouvir a análise</button>
          }
        </div>
        @if (erroIa()) { <p class="erro-campo" role="alert" style="margin:.8rem 0 0">{{ erroIa() }}</p> }
        @if (ia(); as r) {
          <pre class="ia-texto" aria-live="polite">{{ r.texto }}</pre>
          <p class="codigo" style="margin:0">Gerado em {{ r.geradoEm | date:'dd/MM/yyyy HH:mm' }} · {{ r.produtosAnalisados }} produto(s) analisado(s) · modelo {{ r.modelo }}. Confira antes de comprar: a IA pode errar.</p>
        }
      </section>

      <div class="barra">
        <button [class.sec]="filtro() !== 'Aberto'" (click)="mudar('Aberto')">Abertos</button>
        <button [class.sec]="filtro() !== 'Resolvido'" (click)="mudar('Resolvido')">Resolvidos</button>
        <button [class.sec]="filtro() !== ''" (click)="mudar('')">Todos</button>
      </div>
      <div class="tabela-rolagem"><table>
        <thead><tr><th>Produto</th><th>Tipo</th><th class="num">Estoque agora</th><th class="num">Ideal</th><th class="num">Sugestão de compra</th><th>Aberto em</th><th>Situação</th></tr></thead>
        <tbody>
          @for (a of lista(); track a.id) {
            <tr>
              <td><strong>{{ a.produtoNome }}</strong></td>
              <td><span class="selo" [class.critico]="a.tipo === 'Critico'" [class.reposicao]="a.tipo === 'Reposicao'">{{ a.tipo === 'Critico' ? 'Crítico' : 'Reposição' }}</span></td>
              <td class="num">{{ a.estoqueAtual | number:'1.0-3' }}</td>
              <td class="num">{{ a.estoqueIdeal | number:'1.0-3' }}</td>
              <td class="num"><strong>{{ a.sugestaoCompra | number:'1.0-3' }}</strong></td>
              <td>{{ a.dataCriacao | date:'dd/MM/yyyy HH:mm' }}</td>
              <td>@if (a.status === 'Aberto') { <span class="selo perigo">Aberto</span> } @else { <span class="selo">Resolvido em {{ a.dataResolucao | date:'dd/MM HH:mm' }}</span> }</td>
            </tr>
          } @empty { <tr><td colspan="7" class="vazio">Nenhum alerta {{ filtro() === 'Aberto' ? 'aberto' : '' }}. Estoque sob controle.</td></tr> }
        </tbody>
      </table></div>
    </div>
  `,
})
export class AlertasPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private acess = inject(AcessibilidadeService);
  private destroyRef = inject(DestroyRef);
  protected lista = signal<Alerta[]>([]);
  protected filtro = signal<'Aberto' | 'Resolvido' | ''>('Aberto');
  protected ia = signal<AnaliseIa | null>(null);
  protected erroIa = signal('');
  protected carregandoIa = signal(false);

  ngOnInit() {
    this.carregar();
    const t = setInterval(() => this.carregar(), 20000);
    this.destroyRef.onDestroy(() => clearInterval(t));
  }

  protected mudar(f: 'Aberto' | 'Resolvido' | '') { this.filtro.set(f); this.carregar(); }

  private carregar() {
    this.api.alertas(this.filtro()).subscribe({ next: (l) => this.lista.set(l), error: (e) => this.toast.erro(mensagemErro(e)) });
  }

  protected analisar() {
    this.carregandoIa.set(true);
    this.erroIa.set('');
    this.api.analiseIa().subscribe({
      next: (r) => { this.ia.set(r); this.carregandoIa.set(false); },
      error: (e) => { this.erroIa.set(mensagemErro(e)); this.carregandoIa.set(false); },
    });
  }

  protected ouvir(texto: string) { this.acess.falar(texto); }
}
