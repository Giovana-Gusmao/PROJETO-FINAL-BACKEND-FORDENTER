namespace EstoqueApi.Models;

public enum MetodoPagamento { Credito, Debito, Pix }
public enum StatusPagamento { Pendente, Aprovado, Recusado }

/// <summary>Transação do simulador de pagamentos (100% local, sem gateway externo). Nunca guarda número completo nem CVV.</summary>
public class TransacaoPagamento
{
    public int Id { get; set; }
    public int? VendaId { get; set; }
    public MetodoPagamento Metodo { get; set; }
    public decimal Valor { get; set; }
    public StatusPagamento Status { get; set; }
    public string? Mensagem { get; set; }
    public string? CodigoPixCopiaECola { get; set; }
    public int Parcelas { get; set; } = 1;
    public string? FinalCartao { get; set; }
    public string DadosVenda { get; set; } = "";
    public int UsuarioId { get; set; }
    public DateTime DataCriacao { get; set; } = DateTime.UtcNow;
    public DateTime DataAtualizacao { get; set; } = DateTime.UtcNow;
}
