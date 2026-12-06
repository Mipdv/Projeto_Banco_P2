export const somenteDigitos = (v = '') => v.replace(/\D/g, '')

export function maskCpf(v) {
  const d = somenteDigitos(v).slice(0, 11)
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2')
}

export function maskCelular(v) {
  const d = somenteDigitos(v).slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export function cpfValido(valor) {
  const c = somenteDigitos(valor)
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false
  const dv = (len) => {
    let soma = 0
    for (let i = 0; i < len; i++) soma += Number(c[i]) * (len + 1 - i)
    const r = (soma * 10) % 11
    return r === 10 ? 0 : r
  }
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10])
}

export const emailValido = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
export const celularValido = (v) => [10, 11].includes(somenteDigitos(v).length)

// ===== Valores e datas =====
export const formatMoeda = (valor, moeda = 'BRL') =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: moeda }).format(Number(valor) || 0)

export const formatDataHora = (iso) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

// Extrai a mensagem do back-end ({ "message": "..." }) ou devolve um texto padrão.
export function mensagemErro(err, padrao = 'Não foi possível concluir agora. Tente novamente em instantes.') {
  const status = err?.response?.status
  const msg = err?.response?.data?.message
  if (typeof msg === 'string' && msg && status < 500) return msg
  if (status === 503 && typeof msg === 'string') return msg
  if (!err?.response && err?.message === 'Network Error') return 'Não foi possível conectar ao servidor.'
  if (!err?.response && err?.message) return err.message
  return padrao
}

// "Karen Eduarda Silva Ferreira" -> "Karen Ferreira" (primeiro e último nome)
export function nomeCurto(nome = '') {
  const partes = String(nome).trim().split(/\s+/).filter(Boolean)
  if (partes.length <= 1) return partes[0] || ''
  return `${partes[0]} ${partes[partes.length - 1]}`
}

// "Karen Eduarda Silva Ferreira" -> "KF" (iniciais do primeiro e do último nome)
export function iniciais(nome = '') {
  const partes = String(nome).trim().split(/\s+/).filter(Boolean)
  if (!partes.length) return ''
  const primeira = partes[0][0]
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return (primeira + ultima).toUpperCase()
}

// "1990-03-15T00:00:00" -> "15/03/1990" (lê só a parte da data, sem converter fuso)
export function formatData(iso = '') {
  const [ano, mes, dia] = String(iso).slice(0, 10).split('-')
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : ''
}

export function maskCep(v) {
  const d = somenteDigitos(v).slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

// Mostra só parte do CPF em telas de listagem: "•••.456.789-••"
export function cpfOculto(cpf = '') {
  const d = somenteDigitos(cpf)
  return d.length === 11 ? `•••.${d.slice(3, 6)}.${d.slice(6, 9)}-••` : '—'
}
