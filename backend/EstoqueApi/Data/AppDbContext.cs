using EstoqueApi.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace EstoqueApi.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Categoria> Categorias => Set<Categoria>();
    public DbSet<Fornecedor> Fornecedores => Set<Fornecedor>();
    public DbSet<Produto> Produtos => Set<Produto>();
    public DbSet<Movimentacao> Movimentacoes => Set<Movimentacao>();
    public DbSet<Venda> Vendas => Set<Venda>();
    public DbSet<ItemVenda> ItensVenda => Set<ItemVenda>();
    public DbSet<Alerta> Alertas => Set<Alerta>();
    public DbSet<TransacaoPagamento> TransacoesPagamento => Set<TransacaoPagamento>();

    // O MySQL devolve datas sem "Kind". Marcamos como UTC para o JSON sair com "Z" e o navegador converter certo.
    protected override void ConfigureConventions(ModelConfigurationBuilder builder)
    {
        builder.Properties<DateTime>().HaveConversion<UtcConverter>();
        builder.Properties<DateTime?>().HaveConversion<UtcNullableConverter>();
    }

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.Entity<TransacaoPagamento>(e =>
        {
            e.Property(x => x.Metodo).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Valor).HasPrecision(12, 2);
            e.Property(x => x.Mensagem).HasMaxLength(200);
            e.Property(x => x.CodigoPixCopiaECola).HasMaxLength(400);
            e.Property(x => x.FinalCartao).HasMaxLength(4);
        });
        mb.Entity<Usuario>(e =>
        {
            e.Property(x => x.Nome).HasMaxLength(120).IsRequired();
            e.Property(x => x.Email).HasMaxLength(150).IsRequired();
            e.Property(x => x.SenhaHash).HasMaxLength(500).IsRequired();
            e.Property(x => x.Perfil).HasConversion<string>().HasMaxLength(30);
            e.HasIndex(x => x.Email).IsUnique();
        });

        mb.Entity<Categoria>(e =>
        {
            e.Property(x => x.Nome).HasMaxLength(80).IsRequired();
            e.HasIndex(x => x.Nome).IsUnique();
        });

        mb.Entity<Fornecedor>(e =>
        {
            e.Property(x => x.RazaoSocial).HasMaxLength(150).IsRequired();
            e.Property(x => x.Cnpj).HasMaxLength(14).IsRequired();
            e.Property(x => x.Nome).HasMaxLength(120).IsRequired();
            e.Property(x => x.Email).HasMaxLength(150);
            e.Property(x => x.Telefone).HasMaxLength(20);
            e.Property(x => x.Endereco).HasMaxLength(250);
            e.HasIndex(x => x.Cnpj).IsUnique();
        });

        mb.Entity<Produto>(e =>
        {
            e.Property(x => x.Nome).HasMaxLength(150).IsRequired();
            e.Property(x => x.Marca).HasMaxLength(80);
            e.Property(x => x.Descricao).HasMaxLength(500);
            e.Property(x => x.FotoUrl).HasMaxLength(500);
            e.Property(x => x.CodigoBarras).HasMaxLength(20);
            e.Property(x => x.CodigoInterno).HasMaxLength(20).IsRequired();
            e.Property(x => x.UnidadeMedida).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.PrecoCusto).HasPrecision(12, 2);
            e.Property(x => x.PrecoVenda).HasPrecision(12, 2);
            e.Property(x => x.EstoqueAtual).HasPrecision(12, 3);
            e.Property(x => x.EstoqueIdeal).HasPrecision(12, 3);
            e.Property(x => x.EstoqueMinimo).HasPrecision(12, 3);
            e.Property(x => x.Versao).IsConcurrencyToken();
            e.Ignore(x => x.PontoReposicao);
            e.Ignore(x => x.SituacaoEstoque);
            e.HasIndex(x => x.CodigoBarras).IsUnique();
            e.HasIndex(x => x.CodigoInterno).IsUnique();
            e.HasOne(x => x.Categoria).WithMany().HasForeignKey(x => x.CategoriaId).OnDelete(DeleteBehavior.Restrict);
        });

        mb.Entity<Movimentacao>(e =>
        {
            e.Property(x => x.Tipo).HasConversion<string>().HasMaxLength(30);
            e.Property(x => x.Quantidade).HasPrecision(12, 3);
            e.Property(x => x.ValorUnitario).HasPrecision(12, 2);
            e.Property(x => x.NotaFiscal).HasMaxLength(60);
            // RN04: uma movimentação só pode ser estornada uma vez (índice único no vínculo com a origem).
            e.HasIndex(x => x.MovimentacaoOrigemId).IsUnique();
            e.HasIndex(x => x.DataHora);
            e.HasOne(x => x.Produto).WithMany().HasForeignKey(x => x.ProdutoId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Usuario).WithMany().HasForeignKey(x => x.UsuarioId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Fornecedor).WithMany().HasForeignKey(x => x.FornecedorId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Venda).WithMany().HasForeignKey(x => x.VendaId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Movimentacao>().WithMany().HasForeignKey(x => x.MovimentacaoOrigemId).OnDelete(DeleteBehavior.Restrict);
        });

        mb.Entity<Venda>(e =>
        {
            e.Property(x => x.ValorTotal).HasPrecision(12, 2);
            e.Property(x => x.ValorRecebido).HasPrecision(12, 2);
            e.Property(x => x.Troco).HasPrecision(12, 2);
            e.Property(x => x.CpfCliente).HasMaxLength(11);
            e.Property(x => x.FormaPagamento).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.HasIndex(x => x.DataHora);
            e.HasOne(x => x.Usuario).WithMany().HasForeignKey(x => x.UsuarioId).OnDelete(DeleteBehavior.Restrict);
            e.HasMany(x => x.Itens).WithOne(i => i.Venda).HasForeignKey(i => i.VendaId).OnDelete(DeleteBehavior.Cascade);
        });

        mb.Entity<ItemVenda>(e =>
        {
            e.Property(x => x.Quantidade).HasPrecision(12, 3);
            e.Property(x => x.PrecoUnitario).HasPrecision(12, 2);
            e.Property(x => x.CustoUnitario).HasPrecision(12, 2);
            e.HasOne(x => x.Produto).WithMany().HasForeignKey(x => x.ProdutoId).OnDelete(DeleteBehavior.Restrict);
        });

        mb.Entity<Alerta>(e =>
        {
            e.Property(x => x.Tipo).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.EstoqueNoMomento).HasPrecision(12, 3);
            e.HasIndex(x => new { x.ProdutoId, x.Status });
            e.HasOne(x => x.Produto).WithMany().HasForeignKey(x => x.ProdutoId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}

public class UtcConverter() : ValueConverter<DateTime, DateTime>(
    v => v, v => DateTime.SpecifyKind(v, DateTimeKind.Utc));

public class UtcNullableConverter() : ValueConverter<DateTime?, DateTime?>(
    v => v, v => v.HasValue ? DateTime.SpecifyKind(v.Value, DateTimeKind.Utc) : v);
