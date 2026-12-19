using EstoqueApi.Models;

namespace EstoqueApi.Dtos;

public static class Mapeamentos
{
    public static UsuarioResponse ToResponse(this Usuario u) => new(u.Id, u.Nome, u.Email, u.Perfil, u.Ativo);
    public static CategoriaResponse ToResponse(this Categoria c) => new(c.Id, c.Nome, c.Ativo);

    public static FornecedorResponse ToResponse(this Fornecedor f) =>
        new(f.Id, f.RazaoSocial, f.Cnpj, f.Nome, f.Email, f.Telefone, f.Endereco, f.Ativo);

    public static ProdutoResponse ToResponse(this Produto p) =>
        new(p.Id, p.Nome, p.Marca, p.Descricao, p.FotoUrl, p.CodigoBarras, p.CodigoInterno, p.UnidadeMedida,
            p.PrecoCusto, p.PrecoVenda, p.EstoqueAtual, p.EstoqueIdeal, p.EstoqueMinimo, p.PontoReposicao,
            p.CategoriaId, p.Categoria?.Nome ?? "", p.Ativo, p.SituacaoEstoque);

    public static VendaResponse ToResponse(this Venda v) =>
        new(v.Id, v.DataHora, v.Usuario?.Nome ?? "", v.ValorTotal, v.FormaPagamento, v.ValorRecebido, v.Troco,
            v.CpfCliente, v.Status,
            v.Itens.Select(i => new ItemVendaResponse(
                i.ProdutoId, i.Produto?.Nome ?? "", i.Produto?.UnidadeMedida ?? UnidadeMedida.Unidade,
                i.Quantidade, i.PrecoUnitario, Math.Round(i.Quantidade * i.PrecoUnitario, 2))).ToList());
}
