import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { mensagemErro } from '../core/erros';
import { IMAGENS_PRODUTOS } from '../core/imagens';
import { Categoria, Produto } from '../core/models';
import { ToastService } from '../core/toast.service';
import { BotaoVoz } from '../shared/botao-voz';
import { FotoProduto } from '../shared/foto-produto';

@Component({
  selector: 'app-produtos',
  imports: [ReactiveFormsModule, CurrencyPipe, DecimalPipe, FotoProduto, BotaoVoz],
  template: `
    <div class="pagina">
      <h1>Produtos</h1>
      <p class="sub">Cadastro e situação do estoque. O saldo só muda por entradas e vendas.</p>

      <div class="barra">
        <label style="min-width:240px">Buscar (nome, marca ou código)
          <span class="campo-voz">
            <input [value]="busca()" (input)="busca.set($any($event.target).value)" (keydown.enter)="carregar()">
            <app-botao-voz rotulo="Falar o nome do produto" (texto)="busca.set($event); carregar()" />
          </span>
        </label>
        <label>Categoria
          <select (change)="categoriaFiltro.set(+$any($event.target).value || null); carregar()">
            <option value="">Todas</option>
            @for (c of categorias(); track c.id) { <option [value]="c.id">{{ c.nome }}</option> }
          </select>
        </label>
        <label class="check"><input type="checkbox" [checked]="inativos()" (change)="inativos.set($any($event.target).checked); carregar()"> Mostrar inativos</label>
        <button (click)="carregar()">Buscar</button>
        <span class="espaco"></span>
        <button class="etiqueta" (click)="abrir(null)">Novo produto</button>
      </div>

      @if (lista().length === 0) {
        <div class="vazio">Nenhum produto encontrado.</div>
      } @else {
        <div class="tabela-rolagem"><table>
          <thead><tr><th></th><th>Produto</th><th>Códigos</th><th>Categoria</th><th class="num">Preço</th><th class="num">Estoque</th><th>Situação</th><th></th></tr></thead>
          <tbody>
            @for (p of lista(); track p.id) {
              <tr [style.opacity]="p.ativo ? 1 : .55">
                <td><app-foto [url]="p.fotoUrl" [nome]="p.nome" tam="3.4rem" /></td>
                <td><strong>{{ p.nome }}</strong><br><span class="codigo">{{ p.marca }}</span></td>
                <td class="codigo">{{ p.codigoBarras ?? '—' }}<br>int. {{ p.codigoInterno }}</td>
                <td>{{ p.categoriaNome }}</td>
                <td class="num">{{ p.precoVenda | currency:'BRL' }}<br><span class="codigo">custo {{ p.precoCusto | currency:'BRL' }}</span></td>
                <td class="num">{{ p.estoqueAtual | number:'1.0-3' }} {{ p.unidadeMedida === 'Quilo' ? 'kg' : 'un' }}<br><span class="codigo">ideal {{ p.estoqueIdeal | number:'1.0-3' }}</span></td>
                <td>
                  @if (!p.ativo) { <span class="selo cinza">Inativo</span> }
                  @else if (p.situacaoEstoque === 'Critico') { <span class="selo critico">Crítico</span> }
                  @else if (p.situacaoEstoque === 'Reposicao') { <span class="selo reposicao">Repor</span> }
                  @else { <span class="selo">Normal</span> }
                </td>
                <td style="white-space:nowrap">
                  <button class="sec mini" (click)="abrir(p)">Editar</button>
                  @if (p.ativo) { <button class="sec mini" (click)="inativar(p)">Inativar</button> }
                  @if (admin) { <button class="sec mini" (click)="excluir(p)">Excluir</button> }
                </td>
              </tr>
            }
          </tbody>
        </table></div>
      }
    </div>

    @if (aberto()) {
      <div class="modal-fundo">
        <form class="modal" [formGroup]="form" (ngSubmit)="salvar()">
          <h2>{{ editandoId() ? 'Editar produto' : 'Novo produto' }}</h2>
          <div class="form-grade">
            <label class="largo">Nome *<input formControlName="nome" [class.invalido]="inv('nome')"></label>
            <label>Marca<input formControlName="marca"></label>
            <label>Categoria *
              <select formControlName="categoriaId" [class.invalido]="inv('categoriaId')">
                <option [ngValue]="0">Selecione...</option>
                @for (c of categorias(); track c.id) { <option [ngValue]="c.id">{{ c.nome }}</option> }
              </select>
            </label>
            <label>Código de barras<input formControlName="codigoBarras" inputmode="numeric"></label>
            <label>Código interno (vazio = gerar)<input formControlName="codigoInterno"></label>
            <label>Vendido por
              <select formControlName="unidadeMedida"><option value="Unidade">Unidade</option><option value="Quilo">Quilo (peso)</option></select>
            </label>
            <label>Preço de custo (R$)<input type="number" step="0.01" min="0" formControlName="precoCusto"></label>
            <label>Preço de venda (R$) *<input type="number" step="0.01" min="0.01" formControlName="precoVenda" [class.invalido]="inv('precoVenda')"></label>
            <label>Estoque ideal (meta, não é a quantidade atual)<input type="number" step="1" min="0" formControlName="estoqueIdeal"></label>
            <label>Estoque mínimo (crítico)<input type="number" step="1" min="0" formControlName="estoqueMinimo"></label>
            @if (!editandoId()) { <label>Estoque inicial (quantidade que você tem agora)<input type="number" step="1" min="0" formControlName="estoqueInicial"></label> }
            <label class="largo">Descrição<input formControlName="descricao"></label>
            <label>Imagem da biblioteca
              <select (change)="escolherImagem($any($event.target).value)">
                <option value="">Escolher...</option>
                @for (i of imagens; track i.url) { <option [value]="i.url">{{ i.rotulo }}</option> }
              </select>
            </label>
            <label>Endereço da foto (opcional)<input formControlName="fotoUrl" placeholder="img/produtos/sal.webp ou https://..."></label>
            <div class="largo"><app-foto [url]="fotoAtual()" nome="Prévia da foto" tam="5.5rem" /></div>
            @if (editandoId()) { <label class="check"><input type="checkbox" formControlName="ativo"> Produto ativo</label> }
          </div>
          @if (editandoId() && !admin) { <p class="sub" style="margin-top:12px">Somente o Administrador altera o preço de venda.</p> }
          <div class="modal-acoes">
            <button type="button" class="sec" (click)="aberto.set(false)">Cancelar</button>
            <button type="submit" [disabled]="salvando()">Salvar produto</button>
          </div>
        </form>
      </div>
    }
  `,
})
export class ProdutosPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder).nonNullable;
  protected admin = inject(AuthService).temPerfil('Administrador');

  protected lista = signal<Produto[]>([]);
  protected categorias = signal<Categoria[]>([]);
  protected busca = signal('');
  protected categoriaFiltro = signal<number | null>(null);
  protected inativos = signal(false);
  protected aberto = signal(false);
  protected editandoId = signal<number | null>(null);
  protected salvando = signal(false);
  protected imagens = IMAGENS_PRODUTOS;
  protected fotoAtual = signal('');

  protected form = this.fb.group({
    nome: ['', Validators.required],
    marca: [''],
    descricao: [''],
    fotoUrl: [''],
    codigoBarras: [''],
    codigoInterno: [''],
    unidadeMedida: ['Unidade'],
    precoCusto: [0, [Validators.required, Validators.min(0)]],
    precoVenda: [0, [Validators.required, Validators.min(0.01)]],
    estoqueIdeal: [0, Validators.min(0)],
    estoqueMinimo: [5, Validators.min(0)],
    estoqueInicial: [0, Validators.min(0)],
    categoriaId: [0, Validators.min(1)],
    ativo: [true],
  });

  ngOnInit() {
    this.form.controls.fotoUrl.valueChanges.subscribe((v) => this.fotoAtual.set(v));
    this.api.categorias().subscribe((c) => this.categorias.set(c));
    this.carregar();
  }

  protected inv(campo: keyof typeof this.form.controls) {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  protected carregar() {
    this.api.produtos({ busca: this.busca(), categoriaId: this.categoriaFiltro(), incluirInativos: this.inativos() }).subscribe({
      next: (l) => this.lista.set(l), error: (e) => this.toast.erro(mensagemErro(e)),
    });
  }

  protected abrir(p: Produto | null) {
    this.editandoId.set(p?.id ?? null);
    this.form.reset({
      nome: p?.nome ?? '', marca: p?.marca ?? '', descricao: p?.descricao ?? '', fotoUrl: p?.fotoUrl ?? '',
      codigoBarras: p?.codigoBarras ?? '', codigoInterno: p?.codigoInterno ?? '', unidadeMedida: p?.unidadeMedida ?? 'Unidade',
      precoCusto: p?.precoCusto ?? 0, precoVenda: p?.precoVenda ?? 0, estoqueIdeal: p?.estoqueIdeal ?? 0,
      estoqueMinimo: p?.estoqueMinimo ?? 5, estoqueInicial: 0, categoriaId: p?.categoriaId ?? 0, ativo: p?.ativo ?? true,
    });
    // Estoquista pode cadastrar o preço de um produto novo, mas não alterar o de um produto existente.
    if (p && !this.admin) this.form.controls.precoVenda.disable(); else this.form.controls.precoVenda.enable();
    this.aberto.set(true);
  }

  protected escolherImagem(url: string) { if (url) this.form.controls.fotoUrl.setValue(url); }

  protected salvar() {
    this.form.markAllAsTouched();
    if (this.form.invalid) { this.toast.erro('Preencha os campos obrigatórios.'); return; }
    const v = this.form.getRawValue(); // getRawValue inclui o preço mesmo desabilitado
    const corpo = {
      ...v,
      marca: v.marca || null, descricao: v.descricao || null, fotoUrl: v.fotoUrl || null,
      codigoBarras: v.codigoBarras || null, codigoInterno: v.codigoInterno || null,
    };
    this.salvando.set(true);
    this.api.salvarProduto(this.editandoId(), corpo).subscribe({
      next: () => { this.salvando.set(false); this.aberto.set(false); this.toast.ok('Produto salvo.'); this.carregar(); },
      error: (e) => { this.salvando.set(false); this.toast.erro(mensagemErro(e)); },
    });
  }

  protected excluir(p: Produto) {
    if (!confirm(`Excluir "${p.nome}"? Ele sai da lista e do caixa, mas as vendas e movimentações antigas são mantidas.`)) return;
    this.api.excluirProduto(p.id).subscribe({
      next: () => { this.toast.ok('Produto excluído.'); this.carregar(); },
      error: (e) => this.toast.erro(mensagemErro(e)),
    });
  }

  protected inativar(p: Produto) {
    if (!confirm(`Inativar "${p.nome}"? O histórico é mantido, mas ele não poderá mais ser vendido.`)) return;
    this.api.salvarProduto(p.id, {
      nome: p.nome, marca: p.marca, descricao: p.descricao, fotoUrl: p.fotoUrl, codigoBarras: p.codigoBarras,
      codigoInterno: p.codigoInterno, unidadeMedida: p.unidadeMedida, precoCusto: p.precoCusto, precoVenda: p.precoVenda,
      estoqueIdeal: p.estoqueIdeal, estoqueMinimo: p.estoqueMinimo, categoriaId: p.categoriaId, ativo: false,
    }).subscribe({
      next: () => { this.toast.ok('Produto inativado.'); this.carregar(); },
      error: (e) => this.toast.erro(mensagemErro(e)),
    });
  }
}
