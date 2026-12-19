using EstoqueApi.Data;
using EstoqueApi.Models;
using Microsoft.EntityFrameworkCore;

namespace EstoqueApi.Services;

/// <summary>Cria o administrador inicial e, opcionalmente, usuários e produtos de demonstração (com fotos).</summary>
public static class DbSeeder
{
    private const string FornecedorDemoCnpj = "11222333000181";

    private record ItemDemo(string Nome, string? Marca, string? Barras, string Interno, UnidadeMedida Unidade,
        decimal Custo, decimal Venda, decimal Ideal, decimal Saldo, string Categoria, string? Foto);

    private static readonly ItemDemo[] Catalogo =
    [
        new("Sal Refinado 1kg", "Mar Azul", "7890000000011", "0001", UnidadeMedida.Unidade, 2.20m, 3.50m, 30, 30, "Mercearia", "img/produtos/sal.webp"),
        new("Arroz Branco 5kg", "Grão Nobre", "7890000000028", "0002", UnidadeMedida.Unidade, 22.00m, 29.90m, 40, 40, "Mercearia", "img/produtos/arroz.png"),
        new("Feijão Carioca 1kg", "Grão Nobre", "7890000000035", "0003", UnidadeMedida.Unidade, 6.50m, 9.90m, 40, 40, "Mercearia", "img/produtos/feijao.webp"),
        new("Óleo de Soja 900ml", "Sol Dourado", "7890000000042", "0004", UnidadeMedida.Unidade, 5.80m, 8.49m, 24, 24, "Mercearia", "img/produtos/oleo-soja.webp"),
        new("Refrigerante Cola 2L", "Fizz", "7890000000059", "0005", UnidadeMedida.Unidade, 6.20m, 9.50m, 36, 36, "Bebidas", "img/produtos/refrigerante.webp"),
        new("Detergente 500ml", "Brilho", "7890000000066", "0006", UnidadeMedida.Unidade, 1.70m, 2.99m, 30, 30, "Limpeza", "img/produtos/detergente.webp"),
        new("Banana Prata (kg)", null, null, "0100", UnidadeMedida.Quilo, 3.50m, 6.90m, 20, 20, "Hortifruti", "img/produtos/banana-prata.webp"),
        new("Pão Francês (kg)", null, null, "0101", UnidadeMedida.Quilo, 9.00m, 16.90m, 15, 15, "Padaria", "img/produtos/pao-frances.webp"),
        new("Açúcar Refinado 1kg", "Gusmão Alimentos", "7890000000073", "0007", UnidadeMedida.Unidade, 3.10m, 4.99m, 40, 40, "Mercearia", "img/produtos/acucar.webp"),
        new("Farinha de Trigo 1kg", "Gusmão Alimentos", "7890000000080", "0008", UnidadeMedida.Unidade, 3.60m, 5.49m, 30, 30, "Mercearia", "img/produtos/farinha.webp"),
        new("Sabão em Pó 1kg", "Gusmão Alimentos", "7890000000097", "0009", UnidadeMedida.Unidade, 8.90m, 13.90m, 24, 24, "Limpeza", "img/produtos/sabao-em-po.webp"),
        new("Batata Inglesa (kg)", null, null, "0102", UnidadeMedida.Quilo, 3.20m, 5.99m, 40, 40, "Hortifruti", "img/produtos/batata.webp"),
        new("Laranja Pera (kg)", null, null, "0103", UnidadeMedida.Quilo, 2.80m, 4.99m, 30, 30, "Hortifruti", "img/produtos/laranja.webp"),
        new("Morango (kg)", null, null, "0104", UnidadeMedida.Quilo, 12.00m, 19.90m, 10, 10, "Hortifruti", "img/produtos/morango.webp"),
        new("Suco de Laranja 1L", "Gusmão Alimentos", null, "0105", UnidadeMedida.Unidade, 4.50m, 7.90m, 24, 24, "Bebidas", "img/produtos/suco.png"),
    ];

