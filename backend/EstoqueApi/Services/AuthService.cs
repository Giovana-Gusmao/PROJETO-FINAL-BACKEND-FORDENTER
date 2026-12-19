using System.Security.Claims;
using System.Text;
using EstoqueApi.Data;
using EstoqueApi.Dtos;
using EstoqueApi.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace EstoqueApi.Services;

public class AuthService(AppDbContext db, IConfiguration config)
{
    // PasswordHasher usa PBKDF2 com salt aleatório (não guardamos a senha em texto).
    private readonly PasswordHasher<Usuario> _hasher = new();

    public string GerarHash(Usuario u, string senha) => _hasher.HashPassword(u, senha);

    public async Task<LoginResponse?> LoginAsync(LoginRequest req)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        var u = await db.Usuarios.FirstOrDefaultAsync(x => x.Email == email);
        if (u is null || !u.Ativo) return null;

        var resultado = _hasher.VerifyHashedPassword(u, u.SenhaHash, req.Senha);
        if (resultado == PasswordVerificationResult.Failed) return null;

        var expira = DateTime.UtcNow.AddMinutes(config.GetValue("Jwt:ExpiraMinutos", 480));
        var chave = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"]!));
        var descriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(new[]
            {
                new Claim("sub", u.Id.ToString()),
                new Claim("name", u.Nome),
                new Claim("email", u.Email),
                new Claim("role", u.Perfil.ToString())
            }),
            Expires = expira,
            Issuer = config["Jwt:Issuer"],
            Audience = config["Jwt:Audience"],
            SigningCredentials = new SigningCredentials(chave, SecurityAlgorithms.HmacSha256)
        };
        var token = new JsonWebTokenHandler().CreateToken(descriptor);
        return new LoginResponse(token, expira, u.Id, u.Nome, u.Email, u.Perfil);
    }
}
