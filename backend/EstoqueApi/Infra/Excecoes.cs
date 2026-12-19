namespace EstoqueApi.Models;

/// <summary>Violação de uma regra de negócio (retorna HTTP 422).</summary>
public class RegraNegocioException(string mensagem) : Exception(mensagem);

/// <summary>Registro não encontrado (retorna HTTP 404).</summary>
public class NaoEncontradoException(string mensagem) : Exception(mensagem);

/// <summary>Serviço de IA não configurado ou fora do ar (retorna HTTP 503).</summary>
public class IaIndisponivelException(string mensagem) : Exception(mensagem);
