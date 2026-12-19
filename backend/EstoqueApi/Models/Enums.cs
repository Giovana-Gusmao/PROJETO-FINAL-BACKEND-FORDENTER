namespace EstoqueApi.Models;

public enum Perfil { Administrador, Estoquista, OperadorCaixa }
public enum UnidadeMedida { Unidade, Quilo }
public enum TipoMovimentacao { Entrada, Saida, EstornoEntrada, EstornoSaida }
public enum FormaPagamento { Dinheiro, Cartao, Pix }
public enum StatusVenda { Finalizada, Cancelada }
public enum TipoAlerta { Reposicao, Critico }
public enum StatusAlerta { Aberto, Resolvido }
