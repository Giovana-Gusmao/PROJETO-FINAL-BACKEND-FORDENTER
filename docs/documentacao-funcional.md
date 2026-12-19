# Documentação funcional — Gusmão Estoque: controle de estoque com baixa automática no caixa

## 1 Objetivo do sistema

O sistema tem por objetivo controlar o estoque de pequenos e médios comércios (mercadinho de bairro, supermercado e loja de conveniência), substituindo controles feitos em cadernos e planilhas. A cada venda registrada no caixa, o estoque é atualizado automaticamente. O sistema identifica quando um produto está prestes a acabar e avisa o administrador e o estoquista, evitando a falta de mercadorias e perdas.

## 2 Perfis de usuário

| Perfil | O que pode fazer |
|---|---|
| Administrador | Ver painel financeiro e relatórios, gerenciar usuários, estornar movimentações, cancelar vendas, alterar preço de venda e acompanhar o estoque |
| Estoquista | Cadastrar produtos, categorias e fornecedores, registrar entradas de mercadoria e acompanhar alertas |
| Operador de caixa | Realizar vendas |

## 3 Regras de negócio

| Código | Regra |
|---|---|
| RN01 | Não é permitida saída maior que o estoque disponível. |
| RN02 | A quantidade de toda movimentação é positiva; produtos vendidos por unidade aceitam apenas números inteiros e produtos vendidos por peso aceitam até três casas decimais. |
| RN03 | O histórico de movimentações é imutável: não há edição nem exclusão. |
| RN04 | Erros são corrigidos somente por estorno, que cria uma nova movimentação de efeito contrário. Cada movimentação só pode ser estornada uma vez, e um estorno não pode ser estornado. |
| RN05 | A venda é "tudo ou nada": se um item não puder ser vendido, nenhuma parte da venda é gravada. |
| RN06 | Cada item vendido gera uma movimentação de saída vinculada à venda. |
| RN07 | O cancelamento de uma venda (somente Administrador) estorna todas as saídas dela. |
| RN08 | O preço de venda e o custo do produto ficam gravados em cada item vendido, preservando o valor original mesmo que o produto mude de preço depois. |
| RN09 | Em pagamento em dinheiro, o valor recebido não pode ser menor que o total; o sistema calcula o troco. |
| RN10 | Produto inativo não pode ser vendido nem receber entradas. |
| RN11 | O alerta de reposição é criado quando o estoque chega a 50% do estoque ideal; o alerta crítico é criado quando o estoque chega ao estoque mínimo (padrão de 5 unidades). |
| RN12 | O alerta só é criado no momento em que o estoque cruza o limite, evitando avisos repetidos. |
| RN13 | O alerta é encerrado automaticamente quando uma entrada de mercadoria recoloca o estoque acima do limite. |
| RN14 | Cada perfil só acessa as funções permitidas, e a verificação é feita na API, não apenas na interface. |
| RN15 | Usuários são desativados, nunca apagados, para preservar o histórico. Produtos, categorias e fornecedores também são apenas inativados. |
| RN16 | Somente o Administrador pode alterar o preço de venda de um produto já cadastrado. |
| RN17 | Toda entrada exige fornecedor e número da nota fiscal, e o custo informado passa a ser o custo atual do produto. |
| RN18 | O CPF do cliente na venda é opcional e, quando informado, deve ser válido. |
| RN19 | Se duas operações alterarem o mesmo produto ao mesmo tempo, apenas uma é aceita e a outra deve ser repetida, evitando saldo incorreto. |
| RN20 | A inteligência artificial é apenas apoio: ela não altera estoque, vendas nem alertas, e recebe somente nomes de produtos e números de estoque (nenhum dado de cliente ou de usuário). |

## 4 Funcionalidades principais

1. **Autenticação e perfis:** login com token e controle de acesso por perfil.
2. **Cadastros:** produtos (por unidade ou por peso, com marca, descrição, foto, código de barras e código interno para itens sem código de barras), categorias, fornecedores e usuários.
3. **Entrada de mercadoria:** registro por produto, com fornecedor, nota fiscal e custo.
4. **Caixa:** leitura de código de barras ou código interno, busca por nome, alteração e remoção de itens antes de finalizar, forma de pagamento, cálculo de troco, CPF opcional e comprovante.
5. **Baixa automática de estoque:** cada venda finalizada reduz o saldo dos produtos vendidos.
6. **Alertas de estoque:** reposição (50% do ideal) e crítico (estoque mínimo), com sugestão de quanto comprar, exibidos para Administrador e Estoquista com atualização automática.
7. **Movimentações e estorno:** consulta do histórico e correções por estorno.
8. **Cancelamento de venda:** devolve os itens ao estoque.
9. **Acessibilidade:** modo claro e escuro, ajuste do tamanho da letra, leitura da página em voz alta, entrada por voz nos campos de busca, aviso sonoro de alertas e layout responsivo.
10. **Apoio por IA:** análise de reposição com o Google Gemini, que organiza e explica os números calculados pelo sistema.
11. **Painel e relatórios:** vendas do dia, faturamento, lucro, despesas com compras, produtos em alerta, mais e menos vendidos, vendas por período e movimentações, com opção de imprimir ou salvar em PDF.

## 5 Fora do escopo desta versão

Emissão de documento fiscal, integração com meios de pagamento, envio de alertas por e-mail, inventário, abertura e fechamento de caixa, desconto com autorização, histórico de preços, múltiplos fornecedores por produto, validade e lote.
