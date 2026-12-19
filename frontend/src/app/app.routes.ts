import { Routes } from '@angular/router';
import { authGuard, perfilGuard } from './core/guards';

const ADMIN = ['Administrador'];
const ADMIN_ESTOQ = ['Administrador', 'Estoquista'];
const CAIXA = ['OperadorCaixa'];
const ADMIN_CAIXA = ['Administrador', 'OperadorCaixa'];

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login').then((m) => m.LoginPage) },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      { path: 'dashboard', canActivate: [perfilGuard], data: { perfis: ADMIN }, loadComponent: () => import('./pages/dashboard').then((m) => m.DashboardPage) },
      { path: 'caixa', canActivate: [perfilGuard], data: { perfis: CAIXA }, loadComponent: () => import('./pages/caixa').then((m) => m.CaixaPage) },
      { path: 'vendas', canActivate: [perfilGuard], data: { perfis: ADMIN_CAIXA }, loadComponent: () => import('./pages/vendas').then((m) => m.VendasPage) },
      { path: 'produtos', canActivate: [perfilGuard], data: { perfis: ADMIN_ESTOQ }, loadComponent: () => import('./pages/produtos').then((m) => m.ProdutosPage) },
      { path: 'categorias', canActivate: [perfilGuard], data: { perfis: ADMIN_ESTOQ }, loadComponent: () => import('./pages/categorias').then((m) => m.CategoriasPage) },
      { path: 'fornecedores', canActivate: [perfilGuard], data: { perfis: ADMIN_ESTOQ }, loadComponent: () => import('./pages/fornecedores').then((m) => m.FornecedoresPage) },
      { path: 'entradas', canActivate: [perfilGuard], data: { perfis: ADMIN_ESTOQ }, loadComponent: () => import('./pages/entradas').then((m) => m.EntradasPage) },
      { path: 'movimentacoes', canActivate: [perfilGuard], data: { perfis: ADMIN_ESTOQ }, loadComponent: () => import('./pages/movimentacoes').then((m) => m.MovimentacoesPage) },
      { path: 'alertas', canActivate: [perfilGuard], data: { perfis: ADMIN_ESTOQ }, loadComponent: () => import('./pages/alertas').then((m) => m.AlertasPage) },
      { path: 'relatorios', canActivate: [perfilGuard], data: { perfis: ADMIN }, loadComponent: () => import('./pages/relatorios').then((m) => m.RelatoriosPage) },
      { path: 'usuarios', canActivate: [perfilGuard], data: { perfis: ADMIN }, loadComponent: () => import('./pages/usuarios').then((m) => m.UsuariosPage) },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: '' },
];
