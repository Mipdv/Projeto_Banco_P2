import axios from 'axios'
import { tokenExpirado } from '../utils/jwt'

const TOKEN_KEY = 'mister_token'

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

// O back-end rejeita com 401 qualquer requisição que leve um token inválido, até nas rotas públicas.
// Por isso login e cadastro nunca enviam o token guardado (que pode estar vencido).
const ROTAS_PUBLICAS = [
  { method: 'post', url: '/usuario/login' },
  { method: 'post', url: '/usuario' },
  { method: 'post', url: '/contatos' },
  { method: 'post', url: '/usuario/senha/redefinir' },
]
const ehPublica = (config) =>
  ROTAS_PUBLICAS.some((r) => r.method === (config.method || '').toLowerCase() && r.url === (config.url || '').split('?')[0].replace(/\/$/, ''))

function irParaLogin() {
  tokenStorage.clear()
  if (window.location.pathname !== '/login') window.location.assign('/login')
}

// Instância única: todas as chamadas ao back-end Java passam por aqui.
const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Anexa o JWT em toda requisição. Token vencido (o back-end emite com 1 hora) leva ao login.
http.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token && !ehPublica(config)) {
    if (tokenExpirado(token)) {
      irParaLogin()
      return Promise.reject(new Error('Sua sessão expirou. Entre novamente.'))
    }
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 401 do back-end: sessão inválida. (Falha de senha no próprio login não redireciona.)
http.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && tokenStorage.get() && !ehPublica(error.config || {})) irParaLogin()
    return Promise.reject(error)
  },
)

export default http
