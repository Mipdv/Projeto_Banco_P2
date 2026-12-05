import http from './httpClient'

// GET /usuario/me -> dados do dono do token: { nome, email, acesso, ... }
export const usuarioApi = {
  me: () => http.get('/usuario/me').then((r) => r.data),
}
