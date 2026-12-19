using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using EstoqueApi.Models;

namespace EstoqueApi.Services;

/// <summary>
/// Cliente simples da API Gemini (Google AI Studio). A chave fica somente no servidor
/// (user-secrets ou variável de ambiente) e nunca vai para o navegador.
/// </summary>
public class GeminiService(HttpClient http, IConfiguration config, ILogger<GeminiService> log)
{
    private static DateTime _ultimaChamada = DateTime.MinValue;
    private static readonly object Trava = new();

    public bool Configurado => !string.IsNullOrWhiteSpace(config["Gemini:ApiKey"]);

    public string Modelo
    {
        get
        {
            var m = (config["Gemini:Model"] ?? "gemini-3.5-flash").Trim();
            return m.StartsWith("models/", StringComparison.OrdinalIgnoreCase) ? m[7..] : m;
        }
    }

    public async Task<string> GerarAsync(string pedido, CancellationToken ct = default)
    {
        var chave = config["Gemini:ApiKey"];
        if (string.IsNullOrWhiteSpace(chave))
            throw new IaIndisponivelException("A IA ainda não foi configurada. Informe a chave do Google AI Studio em Gemini:ApiKey (veja o README).");

        // Evita estourar a cota gratuita com cliques repetidos.
        lock (Trava)
        {
            if (DateTime.UtcNow - _ultimaChamada < TimeSpan.FromSeconds(5))
                throw new RegraNegocioException("Aguarde alguns segundos antes de pedir outra análise.");
            _ultimaChamada = DateTime.UtcNow;
        }

        var corpo = JsonSerializer.Serialize(new
        {
            contents = new[] { new { role = "user", parts = new[] { new { text = pedido } } } },
            generationConfig = new { temperature = 0.3 }
        });

        using var req = new HttpRequestMessage(HttpMethod.Post,
            $"https://generativelanguage.googleapis.com/v1beta/models/{Uri.EscapeDataString(Modelo)}:generateContent");
        req.Headers.Add("x-goog-api-key", chave);
        req.Content = new StringContent(corpo, Encoding.UTF8, "application/json");

        HttpStatusCode status;
        string texto;
        try
        {
            using var res = await http.SendAsync(req, ct);
            status = res.StatusCode;
            texto = await res.Content.ReadAsStringAsync(ct);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            log.LogWarning(ex, "Falha de rede ao chamar o Gemini");
            throw new IaIndisponivelException("Não foi possível falar com o serviço de IA agora. Verifique a internet e tente de novo.");
        }

        if ((int)status < 200 || (int)status > 299)
        {
            log.LogWarning("Gemini respondeu {Status}: {Corpo}", (int)status, texto.Length > 500 ? texto[..500] : texto);
            throw new IaIndisponivelException(status switch
            {
                HttpStatusCode.TooManyRequests => "O limite de uso da IA foi atingido. Aguarde um pouco e tente de novo.",
                HttpStatusCode.NotFound => $"O modelo '{Modelo}' não foi encontrado. Confira o nome do modelo no Google AI Studio e ajuste Gemini:Model.",
                HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden => "A chave da IA foi recusada. Confira Gemini:ApiKey.",
                HttpStatusCode.BadRequest => "A IA recusou o pedido (chave inválida ou modelo incompatível). Confira Gemini:ApiKey e Gemini:Model.",
                _ => "O serviço de IA está indisponível no momento."
            });
        }

        try
        {
            using var doc = JsonDocument.Parse(texto);
            var sb = new StringBuilder();
            if (doc.RootElement.TryGetProperty("candidates", out var candidatos) && candidatos.ValueKind == JsonValueKind.Array
                && candidatos.GetArrayLength() > 0
                && candidatos[0].TryGetProperty("content", out var conteudo)
                && conteudo.TryGetProperty("parts", out var partes) && partes.ValueKind == JsonValueKind.Array)
            {
                foreach (var parte in partes.EnumerateArray())
                    if (parte.TryGetProperty("text", out var t) && t.ValueKind == JsonValueKind.String)
                        sb.Append(t.GetString());
            }

            var resposta = sb.ToString().Trim();
            if (resposta.Length == 0) throw new IaIndisponivelException("A IA não devolveu texto. Tente novamente.");

            // Limpa marcações de markdown que podem escapar (a tela mostra texto simples).
            resposta = resposta.Replace("**", "");
            resposta = Regex.Replace(resposta, @"^\*\s", "- ", RegexOptions.Multiline);
            return resposta;
        }
        catch (JsonException)
        {
            throw new IaIndisponivelException("Resposta inesperada da IA. Tente novamente.");
        }
    }
}
