import { HttpErrorResponse } from '@angular/common/http';

/** Extrai uma mensagem amigável de qualquer erro vindo da API. */
export function mensagemErro(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'Não foi possível conectar à API. Verifique se ela está no ar.';
    if (e.status === 403) return e.error?.mensagem ?? 'Você não tem permissão para esta ação.';
    const corpo = e.error;
    if (corpo?.mensagem) return corpo.mensagem;
    if (corpo?.errors) return (Object.values(corpo.errors) as string[][]).flat().join(' ');
    if (corpo?.title) return corpo.title;
  }
  return 'Ocorreu um erro inesperado.';
}
