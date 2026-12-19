using EstoqueApi.Data;
using EstoqueApi.Dtos;
using EstoqueApi.Infra;
using EstoqueApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Controllers;

[ApiController]
[Route("api/relatorios")]
[Authorize(Roles = Papeis.Administrador)]
public class RelatoriosController(AppDbContext db) : ControllerBase
{
    private record Periodo(decimal Faturamento, int Vendas, decimal Custo, decimal Compras);

    private async Task<Periodo> CalcularAsync(DateTime ini, DateTime fim)
    {
        var vendas = db.Vendas.Where(v => v.Status == StatusVenda.Finalizada && v.DataHora >= ini && v.DataHora < fim);
        var faturamento = await vendas.SumAsync(v => v.ValorTotal);
        var qtd = await vendas.CountAsync();
        var custo = await db.ItensVenda
            .Where(i => i.Venda!.Status == StatusVenda.Finalizada && i.Venda.DataHora >= ini && i.Venda.DataHora < fim)
            .SumAsync(i => i.Quantidade * i.CustoUnitario);

        // "Despesas" = dinheiro gasto comprando mercadoria (entradas menos estornos de entrada).
        var entradas = await db.Movimentacoes
            .Where(m => m.Tipo == TipoMovimentacao.Entrada && m.DataHora >= ini && m.DataHora < fim)
            .SumAsync(m => m.Quantidade * m.ValorUnitario);
        var estornos = await db.Movimentacoes
            .Where(m => m.Tipo == TipoMovimentacao.EstornoEntrada && m.DataHora >= ini && m.DataHora < fim)
            .SumAsync(m => m.Quantidade * m.ValorUnitario);
        return new Periodo(faturamento, qtd, custo, entradas - estornos);
    }

    /// <summary>Indicadores do painel do administrador.</summary>
    [HttpGet("dashboard")]
    public async Task<DashboardResponse> Dashboard()
    {
        var hoje = Fuso.Hoje();
        var p = await CalcularAsync(Fuso.InicioUtc(hoje), Fuso.FimUtc(hoje));

        var alertas = await db.Alertas.CountAsync(a => a.Status == StatusAlerta.Aberto);
        var valorEstoque = await db.Produtos.Where(x => x.Ativo).SumAsync(x => x.EstoqueAtual * x.PrecoCusto);

        var desde = Fuso.InicioUtc(hoje.AddDays(-29));
        var vendidos = await db.ItensVenda
            .Where(i => i.Venda!.Status == StatusVenda.Finalizada && i.Venda.DataHora >= desde)
            .GroupBy(i => i.ProdutoId)
            .Select(g => new { ProdutoId = g.Key, Qtd = g.Sum(x => x.Quantidade) })
            .ToListAsync();
        var mapa = vendidos.ToDictionary(v => v.ProdutoId, v => v.Qtd);

        // Contagem automática do que foi vendido hoje (cada venda finalizada entra aqui na hora).
        var iniHoje = Fuso.InicioUtc(hoje);
        var fimHoje = Fuso.FimUtc(hoje);
        var vendidosHojeBruto = await db.ItensVenda
            .Where(i => i.Venda!.Status == StatusVenda.Finalizada && i.Venda.DataHora >= iniHoje && i.Venda.DataHora < fimHoje)
            .GroupBy(i => i.ProdutoId)
            .Select(g => new { ProdutoId = g.Key, Qtd = g.Sum(x => x.Quantidade) })
            .ToListAsync();
        var mapaHoje = vendidosHojeBruto.ToDictionary(v => v.ProdutoId, v => v.Qtd);

        var todos = await db.Produtos.Select(x => new { x.Id, x.Nome, x.FotoUrl, x.UnidadeMedida, x.Ativo }).ToListAsync();
        var porId = todos.ToDictionary(x => x.Id);

        var ranking = todos.Where(x => x.Ativo)
            .Select(x => new RankingItem(x.Id, x.Nome, mapa.GetValueOrDefault(x.Id), x.FotoUrl, x.UnidadeMedida)).ToList();

        var vendidosHoje = mapaHoje
            .Select(kv =>
            {
                var pr = porId[kv.Key];
                return new RankingItem(pr.Id, pr.Nome, kv.Value, pr.FotoUrl, pr.UnidadeMedida);
            })
            .OrderByDescending(r => r.Quantidade).ThenBy(r => r.Nome).ToList();
        var unidadesHoje = vendidosHoje.Where(r => r.Unidade == UnidadeMedida.Unidade).Sum(r => r.Quantidade);

        return new DashboardResponse(
            p.Vendas, unidadesHoje, p.Faturamento, p.Faturamento - p.Custo, p.Compras, alertas, Math.Round(valorEstoque, 2),
            ranking.Where(r => r.Quantidade > 0).OrderByDescending(r => r.Quantidade).Take(5).ToList(),
            ranking.OrderBy(r => r.Quantidade).ThenBy(r => r.Nome).Take(5).ToList(),
            vendidosHoje);
    }

    /// <summary>Vendas finalizadas em um período, com faturamento e lucro.</summary>
    [HttpGet("vendas")]
    public async Task<RelatorioVendasResponse> Vendas([FromQuery] DateOnly? de, [FromQuery] DateOnly? ate)
    {
        var (d, a, ini, fim) = Intervalo(de, ate);
        var p = await CalcularAsync(ini, fim);
        var lista = await db.Vendas.Include(v => v.Usuario).Include(v => v.Itens).ThenInclude(i => i.Produto)
            .Where(v => v.Status == StatusVenda.Finalizada && v.DataHora >= ini && v.DataHora < fim)
            .OrderByDescending(v => v.DataHora).Take(1000).ToListAsync();
        return new RelatorioVendasResponse(d, a, p.Vendas, p.Faturamento, p.Faturamento - p.Custo,
            lista.Select(v => v.ToResponse()).ToList());
    }

    /// <summary>Faturamento, custo dos produtos vendidos, lucro bruto e despesas com compras.</summary>
    [HttpGet("lucro")]
    public async Task<RelatorioLucroResponse> Lucro([FromQuery] DateOnly? de, [FromQuery] DateOnly? ate)
    {
        var (d, a, ini, fim) = Intervalo(de, ate);
        var p = await CalcularAsync(ini, fim);
        return new RelatorioLucroResponse(d, a, p.Faturamento, p.Custo, p.Faturamento - p.Custo, p.Compras);
    }

    private static (DateOnly De, DateOnly Ate, DateTime Ini, DateTime Fim) Intervalo(DateOnly? de, DateOnly? ate)
    {
        var hoje = Fuso.Hoje();
        var d = de ?? hoje.AddDays(-6);
        var a = ate ?? hoje;
        if (a < d) throw new RegraNegocioException("A data final não pode ser anterior à data inicial.");
        return (d, a, Fuso.InicioUtc(d), Fuso.FimUtc(a));
    }
}
