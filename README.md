# Gusmão Estoque — controle de estoque com baixa automática no caixa e alertas de reposição

## Descrição do projeto

Sistema web para mercadinhos, supermercados e lojas de conveniência. O caixa registra as vendas e o **estoque é atualizado automaticamente** a cada item vendido. Quando um produto chega à **metade do estoque ideal** (alerta de reposição) ou ao **estoque mínimo** (alerta crítico), o sistema avisa o administrador e o estoquista, informando quanto comprar para voltar ao ideal.

O projeto tem duas partes:

| Pasta | Conteúdo |
|---|---|
| `backend/EstoqueApi` | API REST em ASP.NET Core (.NET 10) com MySQL |
| `frontend` | Aplicação web em Angular 21 que consome a API |
| `docs` | Documentação funcional |

**Perfis de usuário**

- **Administrador:** painel financeiro, relatórios, usuários, estornos, cancelamento de venda, alteração de preço de venda e exclusão de produtos.
- **Estoquista:** cadastra produtos, categorias e fornecedores, registra entradas de mercadoria e acompanha alertas.
- **Operador de caixa:** realiza vendas em dinheiro, cartão (crédito e débito) e Pix, pelo simulador de pagamentos.

## Tecnologias utilizadas

| Item | Tecnologia |
|---|---|
| Linguagem | C# (backend) e TypeScript (frontend) |
| Framework | ASP.NET Core Web API (.NET 10) e Angular 21 |
| Acesso a dados | Entity Framework Core 10 |
| Banco de dados | MySQL |
| Segurança | Autenticação por token JWT, senhas com hash PBKDF2 (`PasswordHasher`), autorização por perfil (roles), CORS configurável, segredos por variáveis de ambiente |
| Documentação da API | OpenAPI + Swagger UI (`/swagger.html`) |
| Monitoramento | Endpoint `/health` (verifica a conexão com o banco), logs do ASP.NET Core e middleware global de tratamento de erros |
| Acessibilidade | Modo claro/escuro, tamanho da letra ajustável (100% a 150%), leitura da página em voz alta e entrada por voz (Web Speech API do navegador), aviso sonoro de alertas, navegação por teclado e layout responsivo |
| Inteligência artificial | Google Gemini (API do Google AI Studio), chamada somente pelo backend, apenas como apoio à decisão de compra |
| Versionamento | Git e GitHub |

## Instruções de execução

### Pré-requisitos

- .NET SDK 10
- MySQL 8 em execução (o MySQL Workbench é só a ferramenta visual)
- Node.js (versão compatível com o Angular 21) e npm

### 1. Banco de dados

Crie um banco vazio no MySQL:

```sql
CREATE DATABASE estoque_vendas CHARACTER SET utf8mb4;
```

### 2. Backend

```bash
cd backend/EstoqueApi
```

1. Abra `appsettings.Development.json` e coloque seu usuário e senha do MySQL na `ConnectionStrings:Default`.
2. (Opcional, recomendado) Gere as migrations. Sem elas, a API cria as tabelas automaticamente na primeira execução:
   ```bash
   dotnet tool install --global dotnet-ef
   dotnet ef migrations add Inicial
   ```
3. Execute:
   ```bash
   dotnet run
   ```
4. A API sobe em `http://localhost:5080`. Abra `http://localhost:5080/swagger.html`.

Na primeira execução o sistema cria o administrador e dados de demonstração:

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | admin@mercado.com | Admin@123 |
| Estoquista | estoquista@mercado.com | Estoque@123 |
| Operador de caixa | caixa@mercado.com | Caixa@123 |

> Troque essas senhas em qualquer ambiente real.

> Com `Seed:DadosDemo` ligado (modo demonstração), os logins do estoquista e do operador de caixa são recriados com as senhas acima toda vez que a API inicia. Se você trocar uma dessas senhas em **Usuários**, ela volta ao padrão na próxima inicialização.

**Testando no Swagger:** faça `POST /api/auth/login`, copie o valor de `token` da resposta, cole na barra "Token JWT" no topo da página e clique em "Usar token".

### 3. Frontend

```bash
cd frontend
npm install
npx ng serve
```

