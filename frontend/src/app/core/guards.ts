import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Perfil } from './models';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.logado() ? true : inject(Router).createUrlTree(['/login']);
};

/** Libera a rota só para os perfis listados em route.data['perfis']. */
export const perfilGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const permitidos = (route.data['perfis'] ?? []) as Perfil[];
  if (auth.temPerfil(...permitidos)) return true;
  const inicio = auth.paginaInicial();
  // Perfil sem nenhuma tela liberada (ex.: Estoquista): encerra a sessão em vez de ficar redirecionando para sempre.
  if (inicio === '/login' || state.url.startsWith(inicio)) { auth.logout(false); return router.parseUrl('/login'); }
  return router.parseUrl(inicio);
};
