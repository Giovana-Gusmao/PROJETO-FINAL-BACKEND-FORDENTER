namespace EstoqueApi.Models;

public class Usuario
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public string Email { get; set; } = "";
    public string SenhaHash { get; set; } = "";
    public Perfil Perfil { get; set; }
    public bool Ativo { get; set; } = true;
}

public class Categoria
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public bool Ativo { get; set; } = true;
}

public class Fornecedor
{
    public int Id { get; set; }
    public string RazaoSocial { get; set; } = "";
    public string Cnpj { get; set; } = "";
    public string Nome { get; set; } = "";
    public string Email { get; set; } = "";
    public string Telefone { get; set; } = "";
    public string Endereco { get; set; } = "";
    public bool Ativo { get; set; } = true;
}

public class Produto
{
    /// <summary>RN11: o alerta de reposição dispara quando o estoque chega a 50% do estoque ideal.</summary>
    public const decimal PercentualReposicao = 0.5m;

    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public string? Marca { get; set; }
    public string? Descricao { get; set; }
    public string? FotoUrl { get; set; }
    public string? CodigoBarras { get; set; }
    public string CodigoInterno { get; set; } = "";
    public UnidadeMedida UnidadeMedida { get; set; }
    public decimal PrecoCusto { get; set; }
    public decimal PrecoVenda { get; set; }

    // O saldo só muda pelos métodos Aumentar/Diminuir (encapsulamento das regras RN01 e RN02).
    public decimal EstoqueAtual { get; private set; }

    public decimal EstoqueIdeal { get; set; }
    public decimal EstoqueMinimo { get; set; } = 5;
    public int CategoriaId { get; set; }
    public Categoria? Categoria { get; set; }
    public bool Ativo { get; set; } = true;

    /// <summary>Token de concorrência: impede que duas vendas simultâneas gravem um saldo errado.</summary>
    public Guid Versao { get; set; } = Guid.NewGuid();

    public decimal PontoReposicao => EstoqueIdeal * PercentualReposicao;

    public string SituacaoEstoque =>
        EstoqueAtual <= EstoqueMinimo ? "Critico" :
        (EstoqueIdeal > 0 && EstoqueAtual <= PontoReposicao) ? "Reposicao" : "Normal";

    public void Aumentar(decimal quantidade)
    {
        if (quantidade <= 0) throw new RegraNegocioException("A quantidade deve ser maior que zero.");
        EstoqueAtual += quantidade;
        Versao = Guid.NewGuid();
    }

    public void Diminuir(decimal quantidade)
    {
        if (quantidade <= 0) throw new RegraNegocioException("A quantidade deve ser maior que zero.");
        if (quantidade > EstoqueAtual)
            throw new RegraNegocioException(
                $"Estoque insuficiente para '{Nome}': disponível {EstoqueAtual:0.###}, solicitado {quantidade:0.###}.");
        EstoqueAtual -= quantidade;
        Versao = Guid.NewGuid();
    }
}

public class Movimentacao
{
    public int Id { get; set; }
    public int ProdutoId { get; set; }
    public Produto? Produto { get; set; }
    public int UsuarioId { get; set; }
    public Usuario? Usuario { get; set; }
    public TipoMovimentacao Tipo { get; set; }
    public decimal Quantidade { get; set; }
    public decimal ValorUnitario { get; set; }
    public string? NotaFiscal { get; set; }
    public int? FornecedorId { get; set; }
    public Fornecedor? Fornecedor { get; set; }
    public int? VendaId { get; set; }
    public Venda? Venda { get; set; }
    public int? MovimentacaoOrigemId { get; set; }
    public DateTime DataHora { get; set; } = DateTime.UtcNow;
}

public class Venda
{
    public int Id { get; set; }
    public int UsuarioId { get; set; }
    public Usuario? Usuario { get; set; }
    public DateTime DataHora { get; set; } = DateTime.UtcNow;
    public decimal ValorTotal { get; set; }
    public FormaPagamento FormaPagamento { get; set; }
    public decimal ValorRecebido { get; set; }
    public decimal Troco { get; set; }
    public string? CpfCliente { get; set; }
    public StatusVenda Status { get; set; } = StatusVenda.Finalizada;
    public DateTime? CanceladaEm { get; set; }
    public int? CanceladaPorId { get; set; }
    public List<ItemVenda> Itens { get; set; } = new();
}

public class ItemVenda
{
    public int Id { get; set; }
    public int VendaId { get; set; }
    public Venda? Venda { get; set; }
    public int ProdutoId { get; set; }
    public Produto? Produto { get; set; }
    public decimal Quantidade { get; set; }
    /// <summary>RN08: preço e custo ficam gravados no item, pois o produto pode mudar de preço depois.</summary>
    public decimal PrecoUnitario { get; set; }
    public decimal CustoUnitario { get; set; }
}

public class Alerta
{
    public int Id { get; set; }
    public int ProdutoId { get; set; }
    public Produto? Produto { get; set; }
    public TipoAlerta Tipo { get; set; }
    public decimal EstoqueNoMomento { get; set; }
    public DateTime DataCriacao { get; set; } = DateTime.UtcNow;
    public StatusAlerta Status { get; set; } = StatusAlerta.Aberto;
    public DateTime? DataResolucao { get; set; }
}