Acesse `http://localhost:4200`. A URL da API de desenvolvimento está em `src/environments/environment.development.ts`.

### Ambientes e variáveis de ambiente

A API lê `appsettings.json` + `appsettings.{ASPNETCORE_ENVIRONMENT}.json` (`Development`, `Staging`, `Production`) e permite sobrescrever qualquer valor por variável de ambiente (`__` no lugar de `:`). **Em homologação e produção, não grave segredos no repositório.**

| Variável | Para que serve |
|---|---|
| `ASPNETCORE_ENVIRONMENT` | `Development`, `Staging` ou `Production` |
| `ConnectionStrings__Default` | Connection string do MySQL |
| `Jwt__Key` | Chave secreta do JWT (mínimo 32 caracteres) |
| `Cors__Origins__0` | URL do frontend permitida (ex.: `https://meu-front.exemplo`) |
| `Seed__AdminSenha` | Senha do administrador criado na primeira execução |
| `Seed__DadosDemo` | `true` cria produtos e usuários de demonstração |

### Publicação (deploy)

- **API:** inclui um `Dockerfile` (`backend/EstoqueApi/Dockerfile`). Publique em uma plataforma de nuvem que aceite .NET ou Docker, com um MySQL acessível, e configure as variáveis acima. A conferência da saúde é feita em `/health`.
- **Frontend:** edite `src/environments/environment.ts` com a URL pública da API, rode `npx ng build` e publique o conteúdo de `dist/frontend/browser` em uma hospedagem de arquivos estáticos. O arquivo `public/_redirects` já traz a regra de fallback de rotas usada por algumas plataformas; em outras, é preciso configurar o redirecionamento de todas as rotas para o `index.html`.
- Depois de publicar o frontend, informe a URL dele em `Cors__Origins__0` na API.

**Links publicados:** _(preencher com as URLs da API, do Swagger e do frontend)_

## Inteligência artificial (Google Gemini) — opcional

A contagem do estoque, a baixa automática a cada venda e os alertas são feitos pelo próprio sistema, com regras fixas (RN01 a RN13). A IA entra só como **apoio**: na tela **Alertas de estoque**, o botão **Analisar estoque com IA** envia ao Gemini apenas nomes de produtos e números de estoque e recebe uma sugestão de ordem de compra. Nenhum dado de cliente ou de usuário é enviado.

1. Crie uma chave no Google AI Studio (aistudio.google.com) e copie o nome do modelo que aparece lá.
2. Guarde a chave fora do código, na pasta `backend/EstoqueApi`:
   ```
   dotnet user-secrets set "Gemini:ApiKey" "COLE_A_CHAVE_AQUI"
   dotnet user-secrets set "Gemini:Model" "NOME_DO_MODELO"
   ```
   Em produção, use as variáveis de ambiente `Gemini__ApiKey` e `Gemini__Model`. O padrão do projeto é `gemini-3.5-flash`, mas os nomes de modelos mudam com frequência: confira o atual no AI Studio.
3. Reinicie a API. Sem chave configurada, o resto do sistema funciona normalmente e a tela mostra uma mensagem explicando o que falta.

> Nunca coloque a chave no `appsettings.json` nem no frontend. Os limites e os termos de uso do plano gratuito mudam: consulte a documentação do Google.

## Simulador de pagamentos (cartão e Pix)

O caixa tem um **simulador de pagamentos próprio**, 100% local. Ele **não usa banco, operadora, gateway nem Pix de verdade**, e nenhum dinheiro ou dado sensível trafega. Serve para demonstrar como o backend trata um pagamento de ponta a ponta. O código está em `PagamentoMockService`, exposto por `PagamentosController` (somente perfil **Operador de caixa**).

**Regra principal:** a venda só é criada e o estoque só baixa **depois da aprovação**. Se o pagamento for recusado, nenhuma venda é criada e o estoque não muda.

No caixa, a forma **Dinheiro** finaliza a venda direto. **Cartão** e **Pix** abrem a tela de pagamento.

### Cartão de crédito e débito