    public static async Task SeedAsync(AppDbContext db, AuthService auth, IConfiguration cfg)
    {
        var demo = cfg.GetValue("Seed:DadosDemo", false);

        if (!await db.Usuarios.AnyAsync())
        {
            db.Usuarios.Add(Novo(auth, cfg["Seed:AdminNome"] ?? "Administrador",
                cfg["Seed:AdminEmail"] ?? "admin@mercado.com", cfg["Seed:AdminSenha"] ?? "Admin@123", Perfil.Administrador));
            if (demo)
            {
                db.Usuarios.Add(Novo(auth, "Estoquista Demo", "estoquista@mercado.com", "Estoque@123", Perfil.Estoquista));
                db.Usuarios.Add(Novo(auth, "Caixa 01", "caixa@mercado.com", "Caixa@123", Perfil.OperadorCaixa));
            }
            await db.SaveChangesAsync();
        }

        if (demo)
        {
            // Mantém os logins de teste do README funcionando (cria se faltar; refaz a senha se estiver diferente).
            await GarantirUsuarioDemoAsync(db, auth, "Estoquista Demo", "estoquista@mercado.com", "Estoque@123", Perfil.Estoquista);
            await GarantirUsuarioDemoAsync(db, auth, "Caixa 01", "caixa@mercado.com", "Caixa@123", Perfil.OperadorCaixa);
            await GarantirCatalogoDemoAsync(db);
        }
    }

    /// <summary>
    /// Garante os produtos de demonstração: cria os que faltam (com a entrada inicial no estoque) e
    /// coloca a foto nos que já existem e ainda não têm. Não altera nada do que você já cadastrou.
    /// </summary>
    private static async Task GarantirCatalogoDemoAsync(AppDbContext db)
    {
        var admin = await db.Usuarios.Where(u => u.Perfil == Perfil.Administrador && u.Ativo).OrderBy(u => u.Id).FirstOrDefaultAsync();
        if (admin is null) return;

        var categorias = await db.Categorias.ToDictionaryAsync(c => c.Nome);
        foreach (var nome in Catalogo.Select(i => i.Categoria).Distinct())
        {
            if (categorias.ContainsKey(nome)) continue;
            var c = new Categoria { Nome = nome };
            db.Categorias.Add(c);
            categorias[nome] = c;
        }

        var fornecedor = await db.Fornecedores.FirstOrDefaultAsync(f => f.Cnpj == FornecedorDemoCnpj);
        if (fornecedor is null)
        {
            fornecedor = new Fornecedor
            {
                RazaoSocial = "Distribuidora Boa Compra Ltda", Cnpj = FornecedorDemoCnpj, Nome = "Carlos Menezes",
                Email = "vendas@boacompra.example", Telefone = "(71) 3000-0000", Endereco = "Av. Exemplo, 100 - Salvador/BA"
            };
            db.Fornecedores.Add(fornecedor);
        }

        var produtos = await db.Produtos.ToListAsync();
        foreach (var item in Catalogo)
        {
            var existente = produtos.FirstOrDefault(p => p.Nome == item.Nome);
            if (existente is not null)
            {
                if (existente.FotoUrl is null && item.Foto is not null) existente.FotoUrl = item.Foto;
                continue;
            }

            var codigoEmUso = produtos.Any(p => p.CodigoInterno == item.Interno
                                                || (item.Barras != null && p.CodigoBarras == item.Barras));
            if (codigoEmUso) continue;

            var novo = new Produto
            {
                Nome = item.Nome, Marca = item.Marca, CodigoBarras = item.Barras, CodigoInterno = item.Interno,
                UnidadeMedida = item.Unidade, PrecoCusto = item.Custo, PrecoVenda = item.Venda,
                EstoqueIdeal = item.Ideal, EstoqueMinimo = 5, Categoria = categorias[item.Categoria],
                Descricao = $"{item.Nome} (produto de demonstração)", FotoUrl = item.Foto
            };
            novo.Aumentar(item.Saldo);
            produtos.Add(novo);
            db.Produtos.Add(novo);
            db.Movimentacoes.Add(new Movimentacao
            {
                Produto = novo, Usuario = admin, Tipo = TipoMovimentacao.Entrada, Quantidade = item.Saldo,
                ValorUnitario = item.Custo, NotaFiscal = "NF-DEMO-0001", Fornecedor = fornecedor
            });
        }

        await db.SaveChangesAsync();
    }

    private static async Task GarantirUsuarioDemoAsync(AppDbContext db, AuthService auth, string nome, string email, string senha, Perfil perfil)
    {
        var u = await db.Usuarios.FirstOrDefaultAsync(x => x.Email == email);
        if (u is null) { db.Usuarios.Add(Novo(auth, nome, email, senha, perfil)); await db.SaveChangesAsync(); return; }
        u.Ativo = true; u.Perfil = perfil; u.SenhaHash = auth.GerarHash(u, senha);
        await db.SaveChangesAsync();
    }

    private static Usuario Novo(AuthService auth, string nome, string email, string senha, Perfil perfil)
    {
        var u = new Usuario { Nome = nome, Email = email.ToLowerInvariant(), Perfil = perfil };
        u.SenhaHash = auth.GerarHash(u, senha);
        return u;
    }
}
