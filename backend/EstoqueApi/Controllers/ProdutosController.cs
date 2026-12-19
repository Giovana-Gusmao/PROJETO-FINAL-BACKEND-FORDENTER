using EstoqueApi.Data;
using EstoqueApi.Dtos;
using EstoqueApi.Infra;
using EstoqueApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Controllers;

[ApiController]
[Route("api/produtos")]
[Authorize]
public class ProdutosController(AppDbContext db) : ControllerBase
{
    /// <summary>Lista produtos com filtros por texto (nome, marca ou código) e categoria.</summary>
    [HttpGet]
    public async Task<List<ProdutoResponse>> Listar([FromQuery] string? busca, [FromQuery] int? categoriaId, [FromQuery] bool incluirInativos = false)
    {
        var q = db.Produtos.Include(p => p.Categoria).AsQueryable();
        if (!incluirInativos) q = q.Where(p => p.Ativo);
        if (categoriaId.HasValue) q = q.Where(p => p.CategoriaId == categoriaId);
        if (!string.IsNullOrWhiteSpace(busca))
        {
            var b = busca.Trim();
            q = q.Where(p => p.Nome.Contains(b) || (p.Marca != null && p.Marca.Contains(b))
                             || p.CodigoInterno == b || p.CodigoBarras == b);
        }
        return (await q.OrderBy(p => p.Nome).ToListAsync()).Select(p => p.ToResponse()).ToList();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProdutoResponse>> Obter(int id)
    {
        var p = await db.Produtos.Include(x => x.Categoria).FirstOrDefaultAsync(x => x.Id == id)
            ?? throw new NaoEncontradoException("Produto não encontrado.");
        return p.ToResponse();
    }

    /// <summary>Busca exata para o caixa: código de barras ou código interno (produtos sem código de barras).</summary>
    [HttpGet("codigo/{codigo}")]
    public async Task<ActionResult<ProdutoResponse>> PorCodigo(string codigo)
    {
        var c = codigo.Trim();
        var p = await db.Produtos.Include(x => x.Categoria)
            .FirstOrDefaultAsync(x => x.Ativo && (x.CodigoBarras == c || x.CodigoInterno == c))
            ?? throw new NaoEncontradoException("Nenhum produto ativo com este código.");
        return p.ToResponse();
    }

    [HttpPost, Authorize(Roles = Papeis.AdminOuEstoquista)]
    public async Task<ActionResult<ProdutoResponse>> Criar(ProdutoRequest r)
    {
        await ValidarAsync(r, null);
        var p = new Produto();
        Copiar(p, r);
        p.CodigoInterno = string.IsNullOrWhiteSpace(r.CodigoInterno) ? Guid.NewGuid().ToString("N")[..12] : r.CodigoInterno.Trim();
        if (r.EstoqueInicial > 0) p.Aumentar(r.EstoqueInicial);
        db.Produtos.Add(p);
        if (r.EstoqueInicial > 0)
            db.Movimentacoes.Add(new Movimentacao { Produto = p, UsuarioId = User.Id(), Tipo = TipoMovimentacao.Entrada, Quantidade = r.EstoqueInicial, ValorUnitario = r.PrecoCusto, NotaFiscal = "Estoque inicial (cadastro)" });
        await db.SaveChangesAsync();

        if (string.IsNullOrWhiteSpace(r.CodigoInterno)) // gera um código curto a partir do Id
        {
            p.CodigoInterno = p.Id.ToString("D4");
            await db.SaveChangesAsync();
        }
        await db.Entry(p).Reference(x => x.Categoria).LoadAsync();
        return CreatedAtAction(nameof(Obter), new { id = p.Id }, p.ToResponse());
    }

    [HttpPut("{id:int}"), Authorize(Roles = Papeis.AdminOuEstoquista)]
    public async Task<ActionResult<ProdutoResponse>> Atualizar(int id, ProdutoRequest r)
    {
        var p = await db.Produtos.FindAsync(id) ?? throw new NaoEncontradoException("Produto não encontrado.");

        // Só o Administrador altera o preço de venda de um produto já cadastrado.
        if (r.PrecoVenda != p.PrecoVenda && !User.IsInRole(Papeis.Administrador))
            return StatusCode(StatusCodes.Status403Forbidden,
                new { status = 403, mensagem = "Somente o Administrador pode alterar o preço de venda." });

        await ValidarAsync(r, id);
        Copiar(p, r);
        if (!string.IsNullOrWhiteSpace(r.CodigoInterno)) p.CodigoInterno = r.CodigoInterno.Trim();
        await db.SaveChangesAsync();
        await db.Entry(p).Reference(x => x.Categoria).LoadAsync();
        return p.ToResponse();
    }

    [HttpDelete("{id:int}"), Authorize(Roles = Papeis.Administrador)]
    public async Task<IActionResult> Inativar(int id)
    {
        var p = await db.Produtos.FindAsync(id) ?? throw new NaoEncontradoException("Produto não encontrado.");
        p.Ativo = false;
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>Histórico de movimentações de um produto.</summary>
    [HttpGet("{id:int}/movimentacoes"), Authorize(Roles = Papeis.AdminOuEstoquista)]
    public async Task<List<MovimentacaoResponse>> Historico(int id) =>
                await MovimentacoesController.Projetar(db,
            db.Movimentacoes.Where(m => m.ProdutoId == id).OrderByDescending(m => m.DataHora).Take(200)).ToListAsync();

    private async Task ValidarAsync(ProdutoRequest r, int? idAtual)
    {
        var categoria = await db.Categorias.FindAsync(r.CategoriaId) ?? throw new RegraNegocioException("Categoria inválida.");
        if (!categoria.Ativo) throw new RegraNegocioException("A categoria selecionada está inativa.");

        if (!string.IsNullOrWhiteSpace(r.CodigoBarras))
        {
            var cb = r.CodigoBarras.Trim();
            if (await db.Produtos.AnyAsync(p => p.CodigoBarras == cb && p.Id != idAtual))
                throw new RegraNegocioException("Já existe um produto com este código de barras.");
        }
        if (!string.IsNullOrWhiteSpace(r.CodigoInterno))
        {
            var ci = r.CodigoInterno.Trim();
            if (await db.Produtos.AnyAsync(p => p.CodigoInterno == ci && p.Id != idAtual))
                throw new RegraNegocioException("Já existe um produto com este código interno.");
        }
    }

    private static void Copiar(Produto p, ProdutoRequest r)
    {
        p.Nome = r.Nome.Trim();
        p.Marca = string.IsNullOrWhiteSpace(r.Marca) ? null : r.Marca.Trim();
        p.Descricao = string.IsNullOrWhiteSpace(r.Descricao) ? null : r.Descricao.Trim();
        p.FotoUrl = string.IsNullOrWhiteSpace(r.FotoUrl) ? null : r.FotoUrl.Trim();
        p.CodigoBarras = string.IsNullOrWhiteSpace(r.CodigoBarras) ? null : r.CodigoBarras.Trim();
        p.UnidadeMedida = r.UnidadeMedida;
        p.PrecoCusto = r.PrecoCusto;
        p.PrecoVenda = r.PrecoVenda;
        p.EstoqueIdeal = r.EstoqueIdeal;
        p.EstoqueMinimo = r.EstoqueMinimo;
        p.CategoriaId = r.CategoriaId;
        p.Ativo = r.Ativo;
    }
}
