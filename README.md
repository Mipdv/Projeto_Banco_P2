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

> O `.env.example` ainda não lista o `BRAPI_TOKEN`. Sem ele, a aplicação não sobe (`Could not resolve placeholder 'brapi.token'`).

### Opção A — local
```bash
./mvnw spring-boot:run
```

### Opção B — Docker
```bash
docker compose up --build
```
> O `docker-compose.yml` ainda não repassa o `BRAPI_TOKEN` para o serviço `app`. Acrescente `BRAPI_TOKEN: ${BRAPI_TOKEN}` no `environment` dele antes de usar.

A API fica em **http://localhost:8080**. As tabelas são criadas automaticamente (`ddl-auto=update`).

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
- **Atenção no Postman:** use a aba *Headers* com o valor completo (`Bearer eyJ...`) **ou** a aba *Authorization → Bearer Token* com só o `eyJ...`. Misturar os dois gera `Bearer Bearer ...` e a API responde 500.

Rotas públicas: `POST /usuario` e `POST /usuario/login`. Todas as outras exigem token (sem ele: **401**).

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
| GET | `/usuario/{id}` | id na URL | Busca usuário por id |
| GET | `/usuario` | — | Lista todos os usuários |
| PATCH | `/usuario` | body JSON parcial | Atualiza o **próprio** usuário (identificado pelo token) |
| POST | `/usuario/telefone` | body JSON | Adiciona telefone ao usuário do token |
| PATCH | `/usuario/telefone?id={idTelefone}` | body JSON parcial | Atualiza um telefone |
| POST | `/usuario/endereco` | body JSON | Adiciona endereço ao usuário do token |
| PATCH | `/usuario/endereco?id={idEndereco}` | body JSON parcial | Atualiza um endereço |
| DELETE | `/usuario/{email}` | e-mail na URL | Remove usuário |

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
- Limites de tamanho: `telefone.numero` 10, `telefone.ddd` 3, `endereco.complemento` 10, `endereco.estado` 2, `endereco.cep` 9 (use `58899-240`, não `58.899-240`).

### 3.2 Conta — `/conta`

| Método | Rota | Parâmetros | Descrição |
|---|---|---|---|
| POST | `/conta/deposito?valor=100.50` | query `valor` | Deposita e atualiza o limite do cartão |
| POST | `/conta/saque?valor=50` | query `valor` | Saca |
| GET | `/conta/saldo` | — | Saldo atual |
| GET | `/conta/extrato` | — | Depósitos e saques, do mais recente ao mais antigo |
| GET | `/conta/limite` | — | Limite do cartão |

**Regras**
- `valor` deve ser maior que zero → senão 400 "Valor deve ser maior que zero".
- Saque maior que o saldo → **422** "Saldo insuficiente".
- Todo depósito e saque gera um registro no extrato com o saldo após a operação.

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

**Cotação** — exemplo de resposta
```json
{ "symbol": "PETR4", "longName": "Petroleo Brasileiro SA Pfd", "regularMarketPrice": 53.18 }
```
- Código no formato da B3: 4 letras + 1 ou 2 números (`PETR4`, `TAEE11`). Aceita minúsculas.
- Formato inválido (`abc`, `PETR`) → 400 "Tipo inválido ...".
- Código bem formado mas inexistente (`XXXX9`) → 400.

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
9. `GET /conta/extrato` → mostra o depósito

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
| Cotação de `abc` | 400 |
| Conversão de `XYZ` | 400 |
| `GET /usuario/99999` | 404 |
| PATCH de telefone/endereço com id inexistente | 404 |
| PATCH `/usuario` tentando mudar CPF ou e-mail | 400 |
| Endereço com CEP `58.899-240` (10 caracteres) | 409 |
