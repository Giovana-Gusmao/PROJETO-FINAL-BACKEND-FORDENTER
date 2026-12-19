using System.Text.Json;
using EstoqueApi.Data;
using EstoqueApi.Dtos;
using EstoqueApi.Infra;
using EstoqueApi.Models;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Services;

public class PagamentoCartaoRequest
{
    public MetodoPagamento Metodo { get; set; }
    public string Numero { get; set; } = "";
    public string Validade { get; set; } = "";
    public string Cvv { get; set; } = "";
    public string? Nome { get; set; }
    public int Parcelas { get; set; } = 1;
    public VendaRequest Venda { get; set; } = new();
}

public class PagamentoPixRequest { public VendaRequest Venda { get; set; } = new(); }

public record PagamentoResponse(int TransacaoId, string Metodo, string Status, string? Mensagem, string? CodigoPixCopiaECola, decimal Valor, VendaResponse? Venda);

/// <summary>Simulador de pagamentos próprio: cartão (final 0000 = saldo insuficiente, 1111 = cartão inválido) e Pix (gerar + confirmar).</summary>
public class PagamentoMockService(AppDbContext db, VendaService vendas)
{
    public async Task<PagamentoResponse> PagarCartaoAsync(PagamentoCartaoRequest r, int usuarioId, CancellationToken ct)
    {
        if (r.Metodo == MetodoPagamento.Pix) throw new RegraNegocioException("Para Pix use o endpoint /api/pagamentos/pix.");
        var numero = Documentos.SoDigitos(r.Numero);
        if (numero.Length is < 13 or > 19) throw new RegraNegocioException("Número do cartão inválido.");

        var t = await CriarAsync(r.Metodo, r.Venda, usuarioId, ct);
        t.FinalCartao = numero[^4..];
        t.Parcelas = r.Metodo == MetodoPagamento.Credito ? Math.Clamp(r.Parcelas, 1, 12) : 1;
        await db.SaveChangesAsync(ct);

        await Task.Delay(2000, ct); // latência simulada da operadora
        if (t.FinalCartao == "0000") return await RecusarAsync(t, "Saldo insuficiente.", ct);
        if (t.FinalCartao == "1111") return await RecusarAsync(t, "Cartão inválido.", ct);
        return await AprovarAsync(t, ct);
    }

    public async Task<PagamentoResponse> GerarPixAsync(VendaRequest venda, int usuarioId, CancellationToken ct)
    {
        var t = await CriarAsync(MetodoPagamento.Pix, venda, usuarioId, ct);
        t.CodigoPixCopiaECola = $"00020126GUSMAOESTOQUE-SIMULADO{Guid.NewGuid():N}5204000053039865406{t.Valor:0.00}5802BR6304SIM1";
        await db.SaveChangesAsync(ct);
        return Resposta(t, null);
    }

    public async Task<PagamentoResponse> ConfirmarPixAsync(int id, int usuarioId, CancellationToken ct)
    {
        var t = await BuscarAsync(id, usuarioId, ct);
        if (t.Metodo != MetodoPagamento.Pix) throw new RegraNegocioException("Esta transação não é Pix.");
        if (t.Status != StatusPagamento.Pendente) throw new RegraNegocioException($"Esta transação já foi processada ({t.Status}).");
        return await AprovarAsync(t, ct);
    }

    public async Task<PagamentoResponse> ObterAsync(int id, int usuarioId, CancellationToken ct) =>
        Resposta(await BuscarAsync(id, usuarioId, ct), null);

    private async Task<TransacaoPagamento> BuscarAsync(int id, int usuarioId, CancellationToken ct) =>
        await db.TransacoesPagamento.FirstOrDefaultAsync(x => x.Id == id && x.UsuarioId == usuarioId, ct)
        ?? throw new NaoEncontradoException("Transação de pagamento não encontrada.");

    private async Task<TransacaoPagamento> CriarAsync(MetodoPagamento metodo, VendaRequest venda, int usuarioId, CancellationToken ct)
    {
        if (venda.Itens.Count == 0) throw new RegraNegocioException("A venda precisa ter ao menos um item.");
        var ids = venda.Itens.Select(i => i.ProdutoId).Distinct().ToList();
        var precos = await db.Produtos.Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id, p => p.PrecoVenda, ct);
        var total = 0m;
        foreach (var i in venda.Itens)
        {
            if (!precos.TryGetValue(i.ProdutoId, out var preco)) throw new NaoEncontradoException($"Produto {i.ProdutoId} não encontrado.");
            total += preco * i.Quantidade;
        }
        var t = new TransacaoPagamento { Metodo = metodo, Valor = Math.Round(total, 2), Status = StatusPagamento.Pendente, UsuarioId = usuarioId, DadosVenda = JsonSerializer.Serialize(venda) };
        db.TransacoesPagamento.Add(t);
        await db.SaveChangesAsync(ct);
        return t;
    }

    private async Task<PagamentoResponse> AprovarAsync(TransacaoPagamento t, CancellationToken ct)
    {
        var req = JsonSerializer.Deserialize<VendaRequest>(t.DadosVenda)!;
        req.FormaPagamento = t.Metodo == MetodoPagamento.Pix ? FormaPagamento.Pix : FormaPagamento.Cartao;
        req.ValorRecebido = t.Valor;
        try
        {
            var v = await vendas.FinalizarAsync(req, t.UsuarioId); // baixa o estoque e finaliza a venda
            t.VendaId = v.Id; t.Status = StatusPagamento.Aprovado; t.Mensagem = "Pagamento aprovado."; t.DataAtualizacao = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
            var completa = await db.Vendas.Include(x => x.Usuario).Include(x => x.Itens).ThenInclude(i => i.Produto).FirstAsync(x => x.Id == v.Id, ct);
            return Resposta(t, completa.ToResponse());
        }
        catch (RegraNegocioException ex)
        {
            db.ChangeTracker.Clear(); // descarta qualquer alteração de estoque pela metade
            db.TransacoesPagamento.Attach(t);
            return await RecusarAsync(t, ex.Message, ct);
        }
    }

    private async Task<PagamentoResponse> RecusarAsync(TransacaoPagamento t, string motivo, CancellationToken ct)
    {
        t.Status = StatusPagamento.Recusado; t.Mensagem = motivo; t.DataAtualizacao = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return Resposta(t, null);
    }

    private static PagamentoResponse Resposta(TransacaoPagamento t, VendaResponse? venda) =>
        new(t.Id, t.Metodo.ToString(), t.Status.ToString(), t.Mensagem, t.CodigoPixCopiaECola, t.Valor, venda);
}
