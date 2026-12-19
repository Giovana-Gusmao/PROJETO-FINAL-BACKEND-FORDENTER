using EstoqueApi.Data;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace EstoqueApi.Infra;

public class BancoHealthCheck(AppDbContext db) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken ct = default)
    {
        try
        {
            return await db.Database.CanConnectAsync(ct)
                ? HealthCheckResult.Healthy("Banco de dados acessível.")
                : HealthCheckResult.Unhealthy("Sem conexão com o banco de dados.");
        }
        catch (Exception ex)
        {
            return HealthCheckResult.Unhealthy("Falha ao acessar o banco de dados.", ex);
        }
    }
}
