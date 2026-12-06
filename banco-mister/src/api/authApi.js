import http from './httpClient'

// O back-end autentica por e-mail + senha e devolve o token como texto: "Bearer <jwt>".
export const authApi = {
  login: (credenciais) => http.post('/usuario/login', credenciais).then((r) => r.data),
  // Esqueci minha senha (rota pública): { email, cpf, dataDeNascimento: 'AAAA-MM-DDT00:00:00', senha } -> 204
  redefinirSenha: (dados) => http.post('/usuario/senha/redefinir', dados).then((r) => r.data),
}
