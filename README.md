# Banco Mister — API

Backend de um banco digital de estudo: cadastro e login de clientes, conta com depósito, saque, extrato e limite de cartão, conversão de moedas e compra e venda de ações da B3 (no estilo do CS50 Finance).

- **Stack:** Java 21, Spring Boot 4.1.1, Spring Data JPA, Spring Security + JWT, OpenFeign, PostgreSQL 17
- **Front-end:** React + Vite, na pasta `banco-mister/` (hoje só login e cadastro estão integrados)
- **APIs externas:** [AwesomeAPI](https://docs.awesomeapi.com.br/) (câmbio) e [brapi](https://brapi.dev) (ações)

---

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

Rotas públicas: `POST /usuario` e `POST /usuario/login`. Todas as outras exigem token.

| Situação do token | Resposta |
|---|---|
| Ausente | 401 |
| Malformado, adulterado ou expirado | 401 "Token inválido ou expirado" |
| Emitido antes da última troca de senha | 401 "Sessão expirada, faça login novamente" |
| De um usuário já excluído | 401 "Usuário do token não existe mais" |

**Cada usuário só acessa os próprios dados.** Tentar consultar ou excluir outro usuário dá **403**. Tentar alterar telefone ou endereço de outra pessoa dá **404** (como se não existisse).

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
| GET | `/usuario/{id}` | id na URL | Dados do próprio usuário (id de outro → 403) |
| PATCH | `/usuario` | body JSON parcial | Atualiza o próprio usuário (identificado pelo token) |
| POST | `/usuario/telefone` | body JSON | Adiciona telefone ao próprio usuário |
| PATCH | `/usuario/telefone?id={idTelefone}` | body JSON parcial | Atualiza um telefone do próprio usuário |
| POST | `/usuario/endereco` | body JSON | Adiciona endereço ao próprio usuário |
| PATCH | `/usuario/endereco?id={idEndereco}` | body JSON parcial | Atualiza um endereço do próprio usuário |
| DELETE | `/usuario/{email}` | e-mail na URL | Exclui a própria conta (e-mail de outro → 403) |

> Não existe rota para listar todos os usuários.
>
> No JSON do usuário, o identificador vem como `"Id"` (com I maiúsculo). Em telefone, endereço, extrato e negociações é `"id"`.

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

**DELETE `/usuario/{email}`**
- Só aceita o e-mail do próprio usuário → senão 403.
- Apaga tudo: usuário, telefones, endereços, conta, extrato e negociações. Responde **204**.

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
| Vários saques simultâneos na mesma conta | alguns 200, o resto 409 (nunca 500) |
