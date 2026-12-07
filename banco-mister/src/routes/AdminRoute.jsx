import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

// Só ADMIN entra. (O back-end também recusa com 403: esta checagem só evita mostrar telas inúteis.)
export default function AdminRoute() {
  const { usuario } = useAuth()
  if (usuario?.carregandoPerfil) return <p className="state">Carregando…</p>
  return usuario?.acesso === 'ADMIN' ? <Outlet /> : <Navigate to="/conta" replace />
}
