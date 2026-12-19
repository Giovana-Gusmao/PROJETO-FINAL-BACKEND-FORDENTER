using System.Text;
using System.Text.Json.Serialization;
using EstoqueApi.Data;
using EstoqueApi.Infra;
using EstoqueApi.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// ---------- Configuração (appsettings.{Ambiente}.json + variáveis de ambiente) ----------
// Em produção, defina: ConnectionStrings__Default, Jwt__Key, Cors__Origins__0 (e demais) como variáveis de ambiente.
var connectionString = builder.Configuration.GetConnectionString("Default");
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException("Defina a connection string (ConnectionStrings:Default ou variável ConnectionStrings__Default).");

var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || jwtKey.Length < 32)
    throw new InvalidOperationException("Defina Jwt:Key (variável Jwt__Key) com pelo menos 32 caracteres.");

// ---------- Banco de dados (MySQL + Entity Framework Core) ----------
var serverVersion = ServerVersion.AutoDetect(connectionString); // detecta a versão do MySQL uma única vez, na inicialização
builder.Services.AddDbContext<AppDbContext>(o => o.UseMySql(connectionString, serverVersion));

// ---------- Serviços da aplicação ----------
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<EstoqueService>();
builder.Services.AddScoped<VendaService>();
builder.Services.AddScoped<PagamentoMockService>();
builder.Services.AddHttpClient<GeminiService>(c => c.Timeout = TimeSpan.FromSeconds(60)) // IA (Google AI Studio)
    .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
    {
        // Usa só IPv4: em algumas redes o IPv6 trava a conexão com o Google.
        ConnectCallback = async (contexto, ct) =>
        {
            var enderecos = await System.Net.Dns.GetHostAddressesAsync(contexto.DnsEndPoint.Host, System.Net.Sockets.AddressFamily.InterNetwork, ct);
            var socket = new System.Net.Sockets.Socket(System.Net.Sockets.SocketType.Stream, System.Net.Sockets.ProtocolType.Tcp) { NoDelay = true };
            try { await socket.ConnectAsync(enderecos, contexto.DnsEndPoint.Port, ct); return new System.Net.Sockets.NetworkStream(socket, ownsSocket: true); }
            catch { socket.Dispose(); throw; }
        }
    });

builder.Services.AddControllers().AddJsonOptions(o =>
    o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter())); // enums como texto no JSON

builder.Services.AddOpenApi(); // documento OpenAPI em /openapi/v1.json (a tela do Swagger UI está em /swagger.html)

// ---------- Autenticação JWT ----------
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.MapInboundClaims = false; // mantém os nomes curtos das claims ("sub", "role"...)
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        ValidAudience = builder.Configuration["Jwt:Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
        RoleClaimType = "role",
        NameClaimType = "name",
        ClockSkew = TimeSpan.FromMinutes(1)
    };
});
builder.Services.AddAuthorization();

// ---------- CORS (domínio do frontend vem da configuração) ----------
var origens = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? [];
builder.Services.AddCors(o => o.AddPolicy("Frontend", p =>
    p.WithOrigins(origens).AllowAnyHeader().AllowAnyMethod()));

// ---------- Monitoramento ----------
builder.Services.AddHealthChecks().AddCheck<BancoHealthCheck>("mysql");

var app = builder.Build();

// ---------- Banco: aplica migrations (ou cria as tabelas se ainda não houver migrations) e popula dados iniciais ----------
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (db.Database.GetMigrations().Any()) await db.Database.MigrateAsync();
    else await db.Database.EnsureCreatedAsync();

    // Bancos criados antes do simulador de pagamentos ganham a tabela nova (sem apagar nada).
    await db.Database.ExecuteSqlRawAsync("""
        CREATE TABLE IF NOT EXISTS TransacoesPagamento (
          Id int NOT NULL AUTO_INCREMENT, VendaId int NULL, Metodo varchar(20) NOT NULL, Valor decimal(12,2) NOT NULL,
          Status varchar(20) NOT NULL, Mensagem varchar(200) NULL, CodigoPixCopiaECola varchar(400) NULL, Parcelas int NOT NULL,
          FinalCartao varchar(4) NULL, DadosVenda longtext NOT NULL, UsuarioId int NOT NULL,
          DataCriacao datetime(6) NOT NULL, DataAtualizacao datetime(6) NOT NULL, PRIMARY KEY (Id)
        ) CHARACTER SET utf8mb4
        """);

    await DbSeeder.SeedAsync(db, scope.ServiceProvider.GetRequiredService<AuthService>(), app.Configuration);
}

// ---------- Pipeline HTTP ----------
app.UseMiddleware<ErrosMiddleware>();
app.UseCors("Frontend");
app.UseStaticFiles(); // serve wwwroot/swagger.html
app.UseAuthentication();
app.UseAuthorization();

app.MapOpenApi();
app.MapControllers();
app.MapHealthChecks("/health");
app.MapGet("/", () => Results.Redirect("/swagger.html")).ExcludeFromDescription();
app.MapGet("/swagger", () => Results.Redirect("/swagger.html")).ExcludeFromDescription();

app.Run();
