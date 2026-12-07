# Banco Mister (front-end)

React + Vite. Requer Node 18+.

```bash
npm install
cp .env.example .env
npm run dev        # http://localhost:5173
```

## Integração com o back-end Java
- `src/api/httpClient.js`: único ponto de acesso ao back-end (baseURL, JWT, tratamento de 401).
- `src/api/*Api.js`: um arquivo por recurso (auth, contatos...). Ajuste caminhos e JSON conforme o contrato com o colega.
- Em dev, o `vite.config.js` encaminha `/api` para `http://localhost:8080` (sem CORS). Em produção, defina `VITE_API_URL` e libere a origem do front (CORS) no Spring.

## Nova página
1. Crie `src/pages/NomeDaPagina/NomeDaPagina.jsx`.
2. Registre a rota em `src/routes/index.jsx` (dentro de `PrivateRoute` se exigir login).
3. Se precisar de dados, crie `src/api/recursoApi.js`.

## Telas e endpoints usados

| Rota | Tela | Endpoint do back-end |
|---|---|---|
| `/login` | Login | `POST /usuario/login` |
| `/cadastro` | Cadastro (3 passos) | `POST /usuario` |
| `/esqueci-senha` | Esqueci minha senha (e-mail, CPF, nascimento e senha nova) | `POST /usuario/senha/redefinir` |
| `/conta` | Painel (saldo, limite do cartão, últimas movimentações) | `GET /conta/saldo`, `GET /conta/limite`, `GET /conta/extrato` |
| `/conta/movimentar` | Depósito e saque | `POST /conta/deposito?valor=`, `POST /conta/saque?valor=` |
| `/conta/extrato` | Extrato com filtros (depósito, saque, compra, venda) | `GET /conta/extrato` |
| `/cambio` | Conversão de moedas | `POST /conversao` |
| `/acoes` | Cotação, compra e venda, carteira e histórico | `GET /acoes/{ticker}`, `POST /acoes/comprar`, `POST /acoes/vender`, `GET /acoes/carteira`, `GET /acoes/historico` |
| `/perfil` | Perfil: foto, nome, e-mail (exige a senha), telefone e senha | `GET /usuario/me`, `PATCH /usuario`, `PATCH /usuario/email`, `POST/PATCH /usuario/telefone`, `PUT/GET/DELETE /usuario/foto` |

As rotas da área do cliente ficam dentro de `PrivateRoute`. O token JWT expira em 1 hora (definido no back-end); o front encerra a sessão sozinho quando isso acontece. Login e cadastro não enviam o token guardado, porque o back-end responde 401 a qualquer requisição com token inválido, mesmo nas rotas públicas.

**Fale com um especialista:** o link da barra superior do site abre um modal (e-mail e telefone) que envia `POST /contatos`, rota pública. Por isso `/contatos` está em `ROTAS_PUBLICAS` no `httpClient.js`.

**E-mail e senha:** trocar o e-mail devolve um token novo, que o `AuthContext.trocarToken` guarda para a sessão continuar. Trocar a senha invalida o token: o perfil desconecta o cliente e leva ao login com um aviso.

## Perfil, administração e contato

| Rota / ação | O que faz | Endpoint |
|---|---|---|
| `/perfil` (Endereço) | Cadastra ou edita o endereço principal | `POST` / `PATCH /usuario/endereco?id=` |
| `/perfil` (Excluir conta) | Exclui a própria conta, com confirmação pelo e-mail | `DELETE /usuario/{email}` |
| `/admin` (Usuários) | Lista usuários e altera o acesso (USER/ADMIN). Só ADMIN | `GET /admin/usuarios`, `PATCH /admin/usuario/{id}/acesso?acesso=` |
| `/admin` (Pedidos de contato) | Lista os pedidos do modal "Fale com um especialista". Só ADMIN | `GET /admin/contatos` |
| Modal "Fale com um especialista" | Abre pela barra do topo, pelo botão "Começar uma conversa" e pelo "Contato" do rodapé | `POST /contatos` |
