# Banco Mister

Banco digital de estudo, de ponta a ponta: **site institucional**, **área do cliente** (conta, câmbio, compra e venda de ações da B3, perfil) e **painel administrativo**, sobre uma API REST em Spring Boot com autenticação JWT. A parte de ações segue a ideia do CS50 Finance.

- **Back-end:** Java 21, Spring Boot 4.1.1, Spring Data JPA, Spring Security + JWT, OpenFeign, PostgreSQL 17, springdoc (Swagger)
- **Front-end:** React 18 + Vite 5, na pasta `banco-mister/`
- **APIs externas:** [AwesomeAPI](https://docs.awesomeapi.com.br/) (câmbio) e [brapi](https://brapi.dev) (cotação de ações)
- **Documentação interativa:** Swagger UI em `http://localhost:8080/swagger-ui/index.html`

**Índice:** [Visão geral](#visão-geral) · [Arquitetura](#arquitetura) · [Destaques técnicos](#destaques-técnicos-e-de-segurança) · [Telas](#telas-do-front-end) · [Roteiro de demonstração](#roteiro-de-demonstração) · [Limitações](#limitações-conhecidas-e-próximos-passos) · [1. Como rodar](#1-como-rodar) · [2. Autenticação](#2-autenticação) · [3. Endpoints](#3-endpoints) · [4. Testes](#4-roteiro-de-testes-sugerido) · [5. Swagger](#5-documentação-interativa-swagger) · [6. Primeiro admin](#6-criando-o-primeiro-administrador)

---

## Visão geral

Três perfis usam o sistema, cada um com o seu alcance:

| Perfil | O que faz |
|---|---|
| **Visitante** (sem login) | Navega pelo site institucional, lê os artigos do Caderno, abre uma conta e pede contato de um especialista pelo modal **"Fale com um especialista"** (e-mail e telefone). |
| **Cliente** (`USER`) | Deposita e saca, consulta saldo, limite do cartão e extrato, converte moedas, compra e vende ações, acompanha carteira e histórico e mantém o **perfil** (foto, nome, e-mail, telefone e senha). |
| **Administrador** (`ADMIN`) | Tudo o que o cliente faz, mais: lista todos os usuários, promove e rebaixa perfis, consulta e exclui qualquer conta e lê os pedidos de contato do site. |

**Funcionalidades**
- **Cadastro e login** com validação de idade mínima (18 anos), e-mail e CPF únicos e senha com hash BCrypt, e **recuperação de senha** ("Esqueci minha senha") com limite de tentativas.
- **Conta:** depósito, saque, extrato com os quatro tipos de movimentação (`DEPOSITO`, `SAQUE`, `COMPRA`, `VENDA`) e limite de cartão calculado a cada depósito (50% do saldo, teto de R$ 10.000).
- **Câmbio:** conversão entre moedas com a cotação do momento (AwesomeAPI).
- **Ações da B3:** cotação, compra e venda com o saldo da conta, carteira com patrimônio total e histórico de negociações (brapi).
- **Perfil:** foto (JPG, PNG ou WebP, até 5 MB), nome, troca de e-mail com confirmação por senha, telefone e senha.
- **Administração:** perfis `USER` e `ADMIN`, com trava que impede remover o último administrador.
- **Contato:** modal público que grava o pedido no banco, para um admin ler depois.

## Arquitetura

```
Navegador  ──  React + Vite (:5173)
                  │  chamadas em /api/*   (o Vite encaminha para a API em desenvolvimento)
                  ▼
API Spring Boot (:8080)
   Filtro JWT ─▶ controller ─▶ business (regras) ─▶ repository (JPA) ─▶ PostgreSQL
                                   │
                                   └─ OpenFeign ─▶ AwesomeAPI (câmbio) e brapi (ações)
```

Organização do código em `src/main/java/com`:

| Pasta | Responsabilidade |
|---|---|
| `controller` | Rotas REST e anotações do Swagger. Só repassam para o service. |
| `business` | Regras de negócio: contas, ações, câmbio, contatos e usuários. |
| `repository` | Acesso ao banco (Spring Data JPA). |
| `infrastructure/entity` | Entidades JPA (`Usuario`, `Conta`, `Transacao`, `Negociacao`, `FotoUsuario`, `Contato`...). |
| `infrastructure/security` | JWT, filtro de autenticação e regras de acesso por rota e por perfil. |
| `infrastructure/Client` | Clientes Feign das APIs externas. |
| `exceptions` | Tratamento central de erros, sempre no formato `{ "message": "..." }`. |

## Destaques técnicos e de segurança

- **Autenticação stateless com JWT** (validade de 1 hora). O filtro roda em toda requisição e recarrega o usuário do banco, então **promover, rebaixar ou excluir alguém vale na hora**, sem esperar o token vencer.
- **Perfis `USER` e `ADMIN`.** Regras por rota (`/admin/**`) e por dado: um usuário comum só enxerga o que é dele (`403` ao tentar ler ou excluir outro; `404` ao mexer no telefone ou endereço alheio, como se não existisse).
- **Proteção contra auto-promoção.** O campo `acesso` é somente leitura na API: mesmo que alguém envie `"acesso":"ADMIN"` no cadastro, ele é ignorado e o usuário nasce `USER`.
- **Sessões que se invalidam sozinhas:** trocar a senha ou o e-mail derruba o token antigo. No e-mail, a API devolve um token novo e o cliente continua logado.
- **Concorrência no saldo.** A conta usa bloqueio otimista (`@Version`): duas operações simultâneas na mesma conta, uma passa e a outra recebe `409`. O saldo nunca fica errado.
- **Trava do último administrador.** Não é possível rebaixar nem excluir o único `ADMIN`, o que evitaria o sistema ficar sem gestão.
- **Foto de perfil validada pelo conteúdo.** O tipo é detectado pelos bytes do arquivo, não pela extensão: um `.png` falso é recusado. Fica em tabela própria, para não pesar nas consultas do usuário.
- **Senha nunca volta nas respostas** e é gravada com BCrypt. CORS liberado só para a origem do front.
- **Erros padronizados** (`400`, `401`, `403`, `404`, `409`, `413`, `422`, `503`), com mensagens em português que o front exibe direto.
- **Documentação viva:** todos os endpoints no Swagger, com botão de autenticação e as regras de cada rota.

## Telas do front-end

| Rota | Tela | Acesso |
|---|---|---|
| `/` | Site institucional (banco, patrimônio, experiência, conteúdo) e modal "Fale com um especialista" | Público |
| `/patrimonio/:slug`, `/caderno`, `/caderno/:slug` | Páginas de serviço, lista e artigos do Caderno | Público |
| `/login`, `/cadastro`, `/esqueci-senha` | Acesso à conta, cadastro em 3 passos e recuperação de senha | Público |
| `/conta` | Painel: saldo, limite do cartão e últimas movimentações | Logado |
| `/conta/movimentar` | Depósito e saque | Logado |
| `/conta/extrato` | Extrato com filtros (depósito, saque, compra, venda) | Logado |
| `/cambio` | Conversão de moedas | Logado |
| `/acoes` | Cotação, compra e venda, carteira e histórico | Logado |
| `/perfil` | Foto, nome, e-mail, telefone e senha | Logado |

As telas de administração ainda não existem no front. As funções de admin são usadas pelo Swagger (seção 5).

## Roteiro de demonstração

Cerca de 7 minutos. **Antes de começar:** API e front no ar (seção 1), um usuário promovido a `ADMIN` (seção 6) e o `BRAPI_TOKEN` configurado.

1. **Site público (1 min).** Abra `http://localhost:5173`, passe pelas seções e clique em **"Fale com um especialista"** na barra superior. Mostre o modal (e-mail e telefone, com validação) e envie um pedido.
2. **Cadastro e login (1 min).** Abra uma conta pelo cadastro em 3 passos e entre. Mencione as regras: idade mínima, CPF e e-mail únicos.
3. **Conta (1 min).** Em *Depósito e saque*, deposite R$ 5.000. No painel, mostre o saldo e o **limite do cartão de R$ 2.500** (50% do saldo). Abra o extrato.
4. **Câmbio e ações (2 min).** Converta USD para BRL. Em *Ações*, consulte `PETR4`, **compre 10**, veja a carteira e o patrimônio, **venda** parte e mostre o histórico. O extrato agora também lista compras e vendas.
5. **Perfil (1 min).** Em *Perfil*, envie uma **foto** (o avatar aparece no topo), altere o telefone e mostre a **troca de e-mail com confirmação por senha**, sem perder a sessão.
6. **Administração e segurança (1 min).** No Swagger, entre como admin e mostre `GET /admin/usuarios` e `GET /admin/contatos` (o pedido do passo 1 aparece lá). Mostre que um usuário comum recebe **403** nessas rotas e tente rebaixar o único admin para ver o **409**.

Para encerrar, aponte as [limitações conhecidas](#limitações-conhecidas-e-próximos-passos): mostrar o que ainda falta passa mais confiança do que escondê-lo.

## Limitações conhecidas e próximos passos

- **Chave do JWT fixa no código** (`JwtUtil`). Antes de qualquer deploy, deve vir de variável de ambiente: quem tiver a chave consegue forjar um token, inclusive de admin.
- **`POST /contatos` é público e sem proteção contra spam** (sem limite de requisições nem captcha).
- **Trocar a senha pelo perfil não pede a senha atual** (o e-mail pede). Vale incluir essa confirmação.
- **"Esqueci minha senha" usa CPF + data de nascimento**, porque não há envio de e-mail. É menos seguro que um link por e-mail (CPF e nascimento não são segredos fortes); o limite de 5 tentativas reduz o risco, mas o fluxo com e-mail seria o ideal.
- **Listagem de usuários sem paginação** e devolvendo a entidade completa (CPF, telefones, endereços). O ideal é um formato enxuto e paginado.
- **Sem telas de administração no front.** Hoje o admin usa o Swagger.
- **Perfil sem edição de endereço.** As rotas existem na API; falta a tela.
- **Swagger público.** Em produção, desligue (seção 5).
- **Primeiro admin criado por SQL.** Em produção, o ideal é um seed por variável de ambiente.
- **Sem testes automatizados** além do teste de carga do contexto.
- **Cotações sem cache.** A carteira consulta a brapi uma vez por ação possuída a cada abertura da tela.

---

## Documentação técnica

## 1. Como rodar

### Pré-requisitos
- Java 21
- PostgreSQL 17 com um banco chamado `BANCO_MISTER` (ou Docker)
- Um token gratuito da brapi (https://brapi.dev), necessário para cotar a maioria das ações

### Variáveis de ambiente
Crie um arquivo `.env` na raiz (ele não vai para o Git):

```properties
DB_USERNAME=postgres
DB_PASSWORD=sua_senha
BRAPI_TOKEN=seu_token_da_brapi
```

Há um modelo pronto em `.env.example`. Sem o `BRAPI_TOKEN`, a aplicação não sobe.

### Opção A — Docker (recomendado para QA)
Sobe a API e um PostgreSQL próprio, com banco vazio. Só precisa do Docker e do `.env`.
```bash
docker compose up --build -d     # sobe em segundo plano
docker compose logs -f app       # acompanha o log da API
docker compose down              # para tudo (os dados ficam no volume)
docker compose down -v           # para tudo e apaga o banco
```
- API: **http://localhost:8080**
- PostgreSQL do compose: **localhost:5433** (usuário e senha do `.env`, banco `BANCO_MISTER`). A porta é 5433 para não conflitar com um Postgres instalado na máquina.

### Opção B — local
Precisa de Java 21 e de um PostgreSQL rodando em `localhost:5432` com o banco `BANCO_MISTER`.
```bash
./mvnw spring-boot:run
```

Nas duas opções, as tabelas são criadas automaticamente (`ddl-auto=update`). A porta 8080 precisa estar livre.

> **Qual banco a aplicação usa?** Rodando pela IDE ou com `./mvnw spring-boot:run`, ela conecta em `localhost:5432` (veja `application.properties`). O Postgres do `docker compose` fica na porta **5433** e só é usado quando a API também sobe pelo Docker. São bancos diferentes, com dados diferentes: rode comandos SQL (como a promoção de admin) no banco que a sua aplicação realmente usa. Evite subir o `docker compose up` junto com a IDE, porque as duas APIs disputam a porta 8080.

> **Banco já existente?** A coluna `acesso` (perfil do usuário) é `NOT NULL`, e o Hibernate não consegue criá-la sozinho numa tabela `usuario` que já tem linhas. Nesse caso, crie-a antes de subir a aplicação:
> ```sql
> ALTER TABLE usuario ADD COLUMN acesso varchar(10) NOT NULL DEFAULT 'USER';
> ```
> Em banco vazio isso não é necessário.

### Front-end (opcional)
```bash
cd banco-mister
npm install
npm run dev
```
Abre em http://localhost:5173. O Vite encaminha `/api/*` para o backend.

---

## 2. Autenticação

1. Cadastre um usuário (`POST /usuario`) — rota pública.
2. Faça login (`POST /usuario/login`) — a resposta é um **texto** no formato `Bearer eyJhbGciOi...`.
3. Envie esse valor inteiro no header `Authorization` de todas as outras requisições.

- O token vale **1 hora**.
- Trocar a senha (PATCH `/usuario`) invalida todos os tokens emitidos antes; é preciso fazer login de novo.
- Excluir a conta invalida o token na hora.
- **Atenção no Postman:** use a aba *Headers* com o valor completo (`Bearer eyJ...`) **ou** a aba *Authorization → Bearer Token* com só o `eyJ...`. Misturar os dois gera `Bearer Bearer ...` e a API responde 401 "Token inválido ou expirado".

Rotas públicas: `POST /usuario`, `POST /usuario/login`, `POST /usuario/senha/redefinir` (esqueci minha senha), `POST /contatos` (pedido de contato do site) e a documentação (`/swagger-ui/**` e `/v3/api-docs/**`). Todas as outras exigem token. As rotas `/admin/**` exigem, além do token, o perfil `ADMIN`.

| Situação do token | Resposta |
|---|---|
| Ausente | 401 |
| Malformado, adulterado ou expirado | 401 "Token inválido ou expirado" |
| Emitido antes da última troca de senha | 401 "Sessão expirada, faça login novamente" |
| De um usuário já excluído | 401 "Usuário do token não existe mais" |
| Válido, mas sem o perfil exigido (usuário comum em `/admin/**`) | 403 |

**Perfis de acesso.** Todo usuário nasce `USER`. O perfil `ADMIN` só pode ser concedido por outro admin ou direto no banco (seção 6); o campo `acesso` enviado no cadastro é ignorado. O perfil é lido do banco a cada requisição, então promover ou rebaixar vale na hora, sem precisar de novo login.

**Um usuário comum só acessa os próprios dados.** Tentar consultar ou excluir outro usuário dá **403**. Tentar alterar telefone ou endereço de outra pessoa dá **404** (como se não existisse). O `ADMIN` pode consultar e excluir qualquer usuário.

### Formato dos erros
Erros tratados voltam como:
```json
{ "message": "Saldo insuficiente" }
```

---

## 3. Endpoints

### 3.1 Usuário — `/usuario`

| Método | Rota | Parâmetros | Descrição |
|---|---|---|---|
| POST | `/usuario` | body JSON | Cadastra usuário e cria a conta (saldo 0, limite 0). Público. |
| POST | `/usuario/login` | body `{email, senha}` | Retorna `Bearer <jwt>`. Público. |
| POST | `/usuario/senha/redefinir` | body `{email, cpf, dataDeNascimento, senha}` | "Esqueci minha senha". Confirma CPF e data de nascimento e define a senha nova. Público. |
| GET | `/usuario/me` | — | Dados do usuário do token, incluindo o `acesso` (`USER` ou `ADMIN`). Use no front para decidir o que exibir. |
| GET | `/usuario/{id}` | id na URL | Dados do próprio usuário (id de outro → 403, exceto `ADMIN`) |
| PATCH | `/usuario` | body JSON parcial | Atualiza o próprio usuário (identificado pelo token) |
| PATCH | `/usuario/email` | body `{email, senha}` | Troca o e-mail. Exige a **senha atual** e devolve um novo `Bearer <jwt>` |
| PUT | `/usuario/foto` | multipart, campo `arquivo` | Envia a foto de perfil (JPG, PNG ou WebP, até 5 MB) |
| GET | `/usuario/foto` | — | Devolve a imagem (bytes). **204** se o usuário não tem foto |
| DELETE | `/usuario/foto` | — | Remove a foto de perfil |
| POST | `/usuario/telefone` | body JSON | Adiciona telefone ao próprio usuário |
| PATCH | `/usuario/telefone?id={idTelefone}` | body JSON parcial | Atualiza um telefone do próprio usuário |
| POST | `/usuario/endereco` | body JSON | Adiciona endereço ao próprio usuário |
| PATCH | `/usuario/endereco?id={idEndereco}` | body JSON parcial | Atualiza um endereço do próprio usuário |
| DELETE | `/usuario/{email}` | e-mail na URL | Exclui a própria conta (e-mail de outro → 403, exceto `ADMIN`) |

> A listagem de todos os usuários existe apenas para administradores, em `GET /admin/usuarios` (seção 3.5).
>
> No JSON do usuário, o identificador vem como `"Id"` (com I maiúsculo). Em telefone, endereço, extrato e negociações é `"id"`.
>
> O campo `acesso` aparece nas respostas, mas é **somente leitura**: se vier no corpo de um cadastro ou de um PATCH, é ignorado.

**Dica:** um PATCH `/usuario` com body `{}` não altera nada e devolve os dados do usuário logado, incluindo o `Id` e os ids de telefones e endereços.

**Cadastro — exemplo de body**
```json
{
  "nome": "Investidor Mister",
  "cpf": "97460856894",
  "email": "investidor@mister.com",
  "senha": "123456",
  "dataDeNascimento": "1990-03-15T00:00:00",
  "telefone": [{ "ddd": "11", "numero": "987654321" }],
  "objetivo": "Crescimento do patrimônio no longo prazo",
  "volume": "Até R$ 1.000.000",
  "perfil": "Invisto por conta própria"
}
```

**Regras do cadastro**
- Obrigatórios: `nome`, `cpf`, `email`, `senha`, `dataDeNascimento`.
- Idade mínima: **18 anos** → senão 400.
- E-mail precisa ter formato válido → senão 400.
- E-mail ou CPF já cadastrados → **409** ("Email já cadastrado" / "CPF já cadastrado").
- A senha nunca aparece nas respostas.

**PATCH `/usuario`**
- Só altera os campos enviados (`nome`, `dataDeNascimento`, `senha`, `objetivo`, `volume`, `perfil`).
- Tentar mudar `cpf` ou `email` → 400 ("CPF não pode ser alterado" / "E-mail não pode ser alterado").
- Nova senha é criptografada; a senha antiga deixa de funcionar no login.
- Telefone e endereço **não** são alterados por aqui — use as rotas próprias.
- Depois de trocar a senha, os tokens antigos deixam de valer (401).

**POST `/usuario/senha/redefinir`** (esqueci minha senha, público)
- Body: `{ "email": "...", "cpf": "...", "dataDeNascimento": "1990-03-15T00:00:00", "senha": "nova-senha" }`. O CPF pode vir com ou sem máscara.
- Como o projeto não envia e-mail, a identidade é confirmada por **CPF + data de nascimento**. Se baterem com o cadastro, a senha é trocada e **os tokens antigos deixam de valer**. Responde **204**.
- Qualquer falha de validação (e-mail inexistente, CPF ou data errados) devolve **a mesma mensagem 400** "Não foi possível validar os dados informados", para não revelar se o e-mail está cadastrado.
- **Limite de tentativas:** depois de 5 erros para o mesmo e-mail, a rota responde **429** por 15 minutos, mesmo com dados certos. O controle fica em memória: zera ao reiniciar a API e vale por instância.
- Senha nova com menos de 6 caracteres → 400.

**PATCH `/usuario/email`**
- Body: `{ "email": "novo@email.com", "senha": "senha-atual" }`. Senha errada → **403** "Senha incorreta".
- E-mail inválido → 400. Igual ao atual → 400. Já cadastrado → **409**.
- O e-mail é o "assunto" do token, então o token antigo **deixa de valer** na hora. A resposta é um texto `Bearer <jwt>` novo, que o cliente deve guardar para continuar logado (o front faz isso sozinho).

**Foto de perfil** (`/usuario/foto`)
- Aceita **JPG, PNG e WebP** de até **5 MB**. O tipo é conferido pelo **conteúdo** do arquivo, não pela extensão: um `.png` falso → 400 "Formato inválido"; acima de 5 MB → **413**.
- Enviar outra foto substitui a anterior. A foto é apagada junto com a conta.
- A imagem fica numa tabela própria (`foto_usuario`), para não pesar nas consultas do usuário.
- `GET /usuario/foto` exige token, então o front baixa o arquivo pelo cliente HTTP (não funciona direto num `<img src>`).

**DELETE `/usuario/{email}`**
- Usuário comum só pode informar o próprio e-mail → senão 403. O `ADMIN` pode informar o de qualquer um (e-mail inexistente → 404).
- O e-mail vai **no caminho** da URL (`DELETE /usuario/fulano@mister.com`), não como parâmetro depois do `?`.
- Apaga tudo: usuário, telefones, endereços, conta, extrato e negociações. Responde **204**.
- Não é possível excluir o **último `ADMIN`** (nem a própria conta, se for o único) → **409** "Não é possível remover o último administrador".

**Telefone e endereço — exemplos de body** (um objeto, sem colchetes)
```json
{ "ddd": "83", "numero": "987654321" }
```
```json
{ "rua": "das Ostras", "numero": 13, "complemento": "apto 2",
  "cidade": "Santa Terezinha", "estado": "PE", "cep": "58899-240" }
```
- No PATCH, o `?id=` é o id do **telefone/endereço**, não do usuário (veja os ids no `GET /usuario/{id}`).
- PATCH só altera os campos enviados e mantém o mesmo id.
- Limites de tamanho: `telefone.numero` 10, `telefone.ddd` 3, `endereco.complemento` 10, `endereco.estado` 2, `endereco.cep` 9 (use `58899-240`, não `58.899-240`). Passar do limite → 400 "Algum campo excede o tamanho máximo permitido".
- O mesmo endereço pode ser cadastrado mais de uma vez (cada cadastro gera um id novo).

### 3.2 Conta — `/conta`

| Método | Rota | Parâmetros | Descrição |
|---|---|---|---|
| POST | `/conta/deposito?valor=100.50` | query `valor` | Deposita e atualiza o limite do cartão |
| POST | `/conta/saque?valor=50` | query `valor` | Saca |
| GET | `/conta/saldo` | — | Saldo atual |
| GET | `/conta/extrato` | — | Depósitos, saques, compras e vendas de ações, do mais recente ao mais antigo |
| GET | `/conta/limite` | — | Limite do cartão |

**Regras**
- `valor` deve ser maior que zero → senão 400 "Valor deve ser maior que zero".
- Saque maior que o saldo → **422** "Saldo insuficiente".
- Todo depósito, saque, compra e venda gera um registro no extrato (`tipo`: `DEPOSITO`, `SAQUE`, `COMPRA` ou `VENDA`) com o saldo após a operação.
- Duas operações ao mesmo tempo na mesma conta: uma passa e a outra recebe **409** "A conta foi alterada por outra operação, tente novamente". O saldo nunca fica errado.

**Limite do cartão**
- Calculado a cada **depósito**: `limite = 50% do saldo`, com teto de **R$ 10.000**.
- Só é liberado com saldo a partir de **R$ 100**.
- O limite **só sobe**: saques não o reduzem, e um depósito que resultaria num limite menor não o altera.

Exemplo: deposita 1.000 → limite 500; deposita mais 1.000 → limite 1.000; saca 1.500 → limite continua 1.000.

### 3.3 Conversão de moedas — `/conversao`

| Método | Rota | Body | Descrição |
|---|---|---|---|
| POST | `/conversao` | `{ "moedaOrigem": "USD", "moedaDestino": "BRL", "valor": 100 }` | Retorna o valor convertido (número, 2 casas) |

- Usa a cotação de compra (`bid`) da AwesomeAPI no momento da requisição. A conversão não é salva.
- Aceita minúsculas (`usd`).
- Par inexistente (ex.: `XYZ`) → 400 "Par de moedas inválido".
- Moeda ausente ou valor ≤ 0 → 400.
- API externa fora do ar → 503.

### 3.4 Ações — `/acoes`

| Método | Rota | Parâmetros | Descrição |
|---|---|---|---|
| GET | `/acoes/{acao}` | código na URL, ex. `PETR4` | Cotação atual |
| POST | `/acoes/comprar?acao=PETR4&quantidade=10` | query | Compra ações com o saldo da conta |
| POST | `/acoes/vender?acao=PETR4&quantidade=5` | query | Vende ações e credita o saldo |
| GET | `/acoes/carteira` | — | Ações que o usuário possui, valor atual e patrimônio |
| GET | `/acoes/historico` | — | Todas as compras e vendas, da mais recente à mais antiga |

**Cotação** — exemplo de resposta
```json
{ "symbol": "PETR4", "longName": "Petroleo Brasileiro SA Pfd", "regularMarketPrice": 53.18 }
```
- Código no formato da B3: 4 letras + 1 ou 2 números (`PETR4`, `TAEE11`). Aceita minúsculas.
- Formato inválido (`abc`, `PETR`) → 400 "Tipo inválido ...".
- Código bem formado mas inexistente (`XXXX9`) → 404 "Ação não encontrada".

**Compra** — exemplo de resposta
```json
{
  "id": 7,
  "acao": "PETR4",
  "tipo": "COMPRA",
  "quantidade": 10,
  "precoUnitario": 53.18,
  "precoFinal": 531.80,
  "dataHora": "2026-10-28T07:45:12.123"
}
```
- `quantidade` inteira e maior que zero → senão 400 (fração como `1.5` também dá 400).
- O preço é sempre buscado no servidor, no momento da operação.
- Custo maior que o saldo → **422** "Saldo insuficiente".
- O saldo é debitado em `precoFinal`.
- O código gravado é o que a brapi devolve (ex.: `ELET3` é gravado como `AXIA3`).

**Venda** — mesma resposta, com `"tipo": "VENDA"`; o saldo é creditado em `precoFinal`.
- Só é possível vender ações que estão na carteira. Vender mais do que possui (ou uma ação que nunca comprou) → **422** "Quantidade insuficiente: você possui N ...".
- Mesmas validações de quantidade da compra.

Compra e venda também aparecem no extrato da conta (`/conta/extrato`) e no histórico (`/acoes/historico`).

**Carteira** — exemplo de resposta
```json
{
  "acoes": [
    { "acao": "ITUB4", "quantidade": 2, "precoAtual": 48.30, "total": 96.60 },
    { "acao": "PETR4", "quantidade": 7, "precoAtual": 58.68, "total": 410.76 }
  ],
  "saldo": 1000.00,
  "patrimonio": 1507.36
}
```
- `quantidade` = compras − vendas de cada ação; ações zeradas não aparecem.
- `precoAtual` é a cotação do momento, não o preço pago.
- `patrimonio` = saldo + soma dos `total`.

**Ações para teste** (preços de referência de 27/10/2026)

| Código | Empresa | Preço aprox. |
|---|---|---|
| PETR4 | Petrobras | 53,18 |
| VALE3 | Vale | 63,04 |
| ITUB4 | Itaú | 41,46 |
| BBAS3 | Banco do Brasil | 17,67 |
| WEGE3 | WEG | 45,82 |
| PRIO3 | Prio | 69,33 (boa para estourar saldo) |
| MGLU3 | Magazine Luiza | 5,73 (barata) |
| TAEE11 | Taesa | 40,55 (código com 2 dígitos) |

Fora do horário da B3, a brapi devolve o preço de fechamento.

### 3.5 Administração — `/admin` (somente `ADMIN`)

| Método | Rota | Parâmetros | Descrição |
|---|---|---|---|
| GET | `/admin/usuarios` | — | Lista todos os usuários |
| PATCH | `/admin/usuario/{id}/acesso?acesso=ADMIN` | `id` na URL, `acesso` na query (`USER` ou `ADMIN`) | Promove ou rebaixa um usuário |
| GET | `/admin/contatos` | — | Pedidos de contato do site ("Fale com um especialista"), do mais recente ao mais antigo |

**Regras**
- Sem token → 401. Token de usuário comum → **403**.
- `acesso` com valor diferente de `USER`/`ADMIN` → 400. Id inexistente → 404.
- Rebaixar o **último `ADMIN`** → **409** "Não é possível remover o último administrador". O mesmo vale para excluí-lo (`DELETE /usuario/{email}`).
- Com dois ou mais admins, é possível rebaixar ou excluir um deles normalmente.
- Além disso, o `ADMIN` consulta (`GET /usuario/{id}`) e exclui (`DELETE /usuario/{email}`) qualquer usuário.

> A listagem devolve a entidade completa (inclui CPF, telefones e endereços) e não tem paginação. O formato pode mudar.

### 3.6 Contato — `/contatos` (público)

| Método | Rota | Body | Descrição |
|---|---|---|---|
| POST | `/contatos` | `{ "email": "voce@email.com", "telefone": "(11) 98765-4321" }` | Registra o pedido do modal "Fale com um especialista". Responde **201** |

- Rota **pública**, sem token. O front não envia token aqui (o back responde 401 a qualquer token inválido, mesmo em rota pública).
- E-mail inválido → 400. Telefone sem 10 ou 11 dígitos (DDD + número) → 400. O telefone é gravado só com dígitos.
- Só `email` e `telefone` valem: `id` e data do pedido são sempre definidos pelo servidor.
- Os pedidos são lidos por um `ADMIN` em `GET /admin/contatos`.
- Não há limite de requisições nem captcha. Antes de expor na internet, vale proteger a rota contra spam.

---

## 4. Roteiro de testes sugerido

### Fluxo principal
1. `POST /usuario` com o body de exemplo → 200
2. `POST /usuario/login` → 200, guarde o token
3. `POST /conta/deposito?valor=5000` → saldo 5000, `limiteCartao` 2500
4. `GET /acoes/PETR4` → 200 com o preço
5. `POST /acoes/comprar?acao=PETR4&quantidade=10` → 200, saldo cai `precoFinal`
6. `GET /acoes/carteira` → PETR4 com quantidade 10
7. `POST /acoes/vender?acao=PETR4&quantidade=10` → 200, saldo sobe
8. `GET /acoes/carteira` → PETR4 não aparece mais
9. `GET /conta/extrato` → mostra o depósito, a compra e a venda
10. `GET /acoes/historico` → mostra a compra e a venda com os preços

### Casos de erro

| Caso | Esperado |
|---|---|
| Qualquer rota protegida sem token | 401 |
| Login com senha errada | 401 "E-mail ou senha incorretos" |
| Cadastro com e-mail ou CPF repetido | 409 |
| Cadastro de menor de 18 anos | 400 |
| Depósito/saque com valor 0 ou negativo | 400 |
| Saque maior que o saldo | 422 |
| Compra maior que o saldo (`PRIO3`, quantidade 1000) | 422 |
| Compra com quantidade 0, negativa ou `1.5` | 400 |
| Compra sem o parâmetro `quantidade` | 400 |
| Venda de ação que não possui (conta nova vendendo `PRIO3`) | 422 |
| Venda de quantidade maior que a da carteira | 422 |
| Cotação de `abc` | 400 |
| Cotação de `XXXX9` | 404 |
| Conversão de `XYZ` | 400 |
| `GET /usuario/{id}` com id de outro usuário | 403 |
| `DELETE /usuario/{email}` com e-mail de outro usuário | 403 |
| PATCH de telefone/endereço de outro usuário ou inexistente | 404 |
| PATCH `/usuario` tentando mudar CPF ou e-mail | 400 |
| Endereço com CEP `58.899-240` (10 caracteres) | 400 |
| Header `Authorization: Bearer Bearer ...` | 401 |
| Token antigo depois de trocar a senha | 401 |
| `POST /usuario/senha/redefinir` com CPF ou data errados, ou e-mail inexistente | 400, sempre a mesma mensagem |
| `POST /usuario/senha/redefinir` com dados certos | 204, e o login com a senha nova funciona |
| 6ª tentativa em `/usuario/senha/redefinir` para o mesmo e-mail, depois de 5 erros | 429 |
| Vários saques simultâneos na mesma conta | alguns 200, o resto 409 (nunca 500) |

### Perfis e administração

| Caso | Esperado |
|---|---|
| `GET /usuario/me` com usuário comum | 200, `"acesso": "USER"` |
| `GET /usuario/me` com admin | 200, `"acesso": "ADMIN"` |
| `GET /admin/usuarios` sem token | 401 |
| `GET /admin/usuarios` com usuário comum | 403 |
| `GET /admin/usuarios` com admin | 200 e a lista |
| `POST /usuario` com `"acesso": "ADMIN"` no corpo | 200, mas o usuário fica `USER` (confira no banco) |
| `PATCH /admin/usuario/{id}/acesso?acesso=ADMIN` com admin | 200 e o usuário passa a ser admin |
| Mesma rota com usuário comum | 403 |
| Rebaixar ou excluir o **único** admin | 409, e ele continua `ADMIN` no banco |
| Rebaixar um admin havendo outro | 200 |
| Admin consultando `GET /usuario/{id}` de outro usuário | 200 |
| Admin excluindo outro usuário (`DELETE /usuario/{email}`) | 204 |
| `DELETE /usuario?email=...` (e-mail como query, rota errada) | 404 (o e-mail vai no caminho) |
| `POST /contatos` com e-mail e telefone válidos, sem token | 201 |
| `POST /contatos` com e-mail inválido ou telefone curto | 400 |
| `GET /admin/contatos` com usuário comum / admin | 403 / 200 |
| `PATCH /usuario/email` com senha errada | 403 |
| `PATCH /usuario/email` com e-mail já cadastrado | 409 |
| `PATCH /usuario/email` válido | 200 com token novo; o token antigo passa a dar 401 |
| `PUT /usuario/foto` com PNG válido | 204, e `GET /usuario/foto` devolve a mesma imagem |
| `PUT /usuario/foto` com arquivo que não é imagem (mesmo com extensão `.png`) | 400 |
| `PUT /usuario/foto` com mais de 5 MB | 413 |
| `GET /usuario/foto` sem foto cadastrada | 204 |

---

## 5. Documentação interativa (Swagger)

Com a API no ar, abra **http://localhost:8080/swagger-ui/index.html**. O JSON da especificação (OpenAPI) fica em `http://localhost:8080/v3/api-docs`, útil para gerar clientes no front.

Para testar rotas protegidas:
1. Execute `POST /usuario/login` e copie o token **sem** o prefixo `Bearer `.
2. Clique em **Authorize**, cole o token e confirme. Daí em diante, o Swagger envia o header `Authorization` sozinho.

As rotas públicas (`POST /usuario`, `POST /usuario/login`, `POST /usuario/senha/redefinir` e `POST /contatos`) aparecem sem cadeado.

Todas as operações têm, no Swagger:
- **Respostas por código** (200, 201, 204, 400, 401, 403, 404, 409, 413, 422, 429, 503), com o motivo de cada uma. As respostas de erro mostram o formato `{ "message": "..." }`.
- **Exemplos de corpo** prontos para o *Try it out* (cadastro, login, e-mail, telefone, endereço, conversão, contato e outros), então não é preciso preencher o modelo inteiro de `Usuario` à mão: no login, por exemplo, só `email` e `senha` valem.
- **Descrição e exemplo de cada parâmetro** (valor, código da ação, quantidade, ids) e de cada campo dos modelos.
- O `401` aparece sozinho em toda rota protegida e o `403` em toda rota de `/admin`.

> Os exemplos ficam em `infrastructure/config/ExemplosApi.java` e as regras globais em `OpenApiConfig`. Um endpoint novo ganha o `401` automaticamente; as respostas específicas dele vão em `@ApiResponses` no controller.

> **Em produção**, desligue a documentação com `springdoc.swagger-ui.enabled=false` e `springdoc.api-docs.enabled=false` no `application.properties`, porque as rotas dela são públicas.

---

## 6. Criando o primeiro administrador

Não existe rota pública para virar admin, de propósito. O primeiro `ADMIN` é criado direto no banco; os demais podem ser promovidos por ele em `PATCH /admin/usuario/{id}/acesso`.

1. Cadastre o usuário normalmente (`POST /usuario`), para a senha ser gravada com hash e a conta ser criada.
2. Conecte-se **ao banco que a aplicação usa** (veja o aviso da seção 1) e rode:
   ```sql
   UPDATE usuario SET acesso = 'ADMIN' WHERE email = 'seu@email.com';
   SELECT id, email, acesso FROM usuario WHERE acesso = 'ADMIN';
   ```
   O `SELECT` deve mostrar a linha com `ADMIN`. Se o `UPDATE` responder `UPDATE 0`, o e-mail não existe nesse banco.
3. Não precisa reiniciar nem fazer novo login: o perfil é lido do banco a cada requisição.

Via Docker, o `psql` do container é `docker compose exec db psql -U <DB_USERNAME> -d BANCO_MISTER`. Se o banco for o local da porta 5432, use um cliente com conexão TCP (DBeaver, ou `psql -h localhost -p 5432 -U <DB_USERNAME> -d BANCO_MISTER`).
