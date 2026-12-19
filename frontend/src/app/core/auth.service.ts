import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Perfil, Sessao } from './models';

const CHAVE = 'estoque.sessao';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly _sessao = signal<Sessao | null>(this.carregar());
  readonly sessao = this._sessao.asReadonly();
  readonly logado = computed(() => this._sessao() !== null);
  readonly perfil = computed<Perfil | null>(() => this._sessao()?.perfil ?? null);

  login(email: string, senha: string) {
    return this.http
      .post<Sessao>(`${environment.apiUrl}/auth/login`, { email, senha })
      .pipe(tap((s) => this.salvar(s)));
  }

  logout(redirecionar = true) {
    this._sessao.set(null);
    try { localStorage.removeItem(CHAVE); } catch { /* armazenamento indisponível */ }
    if (redirecionar) this.router.navigateByUrl('/login');
  }

  token(): string | null { return this._sessao()?.token ?? null; }
  temPerfil(...perfis: Perfil[]): boolean { const p = this.perfil(); return !!p && perfis.includes(p); }

  paginaInicial(): string {
    switch (this.perfil()) {
      case 'Administrador': return '/dashboard';
      case 'Estoquista': return '/alertas';
      case 'OperadorCaixa': return '/caixa';
      default: return '/login';
    }
  }

  private salvar(s: Sessao) {
    this._sessao.set(s);
    try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch { /* ignora */ }
  }

  private carregar(): Sessao | null {
    try {
      const bruto = localStorage.getItem(CHAVE);
      if (!bruto) return null;
      const s = JSON.parse(bruto) as Sessao;
      return new Date(s.expiraEm).getTime() > Date.now() ? s : null; // token expirado = sessão inválida
    } catch { return null; }
  }
}
