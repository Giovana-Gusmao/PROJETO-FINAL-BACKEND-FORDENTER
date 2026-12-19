using System.Text.Encodings.Web;
using System.Text.Json;
using EstoqueApi.Data;
using EstoqueApi.Dtos;
using EstoqueApi.Infra;
using EstoqueApi.Models;
using EstoqueApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Controllers;

/// <summary>
/// Apoio à decisão com IA (Google Gemini). Atenção: a contagem de estoque, a baixa nas vendas e os
/// alertas são feitos pelo próprio sistema, com regras fixas. A IA só organiza e explica os números.
/// </summary>
[ApiController]
[Route("api/ia")]
[Authorize(Roles = Papeis.AdminOuEstoquista)]
public class IaController(AppDbContext db, GeminiService gemini) : ControllerBase
{
    private static readonly JsonSerializerOptions Json = new() { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

    private const string Instrucao = """
        Você é o assistente de estoque do mercado "Gusmão Alimentos". Abaixo há uma lista em JSON de produtos que precisam de atenção.
        Todos os números já foram calculados pelo sistema: use apenas esses números e nunca invente valores.
        Campos: estoqueAtual, estoqueIdeal, estoqueMinimo, situacao (Reposição ou Crítico), vendidoUltimos7Dias,
        diasRestantes (nulo significa que não houve vendas recentes) e sugestaoCompra.
        Escreva em português do Brasil com acentuação e ortografia corretas (por exemplo: situação, crítica, últimos, reposição, também).
        Os números do JSON usam ponto como separador decimal e já estão na unidade final: 40 significa quarenta (nunca quarenta mil). Repita os números exatamente como estão.
        Responda em texto simples, sem markdown e sem asteriscos, com no máximo 170 palavras:
        1) uma frase de resumo;
        2) até 6 linhas começando com "- ", do mais urgente ao menos urgente, no formato "Produto: o que fazer e quanto comprar (motivo curto)";
        3) uma dica final de uma frase.
        Produtos críticos vêm primeiro. Quando diasRestantes for nulo, diga que não houve vendas recentes.
        """;

    /// <summary>Informa se a chave da IA está configurada.</summary>
    [HttpGet("status")]
    public ActionResult<object> Status() => new { configurada = gemini.Configurado, modelo = gemini.Modelo };

    /// <summary>Gera uma recomendação de compra a partir dos produtos em alerta.</summary>
    [HttpPost("analise-estoque")]
    public async Task<ActionResult<AnaliseIaResponse>> AnaliseEstoque(CancellationToken ct)
    {
        var produtos = await db.Produtos.Where(p => p.Ativo).ToListAsync(ct);
        var atencao = produtos
            .Where(p => p.SituacaoEstoque != "Normal")
            .OrderBy(p => p.SituacaoEstoque == "Critico" ? 0 : 1)
            .ThenBy(p => p.EstoqueIdeal > 0 ? p.EstoqueAtual / p.EstoqueIdeal : 0m)
            .Take(25).ToList();

        if (atencao.Count == 0)
            return new AnaliseIaResponse("Nenhum produto está em alerta agora. O estoque está dentro do planejado.", "sistema", DateTime.UtcNow, 0);

        var desde = DateTime.UtcNow.AddDays(-7);
        var vendidos = await db.ItensVenda
            .Where(i => i.Venda!.Status == StatusVenda.Finalizada && i.Venda.DataHora >= desde)
            .GroupBy(i => i.ProdutoId)
            .Select(g => new { ProdutoId = g.Key, Qtd = g.Sum(x => x.Quantidade) })
            .ToListAsync(ct);
        var mapa = vendidos.ToDictionary(v => v.ProdutoId, v => v.Qtd);

        // Só nomes de produtos e números de estoque são enviados à IA (nenhum dado de cliente ou de usuário).
        var dados = atencao.Select(p =>
        {
            var v7 = mapa.GetValueOrDefault(p.Id);
            var porDia = v7 / 7m;
            return new
            {
                produto = p.Nome,
                unidade = p.UnidadeMedida == UnidadeMedida.Quilo ? "kg" : "un",
                estoqueAtual = (double)p.EstoqueAtual,
                estoqueIdeal = (double)p.EstoqueIdeal,
                estoqueMinimo = (double)p.EstoqueMinimo,
                situacao = p.SituacaoEstoque == "Critico" ? "Crítico" : "Reposição",
                vendidoUltimos7Dias = (double)v7,
                diasRestantes = porDia > 0 ? Math.Round((double)(p.EstoqueAtual / porDia), 1) : (double?)null,
                sugestaoCompra = (double)Math.Max(p.EstoqueIdeal - p.EstoqueAtual, 0m)
            };
        }).ToList();

        var texto = await gemini.GerarAsync(Instrucao + "\n\nDADOS:\n" + JsonSerializer.Serialize(dados, Json), ct);
        return new AnaliseIaResponse(texto, gemini.Modelo, DateTime.UtcNow, atencao.Count);
    }
}
