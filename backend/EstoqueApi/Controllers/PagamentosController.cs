using EstoqueApi.Infra;
using EstoqueApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EstoqueApi.Controllers;

/// <summary>Simulador de pagamentos (cartão e Pix). Exclusivo do perfil Caixa.</summary>
[ApiController]
[Route("api/pagamentos")]
[Authorize(Roles = Papeis.OperadorCaixa)]
public class PagamentosController(PagamentoMockService pagamentos) : ControllerBase
{
    /// <summary>Cartão de crédito ou débito: espera 2 s; final 0000 = saldo insuficiente, 1111 = cartão inválido.</summary>
    [HttpPost("cartao")]
    public Task<PagamentoResponse> Cartao(PagamentoCartaoRequest r, CancellationToken ct) => pagamentos.PagarCartaoAsync(r, User.Id(), ct);

    /// <summary>Gera a cobrança Pix (status Pendente) com o código "copia e cola" fictício.</summary>
    [HttpPost("pix")]
    public Task<PagamentoResponse> GerarPix(PagamentoPixRequest r, CancellationToken ct) => pagamentos.GerarPixAsync(r.Venda, User.Id(), ct);

    /// <summary>Simula o aviso do banco: aprova o Pix e finaliza a venda.</summary>
    [HttpPost("pix/confirmar/{transacaoId:int}")]
    public Task<PagamentoResponse> ConfirmarPix(int transacaoId, CancellationToken ct) => pagamentos.ConfirmarPixAsync(transacaoId, User.Id(), ct);

    [HttpGet("{transacaoId:int}")]
    public Task<PagamentoResponse> Obter(int transacaoId, CancellationToken ct) => pagamentos.ObterAsync(transacaoId, User.Id(), ct);
}
