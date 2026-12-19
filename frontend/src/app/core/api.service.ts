import type { Pagamento } from './models';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import {
  AnaliseIa, Alerta, Categoria, Dashboard, Fornecedor, FormaPagamento, Movimentacao, Perfil, Produto,
  RelatorioLucro, RelatorioVendas, TipoMov, Usuario, Venda,
} from './models';

function params(obj: Record<string, string | number | boolean | null | undefined>): HttpParams {
  let p = new HttpParams();
  for (const [k, v] of Object.entries(obj)) if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
  return p;
}

/** Todas as chamadas à API ficam centralizadas aqui. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private url = environment.apiUrl;

  // Usuários
  usuarios() { return this.http.get<Usuario[]>(`${this.url}/usuarios`); }
  criarUsuario(u: { nome: string; email: string; senha: string; perfil: Perfil }) { return this.http.post<Usuario>(`${this.url}/usuarios`, u); }
  atualizarUsuario(id: number, u: { nome: string; email: string; perfil: Perfil; ativo: boolean; novaSenha?: string | null }) { return this.http.put<Usuario>(`${this.url}/usuarios/${id}`, u); }

  // Categorias
  categorias(incluirInativas = false) { return this.http.get<Categoria[]>(`${this.url}/categorias`, { params: params({ incluirInativas }) }); }
  salvarCategoria(c: { id?: number; nome: string; ativo: boolean }) {
    return c.id ? this.http.put<Categoria>(`${this.url}/categorias/${c.id}`, c) : this.http.post<Categoria>(`${this.url}/categorias`, c);
  }

  // Fornecedores
  fornecedores(incluirInativos = false) { return this.http.get<Fornecedor[]>(`${this.url}/fornecedores`, { params: params({ incluirInativos }) }); }
  salvarFornecedor(f: Partial<Fornecedor>) {
    return f.id ? this.http.put<Fornecedor>(`${this.url}/fornecedores/${f.id}`, f) : this.http.post<Fornecedor>(`${this.url}/fornecedores`, f);
  }

  // Produtos
  produtos(filtro: { busca?: string; categoriaId?: number | null; incluirInativos?: boolean } = {}) { return this.http.get<Produto[]>(`${this.url}/produtos`, { params: params(filtro) }); }
  excluirProduto(id: number) { return this.http.delete<void>(`${this.url}/produtos/${id}`); }
  produtoPorCodigo(codigo: string) { return this.http.get<Produto>(`${this.url}/produtos/codigo/${encodeURIComponent(codigo)}`); }
  salvarProduto(id: number | null, p: unknown) { return id ? this.http.put<Produto>(`${this.url}/produtos/${id}`, p) : this.http.post<Produto>(`${this.url}/produtos`, p); }

  // Movimentações
  movimentacoes(f: { de?: string; ate?: string; tipo?: TipoMov | ''; limite?: number } = {}) { return this.http.get<Movimentacao[]>(`${this.url}/movimentacoes`, { params: params(f) }); }
  registrarEntrada(e: { produtoId: number; fornecedorId: number; quantidade: number; valorUnitario: number; notaFiscal: string }) { return this.http.post(`${this.url}/movimentacoes/entrada`, e); }
  estornar(id: number) { return this.http.post(`${this.url}/movimentacoes/${id}/estorno`, {}); }

  // Vendas
  pagarCartao(b: unknown) { return this.http.post<Pagamento>(`${this.url}/pagamentos/cartao`, b); }
  gerarPix(venda: unknown) { return this.http.post<Pagamento>(`${this.url}/pagamentos/pix`, { venda }); }
  confirmarPix(id: number) { return this.http.post<Pagamento>(`${this.url}/pagamentos/pix/confirmar/${id}`, {}); }
  finalizarVenda(v: { itens: { produtoId: number; quantidade: number }[]; formaPagamento: FormaPagamento; valorRecebido: number; cpfCliente: string | null }) { return this.http.post<Venda>(`${this.url}/vendas`, v); }
  vendas(f: { de?: string; ate?: string } = {}) { return this.http.get<Venda[]>(`${this.url}/vendas`, { params: params(f) }); }
  cancelarVenda(id: number) { return this.http.post<Venda>(`${this.url}/vendas/${id}/cancelamento`, {}); }

  // Alertas
  alertas(status?: string) { return this.http.get<Alerta[]>(`${this.url}/alertas`, { params: params({ status }) }); }
  quantidadeAlertas() { return this.http.get<{ quantidade: number }>(`${this.url}/alertas/abertos/quantidade`); }

  // Inteligência artificial (Google Gemini): análise de reposição
  analiseIa() { return this.http.post<AnaliseIa>(`${this.url}/ia/analise-estoque`, {}); }

  // Relatórios
  dashboard() { return this.http.get<Dashboard>(`${this.url}/relatorios/dashboard`); }
  relatorioVendas(de: string, ate: string) { return this.http.get<RelatorioVendas>(`${this.url}/relatorios/vendas`, { params: params({ de, ate }) }); }
  relatorioLucro(de: string, ate: string) { return this.http.get<RelatorioLucro>(`${this.url}/relatorios/lucro`, { params: params({ de, ate }) }); }
}
