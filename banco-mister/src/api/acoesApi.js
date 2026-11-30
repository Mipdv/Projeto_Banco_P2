import http from './httpClient'

// GET /acoes/{ticker} -> { symbol, longName, regularMarketPrice }
export const acoesApi = {
  cotacao: (ticker) => http.get(`/acoes/${encodeURIComponent(ticker)}`).then((r) => r.data),
}
