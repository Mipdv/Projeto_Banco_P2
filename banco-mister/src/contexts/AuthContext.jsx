import { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react'
import { authApi } from '../api/authApi'
import { usuarioApi } from '../api/usuarioApi'
import { nomeCurto } from '../utils/formatters'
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
  const [perfil, setPerfil] = useState(null) // { nome, acesso } do GET /usuario/me
  const [carregandoPerfil, setCarregandoPerfil] = useState(Boolean(lerToken()))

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

  // Busca o nome do usuário logado sempre que o token muda.
  useEffect(() => {
    if (!token) { setPerfil(null); setCarregandoPerfil(false); return undefined }
    let ativo = true
    setCarregandoPerfil(true)
    usuarioApi.me()
      .then((dados) => { if (ativo) setPerfil(dados) })
      .catch(() => { if (ativo) setPerfil(null) })
      .finally(() => { if (ativo) setCarregandoPerfil(false) })
    return () => { ativo = false }
  }, [token])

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
    () => ({
      autenticado: Boolean(token),
      usuario: token
        ? { email: decodeJwt(token)?.sub, nome: perfil?.nome, nomeCurto: nomeCurto(perfil?.nome), acesso: perfil?.acesso, carregandoPerfil }
        : null,
      entrar,
      sair,
    }),
    [token, perfil, carregandoPerfil, entrar, sair],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
