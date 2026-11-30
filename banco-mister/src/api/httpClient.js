import axios from 'axios'
import { tokenExpirado } from '../utils/jwt'

const TOKEN_KEY = 'mister_token'

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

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
  if (token) {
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
    if (error.response?.status === 401 && tokenStorage.get()) irParaLogin()
    return Promise.reject(error)
  },
)

export default http
