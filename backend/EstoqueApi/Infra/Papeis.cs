using System.Security.Claims;

namespace EstoqueApi.Infra;

public static class Papeis
{
    public const string Administrador = "Administrador";
    public const string Estoquista = "Estoquista";
    public const string OperadorCaixa = "OperadorCaixa";

    public const string AdminOuEstoquista = Administrador + "," + Estoquista;
    public const string AdminOuCaixa = Administrador + "," + OperadorCaixa;
}

public static class UsuarioLogadoExtensions
{
    /// <summary>Id do usuário autenticado (claim "sub" do token JWT).</summary>
    public static int Id(this ClaimsPrincipal user) =>
        int.Parse(user.FindFirst("sub")?.Value ?? throw new UnauthorizedAccessException());
}

/// <summary>O Brasil não tem horário de verão atualmente; usamos UTC-3 fixo para "hoje" e relatórios.</summary>
public static class Fuso
{
    private static readonly TimeSpan Offset = TimeSpan.FromHours(-3);

    public static DateOnly Hoje() => DateOnly.FromDateTime(DateTime.UtcNow + Offset);
    public static DateTime InicioUtc(DateOnly dia) => dia.ToDateTime(TimeOnly.MinValue) - Offset;
    public static DateTime FimUtc(DateOnly dia) => InicioUtc(dia.AddDays(1));
}

public static class Documentos
{
    public static string SoDigitos(string? valor) => new string((valor ?? "").Where(char.IsDigit).ToArray());

    public static bool CpfValido(string cpf)
    {
        if (cpf.Length != 11 || cpf.Distinct().Count() == 1) return false;
        for (var t = 9; t < 11; t++)
        {
            var soma = 0;
            for (var i = 0; i < t; i++) soma += (cpf[i] - '0') * (t + 1 - i);
            var dv = soma * 10 % 11 % 10;
            if (cpf[t] - '0' != dv) return false;
        }
        return true;
    }
}
