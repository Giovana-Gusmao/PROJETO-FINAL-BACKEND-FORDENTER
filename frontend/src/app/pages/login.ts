import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { mensagemErro } from '../core/erros';
import { BarraAcessibilidade } from '../shared/barra-acessibilidade';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, BarraAcessibilidade],
  styles: [`
    :host { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, .8fr); min-height: 100vh; position: relative; }
    .acess-canto { position: absolute; top: .9rem; right: .9rem; z-index: 5; }

    .hero { position: relative; overflow: hidden; color: #fff; padding: 3rem clamp(1.5rem, 5vw, 4.5rem); display: flex; flex-direction: column; justify-content: center; gap: 1.4rem;
      background:
        radial-gradient(55% 50% at 18% 8%, rgba(131, 48, 204, .6), transparent 62%),
        radial-gradient(45% 40% at 92% 88%, rgba(34, 196, 255, .32), transparent 62%),
        radial-gradient(38% 32% at 72% 28%, rgba(217, 79, 240, .28), transparent 62%),
        #060216; }
    .hero::before { content: ""; position: absolute; inset: 0; opacity: .5; pointer-events: none;
      background-image: linear-gradient(rgba(168, 86, 235, .16) 1px, transparent 1px), linear-gradient(90deg, rgba(168, 86, 235, .16) 1px, transparent 1px);
      background-size: 3.2rem 3.2rem; -webkit-mask-image: radial-gradient(70% 70% at 40% 40%, #000, transparent); mask-image: radial-gradient(70% 70% at 40% 40%, #000, transparent); }
    .hero > * { position: relative; }
    .logo-hero { width: min(25rem, 78%); height: auto; filter: drop-shadow(0 10px 40px rgba(131, 48, 204, .7)); animation: subir .7s ease-out both; }
    h1 { color: #fff; font-size: clamp(2rem, 1.2rem + 3vw, 3.6rem); line-height: 1.05; letter-spacing: -0.035em; margin: 0; animation: subir .7s .1s ease-out both; }
    h1::after { display: none; }
    .grad { background: linear-gradient(100deg, #a856eb, #ee5ae8 45%, #22c4ff); -webkit-background-clip: text; background-clip: text; color: transparent; }
    .lead { font-size: 1.1rem; color: #d7d0f3; max-width: 34rem; margin: 0; animation: subir .7s .2s ease-out both; }
    .chips { display: flex; flex-wrap: wrap; gap: .55rem; list-style: none; padding: 0; margin: 0; animation: subir .7s .3s ease-out both; }
    .chips li { border: 1px solid rgba(168, 86, 235, .55); background: rgba(131, 48, 204, .22); padding: .35rem .85rem; border-radius: 999px; font-size: .88rem; font-weight: 600; backdrop-filter: blur(4px); }
    .vitrine { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: .6rem; }
    .vitrine img { width: clamp(4.2rem, 8vw, 6.6rem); height: auto; filter: drop-shadow(0 14px 18px rgba(0, 0, 0, .55)); animation: flutuar 5s ease-in-out infinite; --r: 0deg; }
    .vitrine img:nth-child(2) { animation-delay: -1s; --r: -4deg; }
    .vitrine img:nth-child(3) { animation-delay: -2s; --r: 3deg; }
    .vitrine img:nth-child(4) { animation-delay: -3s; --r: -3deg; }
    .vitrine img:nth-child(5) { animation-delay: -4s; --r: 4deg; }
    @keyframes flutuar { 0%, 100% { transform: translateY(0) rotate(var(--r)); } 50% { transform: translateY(-.8rem) rotate(var(--r)); } }
    @keyframes subir { from { opacity: 0; transform: translateY(1rem); } to { opacity: 1; transform: none; } }

    .painel { display: grid; place-content: center; padding: 3.5rem 1.5rem 2rem; }
    form { width: min(24rem, 100%); display: grid; gap: 1rem; background: var(--superficie); border: 1px solid var(--linha); border-radius: 20px; padding: 2rem; box-shadow: var(--sombra); position: relative; overflow: hidden; }
    form::before { content: ""; position: absolute; inset: 0 0 auto 0; height: .35rem; background: var(--grad-frio); }
    .selo-marca { width: 3.4rem; height: 3.4rem; border-radius: 14px; background: var(--marinho); display: grid; place-items: center; box-shadow: 0 8px 24px -8px rgba(131, 48, 204, .8); }
    .selo-marca img { width: 78%; height: 78%; object-fit: contain; }
    form h2 { margin: 0; font-size: 1.5rem; }
    form p { margin: -.5rem 0 0; color: var(--ink-soft); }
    .erro-login { background: var(--crit-bg); color: var(--crit-tx); padding: .6rem .8rem; border-radius: 10px; font-weight: 600; }
    .dica { font-size: .82rem; color: var(--ink-soft); text-align: center; margin: 0; }

    @media (max-width: 900px) {
      :host { grid-template-columns: 1fr; }
      .hero { padding: 4.5rem 1.4rem 2rem; }
      .logo-hero { width: min(17rem, 70%); }
      .painel { padding: 1.5rem 1rem 2.5rem; }
    }
  `],
  template: `
    <div class="acess-canto"><app-barra-acessibilidade /></div>

    <section class="hero" aria-labelledby="titulo-hero">
      <img class="logo-hero" src="img/logo-escura.webp" alt="Gusmão Estoque">
      <h1 id="titulo-hero">Estoque sob controle.<br><span class="grad">Vendas em dia.</span></h1>
      <p class="lead">Cada venda no caixa baixa o estoque sozinha, e o sistema avisa antes de o produto acabar.</p>
      <ul class="chips">
        <li>Baixa automática no caixa</li>
        <li>Alertas de reposição</li>
        <li>Painel financeiro</li>
        <li>Modo escuro, voz e letra maior</li>
      </ul>
      <div class="vitrine" aria-hidden="true">
        <img src="img/produtos/sal.webp" alt="">
        <img src="img/produtos/feijao.webp" alt="">
        <img src="img/produtos/oleo-soja.webp" alt="">
        <img src="img/produtos/refrigerante.webp" alt="">
        <img src="img/produtos/acucar.webp" alt="">
      </div>
    </section>

    <section class="painel">
      <form [formGroup]="form" (ngSubmit)="entrar()">
        <div class="selo-marca"><img src="img/marca.webp" alt=""></div>
        <h2>Entrar no sistema</h2>
        <p>Use o e-mail e a senha que o administrador criou para você.</p>
        <label>E-mail
          <input type="email" formControlName="email" autocomplete="username" [class.invalido]="mostrarErro('email')">
          @if (mostrarErro('email')) { <span class="erro-campo">Informe um e-mail válido.</span> }
        </label>
        <label>Senha
          <input type="password" formControlName="senha" autocomplete="current-password" [class.invalido]="mostrarErro('senha')">
          @if (mostrarErro('senha')) { <span class="erro-campo">Informe a senha.</span> }
        </label>
        @if (erro()) { <div class="erro-login" role="alert">{{ erro() }}</div> }
        <button type="submit" [disabled]="carregando()">{{ carregando() ? 'Entrando...' : 'Entrar' }}</button>
        <p class="dica">Dica: use a barra no canto da tela para trocar o tema, aumentar a letra ou ouvir a página.</p>
      </form>
    </section>
  `,
})
export class LoginPage {
  private fb = inject(FormBuilder).nonNullable;
  private auth = inject(AuthService);
  private router = inject(Router);

  protected carregando = signal(false);
  protected erro = signal('');
  protected form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  });

  constructor() {
    if (this.auth.logado()) this.router.navigateByUrl(this.auth.paginaInicial());
  }

  protected mostrarErro(campo: 'email' | 'senha') {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  protected entrar() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.carregando.set(true);
    this.erro.set('');
    const { email, senha } = this.form.getRawValue();
    this.auth.login(email, senha).subscribe({
      next: () => this.router.navigateByUrl(this.auth.paginaInicial()),
      error: (e) => { this.erro.set(mensagemErro(e)); this.carregando.set(false); },
    });
  }
}
