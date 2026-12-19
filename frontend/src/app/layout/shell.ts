import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AcessibilidadeService } from '../core/acessibilidade.service';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Perfil } from '../core/models';
import { ToastService } from '../core/toast.service';
import { BarraAcessibilidade } from '../shared/barra-acessibilidade';

interface ItemMenu { rota: string; rotulo: string; perfis: Perfil[]; icone: string; }

const ITENS: ItemMenu[] = [
  { rota: '/dashboard', rotulo: 'Painel', perfis: ['Administrador'], icone: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z' },
  { rota: '/caixa', rotulo: 'Caixa', perfis: ['OperadorCaixa'], icone: 'M6 6h15l-1.5 9h-12zM6 6 5 3H2M9 20h.01M18 20h.01' },
  { rota: '/vendas', rotulo: 'Vendas', perfis: ['Administrador', 'OperadorCaixa'], icone: 'M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6' },
  { rota: '/produtos', rotulo: 'Produtos', perfis: ['Administrador', 'Estoquista'], icone: 'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8' },
  { rota: '/entradas', rotulo: 'Entrada de mercadoria', perfis: ['Administrador', 'Estoquista'], icone: 'M12 3v12M7 10l5 5 5-5M4 21h16' },
  { rota: '/alertas', rotulo: 'Alertas de estoque', perfis: ['Administrador', 'Estoquista'], icone: 'M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 21a2 2 0 0 0 4 0' },
  { rota: '/movimentacoes', rotulo: 'Movimentações', perfis: ['Administrador', 'Estoquista'], icone: 'M7 7h13M16 3l4 4-4 4M17 17H4M8 13l-4 4 4 4' },
  { rota: '/categorias', rotulo: 'Categorias', perfis: ['Administrador', 'Estoquista'], icone: 'M20 12l-8 8-9-9V3h8zM7.5 7.5h.01' },
  { rota: '/fornecedores', rotulo: 'Fornecedores', perfis: ['Administrador', 'Estoquista'], icone: 'M1 6h13v10H1zM14 9h4l3 3v4h-7zM5 19h.01M17 19h.01' },
  { rota: '/relatorios', rotulo: 'Relatórios', perfis: ['Administrador'], icone: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { rota: '/usuarios', rotulo: 'Usuários', perfis: ['Administrador'], icone: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8' },
];

const ROTULO_PERFIL: Record<Perfil, string> = {
  Administrador: 'Administrador', Estoquista: 'Estoquista', OperadorCaixa: 'Operador de caixa',
};

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, BarraAcessibilidade],
  styles: [`
    :host { display: block; --larg-menu: 16.5rem; }
    .pular { position: absolute; left: -999px; top: .5rem; z-index: 200; background: var(--superficie); color: var(--ink); padding: .6rem 1rem; border-radius: 8px; font-weight: 700; }
    .pular:focus { left: .5rem; }
    .app { display: grid; grid-template-columns: var(--larg-menu) 1fr; min-height: 100vh; }

    .menu { background: linear-gradient(185deg, #0e0830 0%, #060216 60%); color: #fff; padding: 1.1rem .8rem; display: flex; flex-direction: column; gap: .2rem;
      position: sticky; top: 0; height: 100vh; overflow-y: auto; border-right: 1px solid #2b2257; z-index: 40; }
    .marca { display: block; padding: .2rem .4rem 1rem; }
    .marca img { width: 100%; max-width: 11.5rem; height: auto; display: block; margin: 0 auto; filter: drop-shadow(0 4px 18px rgba(131, 48, 204, .55)); }
    a.item { color: #d7d0f3; text-decoration: none; padding: .62rem .8rem; border-radius: 10px; display: flex; gap: .7rem; align-items: center; font-weight: 600; border-left: 3px solid transparent; }
    a.item svg { width: 1.25rem; height: 1.25rem; flex: none; }
    a.item:hover { background: rgba(255, 255, 255, .07); color: #fff; }
    a.item.ativo { background: linear-gradient(90deg, rgba(131, 48, 204, .55), rgba(131, 48, 204, .12)); color: #fff; border-left-color: var(--ciano); }
    .texto-item { flex: 1; }
    .sino { background: #e0263b; color: #fff; border-radius: 999px; font-size: .75rem; padding: 0 .5rem; font-weight: 800; min-width: 1.4rem; text-align: center; }
    .rodape { margin-top: auto; padding-top: 1rem; border-top: 1px solid #2b2257; font-size: .88rem; }
    .rodape strong { display: block; }
    .rodape span { color: #b0aad4; }
    .rodape button { margin-top: .7rem; width: 100%; background: transparent; border: 1px solid #5b4a9c; color: #fff; box-shadow: none; }
    .rodape button:hover { background: rgba(255, 255, 255, .08); }

    .coluna { min-width: 0; display: flex; flex-direction: column; position: relative; }
    .topo { position: sticky; top: 0; z-index: 30; display: flex; align-items: center; gap: .75rem; justify-content: flex-end; padding: .6rem 1.25rem;
      background: color-mix(in srgb, var(--fundo) 80%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--linha); }
    .topo .titulo-mobile { display: none; align-items: center; gap: .5rem; font-weight: 800; margin-right: auto; }
    .topo .titulo-mobile img { width: 2.2rem; height: 2.2rem; object-fit: contain; background: var(--marinho); border-radius: 10px; padding: .2rem; }
    .hamburguer { display: none; background: var(--superficie); color: var(--ink); border: 1px solid var(--linha-forte); box-shadow: none; padding: 0; width: 2.7rem; }
    .hamburguer svg { width: 1.4rem; height: 1.4rem; }
    main { position: relative; z-index: 1; flex: 1; outline: none; }
    .fundo-menu { display: none; }

    /* marca d'água: logo grande e bem clara atrás de todas as telas */
    .marca-dagua { position: fixed; top: 0; right: 0; bottom: 0; left: var(--larg-menu); display: grid; place-items: center; pointer-events: none; z-index: 0; }
    .marca-dagua img { width: min(58vmin, 40rem); height: auto; opacity: .09; }

    @media (max-width: 960px) {
      :host { --larg-menu: 0px; }
      .app { grid-template-columns: 1fr; }
      .menu { position: fixed; inset: 0 auto 0 0; width: min(18rem, 86vw); transform: translateX(-102%); transition: transform .25s; box-shadow: 10px 0 40px rgba(0, 0, 0, .5); }
      .menu.aberto { transform: none; }
      .fundo-menu { display: block; position: fixed; inset: 0; background: rgba(4, 1, 16, .6); z-index: 35; }
      .hamburguer, .topo .titulo-mobile { display: inline-flex; }
      .topo { padding: .5rem .75rem; justify-content: space-between; }
    }
  `],
  template: `
    <a class="pular" href="#conteudo" (click)="irParaConteudo($event)">Pular para o conteúdo</a>
    <div class="app">
      <nav class="menu" [class.aberto]="menuAberto()" aria-label="Menu principal">
        <a class="marca" routerLink="/" aria-label="Gusmão Estoque - início"><img src="img/logo-escura.webp" alt="Gusmão Estoque"></a>
        @for (i of menu(); track i.rota) {
          <a class="item" [routerLink]="i.rota" routerLinkActive="ativo" (click)="menuAberto.set(false)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="i.icone" /></svg>
            <span class="texto-item">{{ i.rotulo }}</span>
            @if (i.rota === '/alertas' && alertas() > 0) { <span class="sino" title="Alertas abertos">{{ alertas() }}</span> }
          </a>
        }
        <div class="rodape">
          <strong>{{ auth.sessao()?.nome }}</strong>
          <span>{{ rotuloPerfil() }}</span>
          <button type="button" (click)="auth.logout()">Sair</button>
        </div>
      </nav>
      @if (menuAberto()) { <div class="fundo-menu" (click)="menuAberto.set(false)"></div> }

      <div class="coluna">
        <header class="topo sem-impressao">
          <button type="button" class="hamburguer" (click)="menuAberto.set(!menuAberto())" [attr.aria-expanded]="menuAberto()" aria-label="Abrir ou fechar o menu">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <span class="titulo-mobile"><img src="img/marca.webp" alt="">Gusmão Estoque</span>
          <app-barra-acessibilidade />
        </header>
        <main id="conteudo" tabindex="-1"><router-outlet /></main>
      </div>
    </div>
    <div class="marca-dagua" aria-hidden="true">
      <img class="claro" src="img/logo-clara.webp" alt="">
      <img class="escuro" src="img/logo-escura.webp" alt="">
    </div>
  `,
})
export class Shell implements OnInit {
  protected auth = inject(AuthService);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private acess = inject(AcessibilidadeService);
  private destroyRef = inject(DestroyRef);