1. O frontend envia ao backend os dados do cartão e os itens da venda (`POST /api/pagamentos/cartao`).
2. O backend **recalcula o total** pelos preços do banco de dados (não confia no valor enviado pelo navegador) e grava a transação como `Pendente`.
3. Espera **2 segundos**, para imitar a demora da operadora.
4. O resultado depende dos **4 últimos números** do cartão:

| Final do cartão | Resultado |
|---|---|
| `0000` | Recusado: "Saldo insuficiente." |
| `1111` | Recusado: "Cartão inválido." |
| Qualquer outro | **Aprovado**: a venda é finalizada e o estoque baixa |

Exemplos para a demonstração: `4242 4242 4242 4242` (aprovado), `4242 4242 4242 0000` (saldo insuficiente) e `4242 4242 4242 1111` (cartão inválido). Use qualquer validade futura e qualquer CVV de 3 números. No crédito há parcelamento de 1 a 12 vezes.

**Segurança:** o sistema guarda apenas os **4 últimos dígitos** do cartão. O número completo e o CVV **nunca são gravados**.

### Pix

1. **Gerar Pix** (`POST /api/pagamentos/pix`): grava a transação como `Pendente` e devolve um código "Pix Copia e Cola" fictício, com um QR Code ilustrativo. Neste momento a venda ainda não existe e o estoque não muda.
2. O Pix não tem botão "Pagar". No mundo real, o cliente pagaria no aplicativo do banco. No simulador, o botão **Simular pagamento no app do banco** faz esse papel.
3. **Confirmar** (`POST /api/pagamentos/pix/confirmar/{transacaoId}`): o backend muda a transação para `Aprovado`, finaliza a venda e baixa o estoque. Num sistema real, esse aviso viria do banco por um *webhook*.

### Onde ficam os dados

Cada tentativa fica gravada na tabela `TransacoesPagamento` do MySQL, com método (`Credito`, `Debito` ou `Pix`), valor, status (`Pendente`, `Aprovado` ou `Recusado`), mensagem, número da venda e, no cartão, os 4 últimos dígitos. A tabela é criada automaticamente quando a API sobe (`CREATE TABLE IF NOT EXISTS`), sem migrations e sem apagar dados existentes.

### Em um sistema real

Bastaria trocar o `PagamentoMockService` por um serviço que chame um gateway de pagamento. Os endpoints, os status e a regra "só finaliza a venda depois de aprovar" continuam os mesmos.

## Acessibilidade e imagens

- A barra no topo de todas as telas (inclusive o login) controla o tema claro/escuro, o tamanho da letra, a leitura em voz alta e o aviso sonoro. As escolhas ficam salvas no navegador.
- O microfone ao lado dos campos de busca (caixa e produtos) permite falar o nome do produto. Essa função depende do navegador (funciona no Chrome e no Edge, precisa de internet e da permissão do microfone).
- As imagens ficam em `frontend/public/img` (logos, ícone e `produtos/`). Na tela de produto dá para escolher uma imagem da biblioteca ou informar outro endereço.
- Os produtos de demonstração (com fotos) são criados ou completados na inicialização da API quando `Seed:DadosDemo` está `true`. Isso não altera produtos que você já cadastrou.

## Endpoints da API

