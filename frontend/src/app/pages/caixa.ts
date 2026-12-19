import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { ApiService } from '../core/api.service';
import { mensagemErro } from '../core/erros';
import { FormaPagamento, Produto, Venda } from '../core/models';
import { ToastService } from '../core/toast.service';
import { BotaoVoz } from '../shared/botao-voz';
import { FotoProduto } from '../shared/foto-produto';
import { CheckoutPagamento } from './checkout-pagamento';
import { Comprovante } from './comprovante';

interface Linha { produto: Produto; quantidade: number; }

@Component({
  selector: 'app-caixa',
  imports: [CurrencyPipe, DecimalPipe, CheckoutPagamento, Comprovante, FotoProduto, BotaoVoz],
  styles: [`
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 23rem; gap: 1.25rem; align-items: start; }
    .etiqueta-total { position: relative; color: #fff; border-radius: 8px 28px 8px 28px; padding: 1.1rem 1.4rem 1.2rem; transform: rotate(-1.5deg); margin-bottom: 1.2rem;
      background: radial-gradient(80% 120% at 100% 0%, rgba(34, 196, 255, .55), transparent 60%), var(--grad); box-shadow: 0 14px 30px -14px rgba(131, 48, 204, .9); }
    .etiqueta-total::before { content: ""; position: absolute; top: .7rem; left: .8rem; width: .7rem; height: .7rem; border-radius: 50%; background: var(--fundo); box-shadow: inset 0 1px 3px rgba(0, 0, 0, .4); }
    .etiqueta-total .rotulo { font-weight: 700; padding-left: 1.1rem; opacity: .92; }
    .etiqueta-total .valor { font-size: clamp(2.1rem, 1.6rem + 1.6vw, 2.9rem); font-weight: 800; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; line-height: 1.1; }
    .sugestao { display: flex; align-items: center; gap: .7rem; width: 100%; text-align: left; background: var(--superficie); color: var(--ink); border: 1px solid var(--linha-forte); border-radius: 10px; margin-top: .4rem; box-shadow: none; justify-content: flex-start; }
    .sugestao .nome { flex: 1; }
    input.qtd { width: 6rem; text-align: right; }
    .produto-linha { display: flex; align-items: center; gap: .7rem; }
    .contador { display: inline-block; background: var(--primaria-suave); color: var(--primaria); font-weight: 800; border-radius: 999px; padding: .05rem .7rem; font-size: .85rem; }
    @media (max-width: 1000px) { .layout { grid-template-columns: 1fr; } .etiqueta-total { transform: none; } }
  `],
  template: `
    <div class="pagina">
      <h1>Caixa</h1>
      <p class="sub">Leia o código de barras (ou digite) e tecle Enter. Produtos sem código de barras usam o código interno ou o nome. Você também pode falar o nome do produto pelo microfone.</p>

      <div class="layout">
        <div>
          <div class="barra">
            <label style="flex:1;min-width:14rem">Código de barras, código interno ou nome
              <span class="campo-voz">
                <input #campo [value]="codigo()" (input)="codigo.set($any($event.target).value)" (keydown.enter)="buscar()" autofocus autocomplete="off">
                <app-botao-voz rotulo="Falar o nome do produto" (texto)="codigo.set($event); buscar()" />
              </span>
            </label>
            <button type="button" (click)="buscar()">Adicionar</button>
          </div>

          @for (p of sugestoes(); track p.id) {
            <button type="button" class="sugestao" (click)="escolher(p)">
              <app-foto [url]="p.fotoUrl" [nome]="p.nome" tam="2.6rem" />
              <span class="nome">{{ p.nome }} <span class="codigo">{{ p.codigoInterno }}</span></span><strong>{{ p.precoVenda | currency:'BRL' }}</strong>
            </button>
          }

          @if (carrinho().length === 0) {
            <div class="vazio" style="margin-top:.8rem">Nenhum item na venda. Leia o primeiro produto para começar.</div>
          } @else {
            <p style="margin:.4rem 0"><span class="contador">{{ carrinho().length }} produto(s) na venda</span></p>
            <div class="tabela-rolagem">
              <table>
                <thead><tr><th>Produto</th><th class="num">Preço</th><th class="num">Qtd.</th><th class="num">Subtotal</th><th></th></tr></thead>
                <tbody>
                  @for (l of carrinho(); track l.produto.id; let i = $index) {
                    <tr>
                      <td><div class="produto-linha">
                        <app-foto [url]="l.produto.fotoUrl" [nome]="l.produto.nome" tam="3rem" />
                        <span>{{ l.produto.nome }}<br><span class="codigo">{{ l.produto.unidadeMedida === 'Quilo' ? 'vendido por kg' : 'unidade' }} · estoque {{ l.produto.estoqueAtual | number:'1.0-3' }}</span></span>
                      </div></td>
                      <td class="num">{{ l.produto.precoVenda | currency:'BRL' }}</td>
                      <td class="num"><input class="qtd" type="number" min="0" [step]="l.produto.unidadeMedida === 'Quilo' ? 0.001 : 1" [value]="l.quantidade" (change)="alterar(i, +$any($event.target).value)" [attr.aria-label]="'Quantidade de ' + l.produto.nome"></td>
                      <td class="num"><strong>{{ l.quantidade * l.produto.precoVenda | currency:'BRL' }}</strong></td>
                      <td><button type="button" class="sec mini" (click)="remover(i)">Remover</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <aside class="cartao">
          <div class="etiqueta-total"><div class="rotulo">Total da venda</div><div class="valor" aria-live="polite">{{ total() | currency:'BRL' }}</div></div>
          <div class="form-grade" style="grid-template-columns:1fr">
            <label>Forma de pagamento
              <select [value]="forma()" (change)="forma.set($any($event.target).value)">
                <option value="Dinheiro">Dinheiro</option><option value="Cartao">Cartão</option><option value="Pix">Pix</option>
              </select>
            </label>
            @if (forma() === 'Dinheiro') {
              <label>Valor recebido (R$)
                <input type="number" min="0" step="0.01" [value]="recebido() ?? ''" (input)="recebido.set($any($event.target).value === '' ? null : +$any($event.target).value)">
              </label>
              <div class="indicador"><span class="rotulo">Troco</span> <span class="valor" style="font-size:1.5rem">{{ troco() | currency:'BRL' }}</span></div>
              @if (faltando() > 0) { <span class="erro-campo">Faltam {{ faltando() | currency:'BRL' }} para cobrir o total.</span> }
            }
            <label>CPF do cliente (opcional)
              <input [value]="cpf()" (input)="mascaraCpf($event)" placeholder="000.000.000-00" maxlength="14" inputmode="numeric">
              @if (cpf().trim() && !cpfOk()) { <span class="erro-campo">CPF incompleto: digite os 11 números.</span> }
            </label>
          </div>
          <button type="button" class="etiqueta" style="width:100%;margin-top:1rem;padding:.9rem;font-size:1.05rem" [disabled]="!podeFinalizar()" (click)="finalizar()">
            {{ enviando() ? 'Finalizando...' : 'Finalizar venda' }}
          </button>
          @if (carrinho().length > 0) { <button type="button" class="link" style="margin-top:.4rem" (click)="limpar()">Cancelar venda atual</button> }
        </aside>
      </div>
    </div>

    @if (checkout()) {
      <app-checkout-pagamento [total]="total()" [venda]="vendaPayload()" [abaInicial]="forma() === 'Pix' ? 'pix' : 'credito'" (concluida)="pagamentoConcluido($event)" (cancelar)="checkout.set(false)" />
    }

    @if (concluida(); as v) {
      <div class="modal-fundo">
        <div class="modal estreito" role="dialog" aria-modal="true" aria-label="Venda finalizada">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem"><h2 style="margin:0">Venda finalizada</h2><button type="button" class="sec mini" aria-label="Fechar comprovante" title="Fechar" (click)="novaVenda()">&times;</button></div>
          <app-comprovante [venda]="v" />
          <div class="modal-acoes sem-impressao">
            <button type="button" class="sec" (click)="imprimir()">Imprimir</button>
            <button type="button" (click)="novaVenda()">Nova venda</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class CaixaPage {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private campo = viewChild<ElementRef<HTMLInputElement>>('campo');

  protected codigo = signal('');
  protected sugestoes = signal<Produto[]>([]);
  protected carrinho = signal<Linha[]>([]);
  protected forma = signal<FormaPagamento>('Dinheiro');
  protected recebido = signal<number | null>(null);
  protected cpf = signal('');
  protected enviando = signal(false);
  protected checkout = signal(false);
  protected cpfOk = computed(() => this.cpf().replace(/\D/g, '').length === 11);
  protected concluida = signal<Venda | null>(null);

  protected total = computed(() => Math.round(this.carrinho().reduce((s, l) => s + l.quantidade * l.produto.precoVenda, 0) * 100) / 100);
  protected faltando = computed(() => (this.forma() === 'Dinheiro' ? Math.max(this.total() - (this.recebido() ?? 0), 0) : 0));
  protected troco = computed(() => Math.max((this.recebido() ?? 0) - this.total(), 0));
  protected podeFinalizar = computed(() => this.carrinho().length > 0 && !this.enviando() && this.faltando() === 0
    && (this.cpf().trim() === '' || this.cpfOk())
    && this.carrinho().every((l) => l.quantidade > 0));

  protected buscar() {
    const termo = this.codigo().trim();
    if (!termo) return;
    this.api.produtoPorCodigo(termo).subscribe({
      next: (p) => this.escolher(p),
      error: (e: unknown) => {
        if (e instanceof HttpErrorResponse && e.status === 404) this.buscarPorNome(termo);
        else this.toast.erro(mensagemErro(e));
      },
    });
  }

  private buscarPorNome(termo: string) {
    this.api.produtos({ busca: termo }).subscribe({
      next: (lista) => {
        if (lista.length === 1) this.escolher(lista[0]);
        else if (lista.length > 1) this.sugestoes.set(lista.slice(0, 6));
        else this.toast.erro('Produto não encontrado.');
      },
      error: (e) => this.toast.erro(mensagemErro(e)),
    });
  }

  protected escolher(p: Produto) {
    this.carrinho.update((l) => {
      const i = l.findIndex((x) => x.produto.id === p.id);
      if (i >= 0) return l.map((x, idx) => (idx === i ? { ...x, quantidade: x.quantidade + 1 } : x));
      return [...l, { produto: p, quantidade: 1 }];
    });
    this.codigo.set('');
    this.sugestoes.set([]);
    this.campo()?.nativeElement.focus();
  }

  protected alterar(i: number, valor: number) {
    if (!(valor > 0)) { this.toast.erro('A quantidade deve ser maior que zero.'); }
    this.carrinho.update((l) => l.map((x, idx) => (idx === i && valor > 0 ? { ...x, quantidade: valor } : x)));
  }

  protected remover(i: number) { this.carrinho.update((l) => l.filter((_, idx) => idx !== i)); }

  protected limpar() {
    this.carrinho.set([]); this.recebido.set(null); this.cpf.set(''); this.sugestoes.set([]);
  }

  protected vendaPayload = computed(() => ({
    itens: this.carrinho().map((l) => ({ produtoId: l.produto.id, quantidade: l.quantidade })),
    formaPagamento: this.forma(),
    valorRecebido: this.total(),
    cpfCliente: this.cpf().replace(/\D/g, '') || null,
  }));

  protected mascaraCpf(e: Event) {
    const el = e.target as HTMLInputElement;
    const d = el.value.replace(/\D/g, '').slice(0, 11);
    const m = d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    el.value = m;
    this.cpf.set(m);
  }

  protected pagamentoConcluido(v: Venda) { this.checkout.set(false); this.concluida.set(v); this.limpar(); }

  protected finalizar() {
    if (this.forma() !== 'Dinheiro') { this.checkout.set(true); return; }
    this.enviando.set(true);
    this.api.finalizarVenda({
      itens: this.carrinho().map((l) => ({ produtoId: l.produto.id, quantidade: l.quantidade })),
      formaPagamento: this.forma(),
      valorRecebido: this.forma() === 'Dinheiro' ? (this.recebido() ?? 0) : this.total(),
      cpfCliente: this.cpf().replace(/\D/g, '') || null,
    }).subscribe({
      next: (v) => { this.enviando.set(false); this.concluida.set(v); this.limpar(); },
      error: (e) => { this.enviando.set(false); this.toast.erro(mensagemErro(e)); },
    });
  }

  protected novaVenda() { this.concluida.set(null); setTimeout(() => this.campo()?.nativeElement.focus()); }
  protected imprimir() { window.print(); }
}
