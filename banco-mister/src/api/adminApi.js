import http from './httpClient'

// Endpoints de /admin: o back-end só responde para quem tem acesso ADMIN (403 para os demais).
export const adminApi = {
  usuarios: () => http.get('/admin/usuarios').then((r) => r.data), // [{ id, nome, email, cpf, acesso, ... }]
  alterarAcesso: (id, acesso) => http.patch(`/admin/usuario/${id}/acesso`, null, { params: { acesso } }).then((r) => r.data), // USER | ADMIN
  contatos: () => http.get('/admin/contatos').then((r) => r.data), // [{ id, email, telefone, criadoEm }]
}
