import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { mensagemErro } from '../core/erros';
import { Fornecedor, Movimentacao, Produto } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-entradas',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe, DecimalPipe],
  template: `
    <div class="pagina">
      <h1>Entrada de mercadoria</h1>
      <p class="sub">Registre cada produto recebido, com a nota fiscal do fornecedor. O custo informado passa a ser o custo atual do produto.</p>
      <form class="cartao" [formGroup]="form" (ngSubmit)="salvar()">
        <div class="form-grade">
          <label>Produto *
            <select formControlName="produtoId" (change)="aoEscolherProduto()">
              <option [ngValue]="0">Selecione...</option>
              @for (p of produtos(); track p.id) { <option [ngValue]="p.id">{{ p.nome }}</option> }
            </select>
          </label>
          <label>Fornecedor *
            <select formControlName="fornecedorId">
              <option [ngValue]="0">Selecione...</option>
              @for (f of fornecedores(); track f.id) { <option [ngValue]="f.id">{{ f.razaoSocial }}</option> }
            </select>
          </label>
          <label>Quantidade * {{ selecionado()?.unidadeMedida === 'Quilo' ? '(kg)' : '(unidades)' }}
            <input type="number" min="0" step="1" formControlName="quantidade">
          </label>
          <label>Custo unitário (R$) *<input type="number" min="0" step="0.01" formControlName="valorUnitario"></label>
          <label>Nota fiscal *<input formControlName="notaFiscal" placeholder="Nº da NF do fornecedor"></label>
        </div>
        @if (selecionado(); as p) {
          <p class="sub" style="margin:12px 0 0">Estoque atual: <strong>{{ p.estoqueAtual | number:'1.0-3' }}</strong> · ideal: {{ p.estoqueIdeal | number:'1.0-3' }}</p>
        }
        <div style="margin-top:14px"><button type="submit" [disabled]="salvando()">Registrar entrada</button></div>
      </form>

      <h2 style="margin-top:28px">Últimas entradas</h2>
      <div class="tabela-rolagem"><table>
        <thead><tr><th>Data</th><th>Produto</th><th>Fornecedor</th><th>Nota fiscal</th><th class="num">Qtd.</th><th class="num">Custo un.</th><th>Registrado por</th></tr></thead>
        <tbody>
          @for (m of recentes(); track m.id) {
            <tr><td>{{ m.dataHora | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ m.produtoNome }}</td><td>{{ m.fornecedorNome }}</td><td>{{ m.notaFiscal }}</td>
              <td class="num">{{ m.quantidade | number:'1.0-3' }}</td><td class="num">{{ m.valorUnitario | currency:'BRL' }}</td><td>{{ m.usuarioNome }}</td></tr>
          } @empty { <tr><td colspan="7" class="vazio">Nenhuma entrada registrada.</td></tr> }
        </tbody>
      </table></div>
    </div>
  `,
})
export class EntradasPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder).nonNullable;

  protected produtos = signal<Produto[]>([]);
  protected fornecedores = signal<Fornecedor[]>([]);
  protected recentes = signal<Movimentacao[]>([]);
  protected selecionado = signal<Produto | null>(null);
  protected salvando = signal(false);

  protected form = this.fb.group({
    produtoId: [0, Validators.min(1)], fornecedorId: [0, Validators.min(1)],
    quantidade: [0, Validators.min(0.001)], valorUnitario: [0, Validators.min(0)],
    notaFiscal: ['', Validators.required],
  });

  ngOnInit() {
    this.carregarProdutos();
    this.api.fornecedores().subscribe((f) => this.fornecedores.set(f));
    this.carregarRecentes();
  }

  private carregarProdutos() { this.api.produtos().subscribe((p) => this.produtos.set(p)); }
  private carregarRecentes() { this.api.movimentacoes({ tipo: 'Entrada', limite: 15 }).subscribe((m) => this.recentes.set(m)); }

  protected aoEscolherProduto() {
    const p = this.produtos().find((x) => x.id === this.form.controls.produtoId.value) ?? null;
    this.selecionado.set(p);
    if (p) this.form.controls.valorUnitario.setValue(p.precoCusto);
  }

  protected salvar() {
    this.form.markAllAsTouched();
    if (this.form.invalid) { this.toast.erro('Preencha produto, fornecedor, quantidade e nota fiscal.'); return; }
    this.salvando.set(true);
    this.api.registrarEntrada(this.form.getRawValue()).subscribe({
      next: () => {
        this.salvando.set(false);
        this.toast.ok('Entrada registrada. O estoque foi atualizado.');
        this.form.reset({ produtoId: 0, fornecedorId: 0, quantidade: 0, valorUnitario: 0, notaFiscal: '' });
        this.selecionado.set(null);
        this.carregarProdutos();
        this.carregarRecentes();
      },
      error: (e) => { this.salvando.set(false); this.toast.erro(mensagemErro(e)); },
    });
  }
}
