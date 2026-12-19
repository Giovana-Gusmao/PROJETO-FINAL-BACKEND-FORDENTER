import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { mensagemErro } from '../core/erros';
import { Fornecedor } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-fornecedores',
  imports: [ReactiveFormsModule],
  template: `
    <div class="pagina">
      <h1>Fornecedores</h1>
      <p class="sub">Quem vende mercadoria para o mercado. O fornecedor é informado em cada entrada.</p>
      <div class="barra"><span class="espaco"></span><button class="etiqueta" (click)="abrir(null)">Novo fornecedor</button></div>
      <div class="tabela-rolagem"><table>
        <thead><tr><th>Razão social</th><th>CNPJ</th><th>Contato</th><th>Telefone</th><th>E-mail</th><th>Situação</th><th></th></tr></thead>
        <tbody>
          @for (f of lista(); track f.id) {
            <tr>
              <td><strong>{{ f.razaoSocial }}</strong><br><span class="codigo">{{ f.endereco }}</span></td>
              <td class="codigo">{{ f.cnpj }}</td><td>{{ f.nome }}</td><td>{{ f.telefone }}</td><td>{{ f.email }}</td>
              <td><span class="selo" [class.cinza]="!f.ativo">{{ f.ativo ? 'Ativo' : 'Inativo' }}</span></td>
              <td><button class="sec mini" (click)="abrir(f)">Editar</button></td>
            </tr>
          } @empty { <tr><td colspan="7" class="vazio">Nenhum fornecedor cadastrado.</td></tr> }
        </tbody>
      </table></div>
    </div>
    @if (aberto()) {
      <div class="modal-fundo">
        <form class="modal" [formGroup]="form" (ngSubmit)="salvar()">
          <h2>{{ editandoId() ? 'Editar fornecedor' : 'Novo fornecedor' }}</h2>
          <div class="form-grade">
            <label class="largo">Razão social *<input formControlName="razaoSocial"></label>
            <label>CNPJ * (14 dígitos)<input formControlName="cnpj" inputmode="numeric"></label>
            <label>Nome do contato *<input formControlName="nome"></label>
            <label>E-mail *<input type="email" formControlName="email"></label>
            <label>Telefone *<input formControlName="telefone"></label>
            <label class="largo">Endereço *<input formControlName="endereco"></label>
            @if (editandoId()) { <label class="check"><input type="checkbox" formControlName="ativo"> Fornecedor ativo</label> }
          </div>
          <div class="modal-acoes">
            <button type="button" class="sec" (click)="aberto.set(false)">Cancelar</button>
            <button type="submit">Salvar fornecedor</button>
          </div>
        </form>
      </div>
    }
  `,
})
export class FornecedoresPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder).nonNullable;

  protected lista = signal<Fornecedor[]>([]);
  protected aberto = signal(false);
  protected editandoId = signal<number | null>(null);
  protected form = this.fb.group({
    razaoSocial: ['', Validators.required], cnpj: ['', Validators.required], nome: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]], telefone: ['', Validators.required],
    endereco: ['', Validators.required], ativo: [true],
  });

  ngOnInit() { this.carregar(); }
  private carregar() { this.api.fornecedores(true).subscribe((l) => this.lista.set(l)); }

  protected abrir(f: Fornecedor | null) {
    this.editandoId.set(f?.id ?? null);
    this.form.reset({
      razaoSocial: f?.razaoSocial ?? '', cnpj: f?.cnpj ?? '', nome: f?.nome ?? '', email: f?.email ?? '',
      telefone: f?.telefone ?? '', endereco: f?.endereco ?? '', ativo: f?.ativo ?? true,
    });
    this.aberto.set(true);
  }

  protected salvar() {
    this.form.markAllAsTouched();
    if (this.form.invalid) { this.toast.erro('Preencha todos os campos obrigatórios com dados válidos.'); return; }
    this.api.salvarFornecedor({ id: this.editandoId() ?? undefined, ...this.form.getRawValue() }).subscribe({
      next: () => { this.toast.ok('Fornecedor salvo.'); this.aberto.set(false); this.carregar(); },
      error: (e) => this.toast.erro(mensagemErro(e)),
    });
  }
}