  protected alertas = signal(0);
  protected menuAberto = signal(false);
  protected menu = computed(() => ITENS.filter((i) => this.auth.temPerfil(...i.perfis)));
  protected rotuloPerfil = computed(() => { const p = this.auth.perfil(); return p ? ROTULO_PERFIL[p] : ''; });

  ngOnInit() {
    // Administrador e Estoquista recebem os alertas: consultamos a API a cada 20 segundos.
    if (this.auth.temPerfil('Administrador', 'Estoquista')) {
      this.atualizar(false);
      const timer = setInterval(() => this.atualizar(true), 20000);
      this.destroyRef.onDestroy(() => clearInterval(timer));
    }
  }

  protected irParaConteudo(e: Event) {
    e.preventDefault();
    document.getElementById('conteudo')?.focus();
  }

  private atualizar(avisar: boolean) {
    this.api.quantidadeAlertas().subscribe({
      next: (r) => {
        if (avisar && r.quantidade > this.alertas()) {
          this.toast.alerta('Novo alerta de estoque! Veja em "Alertas de estoque".');
          this.acess.anunciar('Atenção! Novo alerta de estoque.');
        }
        this.alertas.set(r.quantidade);
      },
      error: () => { /* falha momentânea de rede: tenta de novo no próximo ciclo */ },
    });
  }
}
