import http from './httpClient'

// Endpoints do UsuarioController (todos usam o token do usuário logado).
export const usuarioApi = {
  me: () => http.get('/usuario/me').then((r) => r.data), // { nome, email, cpf, dataDeNascimento, acesso, telefone: [{ id, ddd, numero }], ... }
  atualizar: (dados) => http.patch('/usuario', dados).then((r) => r.data), // parcial: { nome } ou { senha }. Trocar a senha invalida o token.
  // PATCH /usuario/email exige a senha atual e devolve um token novo no formato "Bearer <jwt>".
  alterarEmail: (email, senha) => http.patch('/usuario/email', { email, senha }).then((r) => r.data),
  cadastrarTelefone: (telefone) => http.post('/usuario/telefone', telefone).then((r) => r.data), // { ddd, numero }
  atualizarTelefone: (id, telefone) => http.patch('/usuario/telefone', telefone, { params: { id } }).then((r) => r.data),
  // Foto: PUT multipart (campo "arquivo"), GET devolve a imagem (204 = sem foto), DELETE remove.
  enviarFoto: (arquivo) => {
    const form = new FormData()
    form.append('arquivo', arquivo)
    // O httpClient usa application/json como padrão e, com esse cabeçalho, o axios converte o FormData em JSON
    // ({"arquivo":{}}) e o arquivo se perde. Declarar multipart evita isso; o navegador acrescenta o boundary.
    return http.put('/usuario/foto', form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  buscarFoto: () => http.get('/usuario/foto', { responseType: 'blob' }).then((r) => (r.status === 204 ? null : r.data)),
  removerFoto: () => http.delete('/usuario/foto'),
  // Endereço: { rua, numero, complemento (até 10), cidade, estado (UF), cep }. O PATCH é parcial e usa o id do endereço.
  cadastrarEndereco: (endereco) => http.post('/usuario/endereco', endereco).then((r) => r.data),
  atualizarEndereco: (id, endereco) => http.patch('/usuario/endereco', endereco, { params: { id } }).then((r) => r.data),
  // Exclui a própria conta (e conta bancária, extrato e carteira). 409 se for o último ADMIN.
  excluirConta: (email) => http.delete(`/usuario/${encodeURIComponent(email)}`),
}
