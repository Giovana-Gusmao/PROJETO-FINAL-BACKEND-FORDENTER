import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { mensagemErro } from '../core/erros';
import { Categoria } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-categorias',
  imports: [ReactiveFormsModule],
  template: `
    <div class="pagina">
      <h1>Categorias</h1>
      <p class="sub">Grupos de produtos, como Mercearia, Bebidas e Limpeza.</p>
      <form class="barra" [formGroup]="form" (ngSubmit)="salvar()">
        <label>{{ editando() ? 'Editar categoria' : 'Nova categoria' }}<input formControlName="nome" placeholder="Nome da categoria"></label>
        @if (editando()) { <label class="check"><input type="checkbox" formControlName="ativo"> Ativa</label> }
        <button type="submit">{{ editando() ? 'Salvar alterações' : 'Adicionar' }}</button>
        @if (editando()) { <button type="button" class="sec" (click)="cancelar()">Cancelar</button> }
      </form>
      <div class="tabela-rolagem"><table>
        <thead><tr><th>Nome</th><th>Situação</th><th></th></tr></thead>
        <tbody>
          @for (c of lista(); track c.id) {
            <tr>
              <td>{{ c.nome }}</td>
              <td><span class="selo" [class.cinza]="!c.ativo">{{ c.ativo ? 'Ativa' : 'Inativa' }}</span></td>
              <td><button class="sec mini" (click)="editar(c)">Editar</button></td>
            </tr>
          } @empty { <tr><td colspan="3" class="vazio">Nenhuma categoria cadastrada.</td></tr> }
        </tbody>
      </table></div>
    </div>
  `,
})
export class CategoriasPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder).nonNullable;

  protected lista = signal<Categoria[]>([]);
  protected editando = signal<Categoria | null>(null);
  protected form = this.fb.group({ nome: ['', Validators.required], ativo: [true] });

  ngOnInit() { this.carregar(); }
  private carregar() { this.api.categorias(true).subscribe((l) => this.lista.set(l)); }

  protected editar(c: Categoria) { this.editando.set(c); this.form.reset({ nome: c.nome, ativo: c.ativo }); }
  protected cancelar() { this.editando.set(null); this.form.reset({ nome: '', ativo: true }); }

  protected salvar() {
    if (this.form.invalid) { this.toast.erro('Informe o nome da categoria.'); return; }
    const v = this.form.getRawValue();
    this.api.salvarCategoria({ id: this.editando()?.id, nome: v.nome, ativo: v.ativo }).subscribe({
      next: () => { this.toast.ok('Categoria salva.'); this.cancelar(); this.carregar(); },
      error: (e) => this.toast.erro(mensagemErro(e)),
    });
  }
}
