export type Perfil = 'Administrador' | 'Estoquista' | 'OperadorCaixa';
export type Unidade = 'Unidade' | 'Quilo';
export type TipoMov = 'Entrada' | 'Saida' | 'EstornoEntrada' | 'EstornoSaida';
export interface Pagamento { transacaoId: number; metodo: string; status: 'Pendente' | 'Aprovado' | 'Recusado'; mensagem: string | null; codigoPixCopiaECola: string | null; valor: number; venda: Venda | null; }
export type FormaPagamento = 'Dinheiro' | 'Cartao' | 'Pix';

export interface Sessao { token: string; expiraEm: string; id: number; nome: string; email: string; perfil: Perfil; }
export interface Usuario { id: number; nome: string; email: string; perfil: Perfil; ativo: boolean; }
export interface Categoria { id: number; nome: string; ativo: boolean; }
export interface Fornecedor { id: number; razaoSocial: string; cnpj: string; nome: string; email: string; telefone: string; endereco: string; ativo: boolean; }

export interface Produto {
  id: number; nome: string; marca: string | null; descricao: string | null; fotoUrl: string | null;
  codigoBarras: string | null; codigoInterno: string; unidadeMedida: Unidade; precoCusto: number; precoVenda: number;
  estoqueAtual: number; estoqueIdeal: number; estoqueMinimo: number; pontoReposicao: number;
  categoriaId: number; categoriaNome: string; ativo: boolean; situacaoEstoque: 'Normal' | 'Reposicao' | 'Critico';
}

export interface Movimentacao {
  id: number; produtoId: number; produtoNome: string; usuarioNome: string; tipo: TipoMov; quantidade: number;
  valorUnitario: number; notaFiscal: string | null; fornecedorNome: string | null; vendaId: number | null;
  movimentacaoOrigemId: number | null; dataHora: string; jaEstornada: boolean;
}

export interface ItemVenda { produtoId: number; produtoNome: string; unidadeMedida: Unidade; quantidade: number; precoUnitario: number; subtotal: number; }
export interface Venda {
  id: number; dataHora: string; operador: string; valorTotal: number; formaPagamento: FormaPagamento;
  valorRecebido: number; troco: number; cpfCliente: string | null; status: 'Finalizada' | 'Cancelada'; itens: ItemVenda[];
}

export interface Alerta {
  id: number; produtoId: number; produtoNome: string; tipo: 'Reposicao' | 'Critico'; estoqueNoMomento: number;
  estoqueAtual: number; estoqueIdeal: number; sugestaoCompra: number; dataCriacao: string;
  status: 'Aberto' | 'Resolvido'; dataResolucao: string | null;
}

export interface RankingItem { produtoId: number; nome: string; quantidade: number; fotoUrl: string | null; unidade: Unidade; }
export interface Dashboard {
  vendasHoje: number; unidadesVendidasHoje: number; faturamentoHoje: number; lucroHoje: number; despesasHoje: number; alertasAbertos: number;
  valorEmEstoque: number; maisVendidos: RankingItem[]; menosVendidos: RankingItem[]; vendidosHoje: RankingItem[];
}
export interface RelatorioVendas { de: string; ate: string; quantidadeVendas: number; faturamento: number; lucro: number; vendas: Venda[]; }
export interface RelatorioLucro { de: string; ate: string; faturamento: number; custoDosProdutosVendidos: number; lucroBruto: number; despesasComCompras: number; }

export interface AnaliseIa { texto: string; modelo: string; geradoEm: string; produtosAnalisados: number; }
