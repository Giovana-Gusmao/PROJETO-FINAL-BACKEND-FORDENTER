using EstoqueApi.Data;
using EstoqueApi.Dtos;
using EstoqueApi.Infra;
using EstoqueApi.Models;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Services;

public class VendaService(AppDbContext db, EstoqueService estoque)
{
    public async Task<Venda> FinalizarAsync(VendaRequest r, int usuarioId)
    {
        if (r.Itens.Count == 0) throw new RegraNegocioException("A venda precisa ter ao menos um item.");

        string? cpf = null;
        if (!string.IsNullOrWhiteSpace(r.CpfCliente))
        {
            cpf = Documentos.SoDigitos(r.CpfCliente);
            if (cpf.Length != 11) throw new RegraNegocioException("O CPF do cliente deve ter 11 números.");
        }

        // Se o mesmo produto foi bipado duas vezes, somamos as quantidades.
        var agrupados = r.Itens.GroupBy(i => i.ProdutoId)
            .Select(g => new { ProdutoId = g.Key, Quantidade = g.Sum(x => x.Quantidade) }).ToList();
        var ids = agrupados.Select(a => a.ProdutoId).ToList();
        var produtos = await db.Produtos.Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id);

        var venda = new Venda { UsuarioId = usuarioId, FormaPagamento = r.FormaPagamento, CpfCliente = cpf };

        foreach (var item in agrupados)
        {
            if (!produtos.TryGetValue(item.ProdutoId, out var p))
                throw new NaoEncontradoException($"Produto {item.ProdutoId} não encontrado.");
            if (!p.Ativo) throw new RegraNegocioException($"O produto '{p.Nome}' está inativo e não pode ser vendido.");

            var qtd = EstoqueService.ValidarQuantidade(p, item.Quantidade);
            await estoque.AplicarAsync(p, TipoMovimentacao.Saida, qtd); // RN01 + alertas

            venda.Itens.Add(new ItemVenda { Produto = p, Quantidade = qtd, PrecoUnitario = p.PrecoVenda, CustoUnitario = p.PrecoCusto });
            db.Movimentacoes.Add(new Movimentacao
            {
                Produto = p, UsuarioId = usuarioId, Tipo = TipoMovimentacao.Saida,
                Quantidade = qtd, ValorUnitario = p.PrecoVenda, Venda = venda
            });
        }

        venda.ValorTotal = Math.Round(venda.Itens.Sum(i => i.Quantidade * i.PrecoUnitario), 2);

        if (r.FormaPagamento == FormaPagamento.Dinheiro)
        {
            if (r.ValorRecebido < venda.ValorTotal)
                throw new RegraNegocioException($"Valor recebido (R$ {r.ValorRecebido:0.00}) é menor que o total (R$ {venda.ValorTotal:0.00}).");
            venda.ValorRecebido = r.ValorRecebido;
            venda.Troco = Math.Round(r.ValorRecebido - venda.ValorTotal, 2);
        }
        else
        {
            venda.ValorRecebido = venda.ValorTotal;
            venda.Troco = 0;
        }

        db.Vendas.Add(venda);
        await db.SaveChangesAsync(); // RN05: venda, itens, saídas, alertas e saldos são gravados juntos (tudo ou nada)
        return venda;
    }

    public async Task<Venda> CancelarAsync(int vendaId, int usuarioId)
    {
        var venda = await db.Vendas.FindAsync(vendaId) ?? throw new NaoEncontradoException("Venda não encontrada.");
        if (venda.Status == StatusVenda.Cancelada) throw new RegraNegocioException("Esta venda já foi cancelada.");

        var saidas = await db.Movimentacoes
            .Where(m => m.VendaId == vendaId && m.Tipo == TipoMovimentacao.Saida).ToListAsync();
        foreach (var saida in saidas)
            await estoque.PrepararEstornoAsync(saida, usuarioId, viaCancelamentoDeVenda: true); // RN07

        venda.Status = StatusVenda.Cancelada;
        venda.CanceladaEm = DateTime.UtcNow;
        venda.CanceladaPorId = usuarioId;
        await db.SaveChangesAsync();
        return venda;
    }
}
