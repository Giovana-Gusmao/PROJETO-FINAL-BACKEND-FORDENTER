using EstoqueApi.Data;
using EstoqueApi.Dtos;
using EstoqueApi.Infra;
using EstoqueApi.Models;
using EstoqueApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Controllers;

/// <summary>Gerenciamento de usuários (somente Administrador). Usuários são desativados, nunca apagados (RN15).</summary>
[ApiController]
[Route("api/usuarios")]
[Authorize(Roles = Papeis.Administrador)]
public class UsuariosController(AppDbContext db, AuthService auth) : ControllerBase
{
    [HttpGet]
    public async Task<List<UsuarioResponse>> Listar() =>
        (await db.Usuarios.OrderBy(u => u.Nome).ToListAsync()).Select(u => u.ToResponse()).ToList();

    [HttpPost]
    public async Task<ActionResult<UsuarioResponse>> Criar(UsuarioRequest r)
    {
        var email = r.Email.Trim().ToLowerInvariant();
        if (await db.Usuarios.AnyAsync(u => u.Email == email))
            throw new RegraNegocioException("Já existe um usuário com este e-mail.");

        var u = new Usuario { Nome = r.Nome.Trim(), Email = email, Perfil = r.Perfil };
        u.SenhaHash = auth.GerarHash(u, r.Senha);
        db.Usuarios.Add(u);
        await db.SaveChangesAsync();
        return Created($"/api/usuarios/{u.Id}", u.ToResponse());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<UsuarioResponse>> Atualizar(int id, UsuarioUpdateRequest r)
    {
        var u = await db.Usuarios.FindAsync(id) ?? throw new NaoEncontradoException("Usuário não encontrado.");
        var email = r.Email.Trim().ToLowerInvariant();
        if (await db.Usuarios.AnyAsync(x => x.Email == email && x.Id != id))
            throw new RegraNegocioException("Já existe outro usuário com este e-mail.");
        if (id == User.Id() && (!r.Ativo || r.Perfil != Perfil.Administrador))
            throw new RegraNegocioException("Você não pode desativar nem rebaixar o seu próprio usuário.");

        u.Nome = r.Nome.Trim();
        u.Email = email;
        u.Perfil = r.Perfil;
        u.Ativo = r.Ativo;
        if (!string.IsNullOrWhiteSpace(r.NovaSenha)) u.SenhaHash = auth.GerarHash(u, r.NovaSenha);
        await db.SaveChangesAsync();
        return u.ToResponse();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Desativar(int id)
    {
        if (id == User.Id()) throw new RegraNegocioException("Você não pode desativar o seu próprio usuário.");
        var u = await db.Usuarios.FindAsync(id) ?? throw new NaoEncontradoException("Usuário não encontrado.");
        u.Ativo = false;
        await db.SaveChangesAsync();
        return NoContent();
    }
}
