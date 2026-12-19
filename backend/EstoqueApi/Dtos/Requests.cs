using System.ComponentModel.DataAnnotations;
using EstoqueApi.Models;

namespace EstoqueApi.Dtos;

public class LoginRequest
{
    [Required, EmailAddress] public string Email { get; set; } = "";
    [Required] public string Senha { get; set; } = "";
}

public class UsuarioRequest
{
    [Required, StringLength(120)] public string Nome { get; set; } = "";
    [Required, EmailAddress, StringLength(150)] public string Email { get; set; } = "";
    [Required, MinLength(6)] public string Senha { get; set; } = "";
    public Perfil Perfil { get; set; }
}

public class UsuarioUpdateRequest
{
    [Required, StringLength(120)] public string Nome { get; set; } = "";
    [Required, EmailAddress, StringLength(150)] public string Email { get; set; } = "";
    public Perfil Perfil { get; set; }
    public bool Ativo { get; set; } = true;
    /// <summary>Opcional: só preencha para trocar a senha.</summary>
    [MinLength(6)] public string? NovaSenha { get; set; }
}

public class CategoriaRequest
{
    [Required, StringLength(80)] public string Nome { get; set; } = "";
    public bool Ativo { get; set; } = true;
}

public class FornecedorRequest
{
    [Required, StringLength(150)] public string RazaoSocial { get; set; } = "";
    [Required] public string Cnpj { get; set; } = "";
    [Required, StringLength(120)] public string Nome { get; set; } = "";
    [Required, EmailAddress, StringLength(150)] public string Email { get; set; } = "";
    [Required, StringLength(20)] public string Telefone { get; set; } = "";
    [Required, StringLength(250)] public string Endereco { get; set; } = "";
    public bool Ativo { get; set; } = true;
}

public class ProdutoRequest
{
    [Required, StringLength(150)] public string Nome { get; set; } = "";
    [StringLength(80)] public string? Marca { get; set; }
    [StringLength(500)] public string? Descricao { get; set; }
    [StringLength(500)] public string? FotoUrl { get; set; }
    [StringLength(20)] public string? CodigoBarras { get; set; }
    /// <summary>Código curto para produtos sem código de barras (ex.: pão francês). Se vazio, o sistema gera.</summary>
    [StringLength(20)] public string? CodigoInterno { get; set; }
    public UnidadeMedida UnidadeMedida { get; set; }
    [Range(0, 9999999)] public decimal PrecoCusto { get; set; }
    [Range(0.01, 9999999)] public decimal PrecoVenda { get; set; }
    [Range(0, 9999999)] public decimal EstoqueIdeal { get; set; }
    [Range(0, 9999999)] public decimal EstoqueMinimo { get; set; } = 5;
    /// <summary>Quantidade que existe agora; só vale no cadastro e entra no histórico como entrada.</summary>
    [Range(0, 9999999)] public decimal EstoqueInicial { get; set; }
    [Range(1, int.MaxValue, ErrorMessage = "Informe a categoria.")] public int CategoriaId { get; set; }
    public bool Ativo { get; set; } = true;
}

public class EntradaRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "Informe o produto.")] public int ProdutoId { get; set; }
    [Range(1, int.MaxValue, ErrorMessage = "Informe o fornecedor.")] public int FornecedorId { get; set; }
    [Range(0.001, 9999999)] public decimal Quantidade { get; set; }
    /// <summary>Custo unitário pago nesta entrada (passa a ser o custo atual do produto).</summary>
    [Range(0, 9999999)] public decimal ValorUnitario { get; set; }
    [Required, StringLength(60)] public string NotaFiscal { get; set; } = "";
}

public class ItemVendaRequest
{
    [Range(1, int.MaxValue)] public int ProdutoId { get; set; }
    [Range(0.001, 9999999)] public decimal Quantidade { get; set; }
}

public class VendaRequest
{
    [Required, MinLength(1, ErrorMessage = "A venda precisa ter ao menos um item.")]
    public List<ItemVendaRequest> Itens { get; set; } = new();
    public FormaPagamento FormaPagamento { get; set; }
    /// <summary>Só é usado em pagamento em dinheiro (cálculo do troco).</summary>
    [Range(0, 9999999)] public decimal ValorRecebido { get; set; }
    public string? CpfCliente { get; set; }
}
