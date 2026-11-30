import http from './httpClient'

// Endpoints do ContaController. O token vai no header Authorization (httpClient).
export const contaApi = {
  saldo: () => http.get('/conta/saldo').then((r) => r.data), // número (BigDecimal)
  extrato: () => http.get('/conta/extrato').then((r) => r.data), // [{ id, tipo, valor, saldoApos, dataHora }]
  depositar: (valor) => http.post('/conta/deposito', null, { params: { valor } }).then((r) => r.data), // Conta { saldo }
  sacar: (valor) => http.post('/conta/saque', null, { params: { valor } }).then((r) => r.data),
}
