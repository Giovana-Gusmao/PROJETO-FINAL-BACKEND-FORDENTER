using EstoqueApi.Dtos;
using EstoqueApi.Infra;
using EstoqueApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EstoqueApi.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(AuthService auth) : ControllerBase
{
    /// <summary>Autentica o usuário e devolve o token JWT.</summary>
    [HttpPost("login"), AllowAnonymous]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest req)
    {
        var resposta = await auth.LoginAsync(req);
        if (resposta is null)
            return Unauthorized(new { status = 401, mensagem = "E-mail ou senha inválidos, ou usuário desativado." });
        return resposta;
    }

    /// <summary>Dados do usuário autenticado.</summary>
    [HttpGet("me"), Authorize]
    public IActionResult Me() => Ok(new
    {
        id = User.Id(),
        nome = User.FindFirst("name")?.Value,
        perfil = User.FindFirst("role")?.Value
    });
}
