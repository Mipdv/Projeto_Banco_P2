import http from './httpClient'

// POST /conversao { moedaOrigem, moedaDestino, valor } -> número convertido (BigDecimal)
export const conversaoApi = {
  converter: (dados) => http.post('/conversao', dados).then((r) => r.data),
}
