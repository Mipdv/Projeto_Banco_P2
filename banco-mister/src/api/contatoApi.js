import http from './httpClient'

// Modal "Fale com um especialista". Rota pública: POST /contatos { email, telefone } -> 201.
export const contatoApi = {
  solicitarContato: (dados) => http.post('/contatos', dados).then((r) => r.data),
}
