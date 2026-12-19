import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { mensagemErro } from '../core/erros';
import { Perfil, Usuario } from '../core/models';
import { ToastService } from '../core/toast.service';

const ROTULOS: Record<Perfil, string> = { Administrador: 'Administrador', Estoquista: 'Estoquista', OperadorCaixa: 'Operador de caixa' };

@Component({
  selector: 'app-usuarios',
  imports: [ReactiveFormsModule],
  template: `
    <div class="pagina">
      <h1>Usuários</h1>
      <p class="sub">Usuários são desativados, nunca apagados, porque o histórico de vendas e movimentações depende deles.</p>
      <div class="barra"><span class="espaco"></span><button class="etiqueta" (click)="abrir(null)">Novo usuário</button></div>
      <div class="tabela-rolagem"><table>
        <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Situação</th><th></th></tr></thead>
        <tbody>
          @for (u of lista(); track u.id) {
            <tr>
              <td>{{ u.nome }}</td><td>{{ u.email }}</td><td>{{ rotulo(u.perfil) }}</td>
              <td><span class="selo" [class.cinza]="!u.ativo">{{ u.ativo ? 'Ativo' : 'Desativado' }}</span></td>
              <td><button class="sec mini" (click)="abrir(u)">Editar</button></td>
            </tr>
          }
        </tbody>
      </table></div>
    </div>
    @if (aberto()) {
      <div class="modal-fundo">
        <form class="modal estreito" [formGroup]="form" (ngSubmit)="salvar()" style="display:grid;gap:12px">
          <h2>{{ editandoId() ? 'Editar usuário' : 'Novo usuário' }}</h2>
          <label>Nome *<input formControlName="nome"></label>
          <label>E-mail *<input type="email" formControlName="email"></label>
          <label>{{ editandoId() ? 'Nova senha (deixe vazio para manter)' : 'Senha * (mín. 6 caracteres)' }}<input type="password" formControlName="senha" autocomplete="new-password"></label>
          <label>Perfil
            <select formControlName="perfil">
              <option value="Administrador">Administrador</option><option value="Estoquista">Estoquista</option><option value="OperadorCaixa">Operador de caixa</option>
            </select>
          </label>
          @if (editandoId()) { <label class="check"><input type="checkbox" formControlName="ativo"> Usuário ativo</label> }
          <div class="modal-acoes">
            <button type="button" class="sec" (click)="aberto.set(false)">Cancelar</button>
            <button type="submit">Salvar usuário</button>
          </div>
        </form>
      </div>
    }
  `,
})
export class UsuariosPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder).nonNullable;

  protected lista = signal<Usuario[]>([]);
  protected aberto = signal(false);
  protected editandoId = signal<number | null>(null);
  protected form = this.fb.group({
    nome: ['', Validators.required], email: ['', [Validators.required, Validators.email]],
    senha: [''], perfil: ['OperadorCaixa' as Perfil], ativo: [true],
  });

  ngOnInit() { this.carregar(); }
  protected rotulo(p: Perfil) { return ROTULOS[p]; }
  private carregar() { this.api.usuarios().subscribe({ next: (l) => this.lista.set(l), error: (e) => this.toast.erro(mensagemErro(e)) }); }

  protected abrir(u: Usuario | null) {
    this.editandoId.set(u?.id ?? null);
    this.form.reset({ nome: u?.nome ?? '', email: u?.email ?? '', senha: '', perfil: u?.perfil ?? 'OperadorCaixa', ativo: u?.ativo ?? true });
    this.aberto.set(true);
  }

  protected salvar() {
    const v = this.form.getRawValue();
    const novo = !this.editandoId();
    if (this.form.invalid || (novo && v.senha.length < 6) || (!novo && v.senha && v.senha.length < 6)) {
      this.toast.erro('Confira nome, e-mail e senha (mínimo de 6 caracteres).'); return;
    }
    const req = novo
      ? this.api.criarUsuario({ nome: v.nome, email: v.email, senha: v.senha, perfil: v.perfil })
      : this.api.atualizarUsuario(this.editandoId()!, { nome: v.nome, email: v.email, perfil: v.perfil, ativo: v.ativo, novaSenha: v.senha || null });
    req.subscribe({
      next: () => { this.toast.ok('Usuário salvo.'); this.aberto.set(false); this.carregar(); },
      error: (e) => this.toast.erro(mensagemErro(e)),
    });
  }
}
