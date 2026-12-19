using EstoqueApi.Data;
using EstoqueApi.Dtos;
using EstoqueApi.Infra;
using EstoqueApi.Models;
using EstoqueApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Controllers;

[ApiController]
[Route("api/movimentacoes")]
[Authorize(Roles = Papeis.AdminOuEstoquista)]
public class MovimentacoesController(AppDbContext db, EstoqueService estoque) : ControllerBase
{
    /// <summary>
    /// Transforma movimentações no formato de resposta. Atenção: filtros e ordenação devem ser aplicados
    /// ANTES de chamar este método, porque o EF Core não traduz Where/OrderBy depois de projetar em um record.
    /// </summary>
    public static IQueryable<MovimentacaoResponse> Projetar(AppDbContext db, IQueryable<Movimentacao> q) =>
        q.Select(m => new MovimentacaoResponse(
            m.Id, m.ProdutoId, m.Produto!.Nome, m.Usuario!.Nome, m.Tipo, m.Quantidade, m.ValorUnitario,
            m.NotaFiscal, m.Fornecedor != null ? m.Fornecedor.RazaoSocial : null, m.VendaId, m.MovimentacaoOrigemId,
            m.DataHora, db.Movimentacoes.Any(x => x.MovimentacaoOrigemId == m.Id)));

    /// <summary>Lista movimentações (somente leitura: não há PUT nem DELETE, o histórico é imutável - RN03).</summary>
    [HttpGet]
    public async Task<List<MovimentacaoResponse>> Listar(
        [FromQuery] DateOnly? de, [FromQuery] DateOnly? ate, [FromQuery] TipoMovimentacao? tipo,
        [FromQuery] int? produtoId, [FromQuery] int limite = 200)
    {
        var q = db.Movimentacoes.AsQueryable();
        if (de.HasValue) { var ini = Fuso.InicioUtc(de.Value); q = q.Where(m => m.DataHora >= ini); }
        if (ate.HasValue) { var fim = Fuso.FimUtc(ate.Value); q = q.Where(m => m.DataHora < fim); }
        if (tipo.HasValue) q = q.Where(m => m.Tipo == tipo);
        if (produtoId.HasValue) q = q.Where(m => m.ProdutoId == produtoId);

        var pagina = q.OrderByDescending(m => m.DataHora).Take(Math.Clamp(limite, 1, 1000));
        return await Projetar(db, pagina).ToListAsync();
    }

    /// <summary>Registra a entrada de mercadoria (com nota fiscal e fornecedor).</summary>
    [HttpPost("entrada")]
    public async Task<ActionResult<object>> Entrada(EntradaRequest r)
    {
        var mov = await estoque.RegistrarEntradaAsync(r, User.Id());
        return Created($"/api/movimentacoes/{mov.Id}", new { mov.Id, mov.ProdutoId, mov.Quantidade, mov.ValorUnitario, mov.NotaFiscal });
    }

    /// <summary>Estorna uma movimentação (somente Administrador). A original nunca é alterada (RN04).</summary>
    [HttpPost("{id:int}/estorno"), Authorize(Roles = Papeis.Administrador)]
    public async Task<ActionResult<object>> Estornar(int id)
    {
        var est = await estoque.EstornarAsync(id, User.Id());
        return Created($"/api/movimentacoes/{est.Id}", new { est.Id, est.ProdutoId, est.Quantidade, Tipo = est.Tipo.ToString() });
    }
}