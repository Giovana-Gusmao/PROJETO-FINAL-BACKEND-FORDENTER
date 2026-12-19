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
[Route("api/vendas")]
[Authorize(Roles = Papeis.AdminOuCaixa)]
public class VendasController(AppDbContext db, VendaService vendas) : ControllerBase
{
    private IQueryable<Venda> Base() =>
        db.Vendas.Include(v => v.Usuario).Include(v => v.Itens).ThenInclude(i => i.Produto);

    /// <summary>Finaliza a venda: baixa o estoque de todos os itens de uma vez (tudo ou nada).</summary>
    [HttpPost, Authorize(Roles = Papeis.OperadorCaixa)]
    public async Task<ActionResult<VendaResponse>> Finalizar(VendaRequest r)
    {
        var v = await vendas.FinalizarAsync(r, User.Id());
        var completa = await Base().FirstAsync(x => x.Id == v.Id);
        return Created($"/api/vendas/{v.Id}", completa.ToResponse());
    }

    /// <summary>Lista vendas. O operador de caixa vê só as próprias; o administrador vê todas.</summary>
    [HttpGet]
    public async Task<List<VendaResponse>> Listar([FromQuery] DateOnly? de, [FromQuery] DateOnly? ate, [FromQuery] StatusVenda? status)
    {
        var q = Base();
        if (!User.IsInRole(Papeis.Administrador)) { var uid = User.Id(); q = q.Where(v => v.UsuarioId == uid); }
        var inicio = Fuso.InicioUtc(de ?? Fuso.Hoje());
        var fim = Fuso.FimUtc(ate ?? de ?? Fuso.Hoje());
        q = q.Where(v => v.DataHora >= inicio && v.DataHora < fim);
        if (status.HasValue) q = q.Where(v => v.Status == status);
        return (await q.OrderByDescending(v => v.DataHora).Take(500).ToListAsync()).Select(v => v.ToResponse()).ToList();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<VendaResponse>> Obter(int id)
    {
        var v = await Base().FirstOrDefaultAsync(x => x.Id == id) ?? throw new NaoEncontradoException("Venda não encontrada.");
        if (!User.IsInRole(Papeis.Administrador) && v.UsuarioId != User.Id())
            return Forbid();
        return v.ToResponse();
    }

    /// <summary>Cancela a venda e estorna todas as saídas (somente Administrador).</summary>
    [HttpPost("{id:int}/cancelamento"), Authorize(Roles = Papeis.Administrador)]
    public async Task<ActionResult<VendaResponse>> Cancelar(int id)
    {
        await vendas.CancelarAsync(id, User.Id());
        var v = await Base().FirstAsync(x => x.Id == id);
        return v.ToResponse();
    }
}
