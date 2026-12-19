using EstoqueApi.Data;
using EstoqueApi.Dtos;
using EstoqueApi.Infra;
using EstoqueApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Controllers;

[ApiController]
[Route("api/categorias")]
[Authorize]
public class CategoriasController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<List<CategoriaResponse>> Listar([FromQuery] bool incluirInativas = false) =>
        (await db.Categorias.Where(c => incluirInativas || c.Ativo).OrderBy(c => c.Nome).ToListAsync())
        .Select(c => c.ToResponse()).ToList();

    [HttpPost, Authorize(Roles = Papeis.AdminOuEstoquista)]
    public async Task<ActionResult<CategoriaResponse>> Criar(CategoriaRequest r)
    {
        var nome = r.Nome.Trim();
        if (await db.Categorias.AnyAsync(c => c.Nome == nome)) throw new RegraNegocioException("Já existe uma categoria com este nome.");
        var c = new Categoria { Nome = nome, Ativo = true };
        db.Categorias.Add(c);
        await db.SaveChangesAsync();
        return Created($"/api/categorias/{c.Id}", c.ToResponse());
    }

    [HttpPut("{id:int}"), Authorize(Roles = Papeis.AdminOuEstoquista)]
    public async Task<ActionResult<CategoriaResponse>> Atualizar(int id, CategoriaRequest r)
    {
        var c = await db.Categorias.FindAsync(id) ?? throw new NaoEncontradoException("Categoria não encontrada.");
        var nome = r.Nome.Trim();
        if (await db.Categorias.AnyAsync(x => x.Nome == nome && x.Id != id)) throw new RegraNegocioException("Já existe uma categoria com este nome.");
        c.Nome = nome;
        c.Ativo = r.Ativo;
        await db.SaveChangesAsync();
        return c.ToResponse();
    }

    [HttpDelete("{id:int}"), Authorize(Roles = Papeis.AdminOuEstoquista)]
    public async Task<IActionResult> Inativar(int id)
    {
        var c = await db.Categorias.FindAsync(id) ?? throw new NaoEncontradoException("Categoria não encontrada.");
        c.Ativo = false;
        await db.SaveChangesAsync();
        return NoContent();
    }
}