Todos (exceto login e health) exigem o cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Descrição | Perfis |
|---|---|---|---|
| POST | `/api/auth/login` | Autentica e devolve o JWT | Público |
| GET | `/api/auth/me` | Dados do usuário logado | Todos |
| GET | `/api/usuarios` | Lista usuários | Administrador |
| POST | `/api/usuarios` | Cria usuário | Administrador |
| PUT | `/api/usuarios/{id}` | Edita usuário (perfil, senha, ativo) | Administrador |
| DELETE | `/api/usuarios/{id}` | Desativa usuário | Administrador |
| GET | `/api/categorias` | Lista categorias | Todos |
| POST / PUT / DELETE | `/api/categorias` · `/{id}` | Cria, edita, inativa | Administrador, Estoquista |
| GET | `/api/fornecedores` | Lista fornecedores | Administrador, Estoquista |
| POST / PUT / DELETE | `/api/fornecedores` · `/{id}` | Cria, edita, inativa | Administrador, Estoquista |
| GET | `/api/produtos` | Lista (filtros `busca`, `categoriaId`, `incluirInativos`) | Todos |
| GET | `/api/produtos/{id}` | Detalha produto | Todos |
| GET | `/api/produtos/codigo/{codigo}` | Busca por código de barras ou interno (caixa) | Todos |
| POST / PUT | `/api/produtos` · `/{id}` | Cria e edita (preço de venda só o Administrador altera). No cadastro, `estoqueInicial` define a quantidade atual e entra no histórico como entrada | Administrador, Estoquista |
| DELETE | `/api/produtos/{id}` | Exclui (inativa) o produto, mantendo vendas e movimentações antigas | Administrador |
| GET | `/api/produtos/{id}/movimentacoes` | Histórico do produto | Administrador, Estoquista |
| GET | `/api/movimentacoes` | Lista (filtros `de`, `ate`, `tipo`, `produtoId`) | Administrador, Estoquista |
| POST | `/api/movimentacoes/entrada` | Registra entrada com nota fiscal e fornecedor | Administrador, Estoquista |
| POST | `/api/movimentacoes/{id}/estorno` | Estorna uma movimentação | Administrador |
| POST | `/api/vendas` | Finaliza venda em dinheiro (baixa o estoque). Cartão e Pix passam por `/api/pagamentos` | Operador de caixa |
| GET | `/api/vendas` | Lista vendas (filtros `de`, `ate`, `status`) | Administrador, Operador de caixa |
| GET | `/api/vendas/{id}` | Detalha venda (comprovante) | Administrador, Operador de caixa |
| POST | `/api/vendas/{id}/cancelamento` | Cancela venda e estorna o estoque | Administrador |
| POST | `/api/pagamentos/cartao` | Paga com cartão de crédito ou débito (espera 2 s; final `0000` = saldo insuficiente, `1111` = cartão inválido) e, se aprovado, finaliza a venda | Operador de caixa |
| POST | `/api/pagamentos/pix` | Gera a cobrança Pix (status Pendente) com código "copia e cola" fictício | Operador de caixa |
| POST | `/api/pagamentos/pix/confirmar/{transacaoId}` | Simula o aviso do banco: aprova o Pix e finaliza a venda | Operador de caixa |
| GET | `/api/pagamentos/{transacaoId}` | Consulta o status da transação | Operador de caixa |
| GET | `/api/alertas` | Lista alertas (filtros `status`, `tipo`) | Administrador, Estoquista |
| GET | `/api/alertas/abertos/quantidade` | Quantidade de alertas abertos | Administrador, Estoquista |
| GET | `/api/relatorios/dashboard` | Indicadores do painel | Administrador |
| GET | `/api/relatorios/vendas` | Vendas e lucro por período | Administrador |
| GET | `/api/relatorios/lucro` | Faturamento, custo, lucro e despesas | Administrador |
| POST | `/api/ia/analise-estoque` | Análise de reposição com IA (Gemini) | Administrador, Estoquista |
| GET | `/api/ia/status` | Informa se a IA está configurada | Administrador, Estoquista |
| GET | `/health` | Saúde da API e do banco | Público |

Códigos de erro: `400` dados inválidos, `401` não autenticado, `403` sem permissão, `404` não encontrado, `409` conflito (duplicidade ou estoque alterado simultaneamente), `422` regra de negócio violada.

## Escopo e limitações

- O caixa é **simplificado**: não emite documento fiscal e **não integra com meios de pagamento reais**. Os pagamentos por cartão e Pix são **simulados** (veja "Simulador de pagamentos"). O comprovante não tem valor fiscal.
- Os alertas aparecem no sistema (atualização automática a cada 20 segundos). **O envio de alertas por e-mail não está implementado** nesta versão.
- Ainda **não** fazem parte: inventário (contagem física), abertura/fechamento de caixa, desconto com autorização do administrador, histórico de alteração de preços, produto com mais de um fornecedor e validade/lote.
- A foto do produto é informada por URL (não há upload de arquivos).

## Fluxo de trabalho no Git

`main` (produção) ← `develop` (homologação) ← `feature/nome-da-funcionalidade`. Commits pequenos e descritivos, com tag de versão na entrega (ex.: `v1.0.0`).
