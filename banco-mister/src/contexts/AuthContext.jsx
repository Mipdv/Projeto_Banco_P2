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

// O back-end devolve "Bearer <jwt>"; guardamos só o jwt, o httpClient recoloca o prefixo.
const semPrefixo = (bearer) => bearer.replace(/^Bearer\s+/, '')

export function AuthProvider({ children }) {
  const [token, setToken] = useState(lerToken)
  const [perfil, setPerfil] = useState(null) // dados do GET /usuario/me
  const [carregandoPerfil, setCarregandoPerfil] = useState(Boolean(lerToken()))
  const [fotoUrl, setFotoUrl] = useState(null) // URL local (blob:) da foto de perfil

  const guardarToken = useCallback((bearer) => {
    const jwt = semPrefixo(bearer)
    tokenStorage.set(jwt)
    setToken(jwt)
  }, [])

  const entrar = useCallback(async (credenciais) => {
    guardarToken(await authApi.login(credenciais))
  }, [guardarToken])

  const sair = useCallback(() => {
    tokenStorage.clear()
    setToken(null)
  }, [])

  // Troca o token sem sair (ex.: depois de alterar o e-mail, que é o assunto do token).
  const trocarToken = guardarToken

  const recarregarPerfil = useCallback(async () => {
    setPerfil(await usuarioApi.me())
  }, [])

  const recarregarFoto = useCallback(async () => {
    let blob = null
    try { blob = await usuarioApi.buscarFoto() } catch { blob = null }
    setFotoUrl((anterior) => {
      if (anterior) URL.revokeObjectURL(anterior)
      return blob ? URL.createObjectURL(blob) : null
    })
  }, [])

  // Busca os dados e a foto do usuário logado sempre que o token muda.
  useEffect(() => {
    if (!token) {
      setPerfil(null)
      setCarregandoPerfil(false)
      setFotoUrl((anterior) => { if (anterior) URL.revokeObjectURL(anterior); return null })
      return undefined
    }
    let ativo = true
    setCarregandoPerfil(true)
    usuarioApi.me()
      .then((dados) => { if (ativo) setPerfil(dados) })
      .catch(() => { if (ativo) setPerfil(null) })
      .finally(() => { if (ativo) setCarregandoPerfil(false) })
    recarregarFoto()
    return () => { ativo = false }
  }, [token, recarregarFoto])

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
        ? { email: decodeJwt(token)?.sub, nome: perfil?.nome, nomeCurto: nomeCurto(perfil?.nome), acesso: perfil?.acesso, dados: perfil, fotoUrl, carregandoPerfil }
        : null,
      entrar,
      sair,
      trocarToken,
      recarregarPerfil,
      recarregarFoto,
    }),
    [token, perfil, fotoUrl, carregandoPerfil, entrar, sair, trocarToken, recarregarPerfil, recarregarFoto],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
