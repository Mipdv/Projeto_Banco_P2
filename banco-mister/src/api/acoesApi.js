import http from './httpClient'

// Endpoints do AcaoController.
export const acoesApi = {
  cotacao: (ticker) => http.get(`/acoes/${encodeURIComponent(ticker)}`).then((r) => r.data), // { symbol, longName, regularMarketPrice }
  carteira: () => http.get('/acoes/carteira').then((r) => r.data), // { acoes: [{ acao, quantidade, precoAtual, total }], saldo, patrimonio }
  historico: () => http.get('/acoes/historico').then((r) => r.data), // [{ id, acao, tipo, quantidade, precoUnitario, precoFinal, dataHora }]
  comprar: (acao, quantidade) => http.post('/acoes/comprar', null, { params: { acao, quantidade } }).then((r) => r.data), // Negociacao
  vender: (acao, quantidade) => http.post('/acoes/vender', null, { params: { acao, quantidade } }).then((r) => r.data),
}
