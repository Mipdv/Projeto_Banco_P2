// Lê o payload do JWT no navegador (sem validar assinatura: isso é papel do back-end).
export function decodeJwt(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(base64).split('').map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''),
    )
    return JSON.parse(json)
  } catch {
    return null
  }
}

export function tokenExpirado(token) {
  const payload = decodeJwt(token)
  return !payload || (payload.exp ? payload.exp * 1000 <= Date.now() : false)
}
