using EstoqueApi.Models;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Infra;

/// <summary>Tratamento global de erros: devolve sempre { mensagem } e registra falhas inesperadas no log.</summary>
public class ErrosMiddleware(RequestDelegate next, ILogger<ErrosMiddleware> log)
{
    public async Task InvokeAsync(HttpContext ctx)
    {
        try
        {
            await next(ctx);
        }
        catch (RegraNegocioException ex)
        {
            await Responder(ctx, StatusCodes.Status422UnprocessableEntity, ex.Message);
        }
        catch (NaoEncontradoException ex)
        {
            await Responder(ctx, StatusCodes.Status404NotFound, ex.Message);
        }
        catch (IaIndisponivelException ex)
        {
            await Responder(ctx, StatusCodes.Status503ServiceUnavailable, ex.Message);
        }
        catch (DbUpdateConcurrencyException)
        {
            await Responder(ctx, StatusCodes.Status409Conflict,
                "O estoque foi alterado por outra operação ao mesmo tempo. Tente novamente.");
        }
        catch (DbUpdateException ex)
        {
            log.LogWarning(ex, "Violação de integridade no banco");
            await Responder(ctx, StatusCodes.Status409Conflict,
                "Não foi possível salvar: o registro já existe ou está em uso.");
        }
        catch (Exception ex)
        {
            log.LogError(ex, "Erro não tratado em {Metodo} {Caminho}", ctx.Request.Method, ctx.Request.Path);
            await Responder(ctx, StatusCodes.Status500InternalServerError,
                "Erro interno no servidor. Tente novamente mais tarde.");
        }
    }

    private static Task Responder(HttpContext ctx, int status, string mensagem)
    {
        ctx.Response.StatusCode = status;
        return ctx.Response.WriteAsJsonAsync(new { status, mensagem });
    }
}
