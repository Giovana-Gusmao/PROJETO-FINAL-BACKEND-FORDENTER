using EstoqueApi.Models;

namespace EstoqueApi.Dtos;

public record LoginResponse(string Token, DateTime ExpiraEm, int Id, string Nome, string Email, Perfil Perfil);
public record UsuarioResponse(int Id, string Nome, string Email, Perfil Perfil, bool Ativo);
public record CategoriaResponse(int Id, string Nome, bool Ativo);
public record FornecedorResponse(int Id, string RazaoSocial, string Cnpj, string Nome, string Email, string Telefone, string Endereco, bool Ativo);

public record ProdutoResponse(
    int Id, string Nome, string? Marca, string? Descricao, string? FotoUrl, string? CodigoBarras, string CodigoInterno,
    UnidadeMedida UnidadeMedida, decimal PrecoCusto, decimal PrecoVenda, decimal EstoqueAtual, decimal EstoqueIdeal,
    decimal EstoqueMinimo, decimal PontoReposicao, int CategoriaId, string CategoriaNome, bool Ativo, string SituacaoEstoque);

public record MovimentacaoResponse(
    int Id, int ProdutoId, string ProdutoNome, string UsuarioNome, TipoMovimentacao Tipo, decimal Quantidade,
    decimal ValorUnitario, string? NotaFiscal, string? FornecedorNome, int? VendaId, int? MovimentacaoOrigemId,
    DateTime DataHora, bool JaEstornada);

public record ItemVendaResponse(int ProdutoId, string ProdutoNome, UnidadeMedida UnidadeMedida, decimal Quantidade, decimal PrecoUnitario, decimal Subtotal);

public record VendaResponse(
    int Id, DateTime DataHora, string Operador, decimal ValorTotal, FormaPagamento FormaPagamento, decimal ValorRecebido,
    decimal Troco, string? CpfCliente, StatusVenda Status, List<ItemVendaResponse> Itens);

public record AlertaResponse(
    int Id, int ProdutoId, string ProdutoNome, TipoAlerta Tipo, decimal EstoqueNoMomento, decimal EstoqueAtual,
    decimal EstoqueIdeal, decimal SugestaoCompra, DateTime DataCriacao, StatusAlerta Status, DateTime? DataResolucao);

public record RankingItem(int ProdutoId, string Nome, decimal Quantidade, string? FotoUrl, UnidadeMedida Unidade);

public record DashboardResponse(
    int VendasHoje, decimal UnidadesVendidasHoje, decimal FaturamentoHoje, decimal LucroHoje, decimal DespesasHoje, int AlertasAbertos,
    decimal ValorEmEstoque, List<RankingItem> MaisVendidos, List<RankingItem> MenosVendidos, List<RankingItem> VendidosHoje);

public record AnaliseIaResponse(string Texto, string Modelo, DateTime GeradoEm, int ProdutosAnalisados);

public record RelatorioVendasResponse(DateOnly De, DateOnly Ate, int QuantidadeVendas, decimal Faturamento, decimal Lucro, List<VendaResponse> Vendas);

public record RelatorioLucroResponse(DateOnly De, DateOnly Ate, decimal Faturamento, decimal CustoDosProdutosVendidos, decimal LucroBruto, decimal DespesasComCompras);
