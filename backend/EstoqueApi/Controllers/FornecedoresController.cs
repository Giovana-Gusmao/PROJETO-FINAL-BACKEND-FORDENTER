using EstoqueApi.Data;
using EstoqueApi.Dtos;
using EstoqueApi.Infra;
using EstoqueApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Controllers;

[ApiController]
[Route("api/fornecedores")]
[Authorize(Roles = Papeis.AdminOuEstoquista)]
public class FornecedoresController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<List<FornecedorResponse>> Listar([FromQuery] bool incluirInativos = false) =>
        (await db.Fornecedores.Where(f => incluirInativos || f.Ativo).OrderBy(f => f.RazaoSocial).ToListAsync())
        .Select(f => f.ToResponse()).ToList();

    [HttpPost]
    public async Task<ActionResult<FornecedorResponse>> Criar(FornecedorRequest r)
    {
        var cnpj = ValidarCnpj(r.Cnpj);
        if (await db.Fornecedores.AnyAsync(f => f.Cnpj == cnpj)) throw new RegraNegocioException("Já existe um fornecedor com este CNPJ.");
        var f = new Fornecedor();
        Copiar(f, r, cnpj);
        db.Fornecedores.Add(f);
        await db.SaveChangesAsync();
        return Created($"/api/fornecedores/{f.Id}", f.ToResponse());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<FornecedorResponse>> Atualizar(int id, FornecedorRequest r)
    {
        var f = await db.Fornecedores.FindAsync(id) ?? throw new NaoEncontradoException("Fornecedor não encontrado.");
        var cnpj = ValidarCnpj(r.Cnpj);
        if (await db.Fornecedores.AnyAsync(x => x.Cnpj == cnpj && x.Id != id)) throw new RegraNegocioException("Já existe outro fornecedor com este CNPJ.");
        Copiar(f, r, cnpj);
        await db.SaveChangesAsync();
        return f.ToResponse();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Inativar(int id)
    {
        var f = await db.Fornecedores.FindAsync(id) ?? throw new NaoEncontradoException("Fornecedor não encontrado.");
        f.Ativo = false;
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static string ValidarCnpj(string valor)
    {
        var cnpj = Documentos.SoDigitos(valor);
        if (cnpj.Length != 14) throw new RegraNegocioException("O CNPJ deve ter 14 dígitos.");
        return cnpj;
    }

    private static void Copiar(Fornecedor f, FornecedorRequest r, string cnpj)
    {
        f.RazaoSocial = r.RazaoSocial.Trim();
        f.Cnpj = cnpj;
        f.Nome = r.Nome.Trim();
        f.Email = r.Email.Trim();
        f.Telefone = r.Telefone.Trim();
        f.Endereco = r.Endereco.Trim();
        f.Ativo = r.Ativo;
    }
}
