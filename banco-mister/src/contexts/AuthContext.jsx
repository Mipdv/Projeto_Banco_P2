import { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react'
import { authApi } from '../api/authApi'
import { tokenStorage } from '../api/httpClient'
import { decodeJwt, tokenExpirado } from '../utils/jwt'

const AuthContext = createContext(null)

function lerToken() {
  const t = tokenStorage.get()
  if (!t) return null
  if (tokenExpirado(t)) { tokenStorage.clear(); return null }
  return t
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(lerToken)

  const entrar = useCallback(async (credenciais) => {
    // O back-end devolve "Bearer <jwt>"; guardamos só o jwt, o httpClient recoloca o prefixo.
    const resposta = await authApi.login(credenciais)
    const jwt = resposta.replace(/^Bearer\s+/, '')
    tokenStorage.set(jwt)
    setToken(jwt)
  }, [])

  const sair = useCallback(() => {
    tokenStorage.clear()
    setToken(null)
  }, [])

  // Encerra a sessão sozinho quando o token vence.
  useEffect(() => {
    if (!token) return undefined
    const exp = decodeJwt(token)?.exp
    if (!exp) return undefined
    const ms = exp * 1000 - Date.now()
    const id = setTimeout(sair, Math.max(ms, 0))
    return () => clearTimeout(id)
  }, [token, sair])

  const value = useMemo(
    () => ({ autenticado: Boolean(token), usuario: token ? { email: decodeJwt(token)?.sub } : null, entrar, sair }),
    [token, entrar, sair],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
