using EstoqueApi.Data;
using EstoqueApi.Models;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Services;

/// <summary>
/// Concentra as regras de movimentação de estoque (RN01 a RN04, RN10 a RN13).
/// Nenhum método daqui chama SaveChanges sozinho quando é usado por outro serviço:
/// quem orquestra (ex.: venda) grava tudo de uma vez, em uma única transação.
/// </summary>
public class EstoqueService(AppDbContext db)
{
    public static decimal ValidarQuantidade(Produto p, decimal quantidade)
    {
        quantidade = Math.Round(quantidade, 3);
        if (quantidade <= 0) throw new RegraNegocioException("A quantidade deve ser maior que zero.");
        if (p.UnidadeMedida == UnidadeMedida.Unidade && quantidade != decimal.Truncate(quantidade))
            throw new RegraNegocioException($"'{p.Nome}' é vendido por unidade: a quantidade deve ser um número inteiro.");
        return quantidade;
    }

    /// <summary>Altera o saldo do produto e atualiza os alertas (sem gravar no banco).</summary>
    public async Task AplicarAsync(Produto p, TipoMovimentacao tipo, decimal quantidade)
    {
        var anterior = p.EstoqueAtual;
        if (tipo is TipoMovimentacao.Entrada or TipoMovimentacao.EstornoSaida) p.Aumentar(quantidade);
        else p.Diminuir(quantidade); // RN01: lança exceção se não houver estoque suficiente
        await AtualizarAlertasAsync(p, anterior);
    }

    // RN11 a RN13: alerta só nasce quando o estoque CRUZA o limite e fecha sozinho quando volta a ficar acima dele.
    private async Task AtualizarAlertasAsync(Produto p, decimal anterior)
    {
        var atual = p.EstoqueAtual;
        var abertos = await db.Alertas
            .Where(a => a.ProdutoId == p.Id && a.Status == StatusAlerta.Aberto)
            .ToListAsync();

        foreach (var a in abertos)
        {
            var limite = a.Tipo == TipoAlerta.Critico ? p.EstoqueMinimo : p.PontoReposicao;
            if (atual > limite)
            {
                a.Status = StatusAlerta.Resolvido;
                a.DataResolucao = DateTime.UtcNow;
            }
        }

        if (p.EstoqueIdeal > 0) CriarSeCruzou(TipoAlerta.Reposicao, p.PontoReposicao);
        CriarSeCruzou(TipoAlerta.Critico, p.EstoqueMinimo);

        void CriarSeCruzou(TipoAlerta tipo, decimal limite)
        {
            var jaAberto = abertos.Any(a => a.Tipo == tipo && a.Status == StatusAlerta.Aberto);
            if (anterior > limite && atual <= limite && !jaAberto)
                db.Alertas.Add(new Alerta { Produto = p, Tipo = tipo, EstoqueNoMomento = atual });
        }
    }

    public async Task<Movimentacao> RegistrarEntradaAsync(Dtos.EntradaRequest r, int usuarioId)
    {
        var p = await db.Produtos.FindAsync(r.ProdutoId) ?? throw new NaoEncontradoException("Produto não encontrado.");
        if (!p.Ativo) throw new RegraNegocioException("Produto inativo não pode receber entradas.");

        var fornecedor = await db.Fornecedores.FindAsync(r.FornecedorId)
            ?? throw new NaoEncontradoException("Fornecedor não encontrado.");
        if (!fornecedor.Ativo) throw new RegraNegocioException("Fornecedor inativo.");

        var qtd = ValidarQuantidade(p, r.Quantidade);
        await AplicarAsync(p, TipoMovimentacao.Entrada, qtd);
        p.PrecoCusto = Math.Round(r.ValorUnitario, 2); // custo do produto = custo da última entrada

        var mov = new Movimentacao
        {
            ProdutoId = p.Id,
            UsuarioId = usuarioId,
            Tipo = TipoMovimentacao.Entrada,
            Quantidade = qtd,
            ValorUnitario = p.PrecoCusto,
            NotaFiscal = r.NotaFiscal.Trim(),
            FornecedorId = fornecedor.Id
        };
        db.Movimentacoes.Add(mov);
        await db.SaveChangesAsync();
        return mov;
    }

    /// <summary>Cria o estorno de uma movimentação, sem gravar (quem chama decide quando fazer SaveChanges).</summary>
    public async Task<Movimentacao> PrepararEstornoAsync(Movimentacao original, int usuarioId, bool viaCancelamentoDeVenda)
    {
        if (original.Tipo is TipoMovimentacao.EstornoEntrada or TipoMovimentacao.EstornoSaida)
            throw new RegraNegocioException("Um estorno não pode ser estornado.");
        if (original.VendaId != null && !viaCancelamentoDeVenda)
            throw new RegraNegocioException("Movimentações de venda só podem ser desfeitas cancelando a venda.");
        if (await db.Movimentacoes.AnyAsync(m => m.MovimentacaoOrigemId == original.Id))
            throw new RegraNegocioException("Esta movimentação já foi estornada.");

        var p = await db.Produtos.FindAsync(original.ProdutoId) ?? throw new NaoEncontradoException("Produto não encontrado.");
        var tipo = original.Tipo == TipoMovimentacao.Entrada ? TipoMovimentacao.EstornoEntrada : TipoMovimentacao.EstornoSaida;
        await AplicarAsync(p, tipo, original.Quantidade);

        var estorno = new Movimentacao
        {
            ProdutoId = p.Id,
            UsuarioId = usuarioId,
            Tipo = tipo,
            Quantidade = original.Quantidade,
            ValorUnitario = original.ValorUnitario,
            NotaFiscal = original.NotaFiscal,
            FornecedorId = original.FornecedorId,
            VendaId = original.VendaId,
            MovimentacaoOrigemId = original.Id
        };
        db.Movimentacoes.Add(estorno);
        return estorno;
    }

    public async Task<Movimentacao> EstornarAsync(int movimentacaoId, int usuarioId)
    {
        var original = await db.Movimentacoes.FindAsync(movimentacaoId)
            ?? throw new NaoEncontradoException("Movimentação não encontrada.");
        var estorno = await PrepararEstornoAsync(original, usuarioId, viaCancelamentoDeVenda: false);
        await db.SaveChangesAsync();
        return estorno;
    }
}
