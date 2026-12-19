using EstoqueApi.Data;
using EstoqueApi.Dtos;
using EstoqueApi.Infra;
using EstoqueApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Controllers;

[ApiController]
[Route("api/alertas")]
[Authorize(Roles = Papeis.AdminOuEstoquista)]
public class AlertasController(AppDbContext db) : ControllerBase
{
    /// <summary>Lista alertas de reposição e críticos, com a sugestão de quanto comprar para chegar ao estoque ideal.</summary>
    [HttpGet]
    public async Task<List<AlertaResponse>> Listar([FromQuery] StatusAlerta? status, [FromQuery] TipoAlerta? tipo)
    {
        var q = db.Alertas.AsQueryable();
        if (status.HasValue) q = q.Where(a => a.Status == status);
        if (tipo.HasValue) q = q.Where(a => a.Tipo == tipo);
        return await q.OrderByDescending(a => a.DataCriacao).Take(300)
            .Select(a => new AlertaResponse(
                a.Id, a.ProdutoId, a.Produto!.Nome, a.Tipo, a.EstoqueNoMomento, a.Produto.EstoqueAtual,
                a.Produto.EstoqueIdeal,
                a.Produto.EstoqueIdeal > a.Produto.EstoqueAtual ? a.Produto.EstoqueIdeal - a.Produto.EstoqueAtual : 0,
                a.DataCriacao, a.Status, a.DataResolucao))
            .ToListAsync();
    }

    /// <summary>Quantidade de alertas abertos (usada no sino do menu).</summary>
    [HttpGet("abertos/quantidade")]
    public async Task<ActionResult<object>> QuantidadeAbertos() =>
        new { quantidade = await db.Alertas.CountAsync(a => a.Status == StatusAlerta.Aberto) };
}
