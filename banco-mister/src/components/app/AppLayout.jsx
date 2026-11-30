import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import Logo from '../Logo'
import { Logout } from '../icons'
import { useAuth } from '../../contexts/AuthContext'
import './app.css'

const LINKS = [
  { to: '/conta', label: 'Painel', end: true },
  { to: '/conta/movimentar', label: 'Depósito e saque' },
  { to: '/conta/extrato', label: 'Extrato' },
  { to: '/cambio', label: 'Câmbio' },
  { to: '/acoes', label: 'Ações' },
]

export default function AppLayout() {
  const { usuario, sair } = useAuth()
  const navigate = useNavigate()

  function aoSair() {
    sair()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app">
      <header className="app__header">
        <div className="container app__bar">
          <Link to="/conta" aria-label="Mister, painel"><Logo /></Link>
          <nav className="app__nav" aria-label="Área do cliente">
            {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>)}
          </nav>
          <div className="app__user">
            {usuario?.email && <span className="app__user-mail" title={usuario.email}>{usuario.email}</span>}
            <button type="button" className="app__logout" onClick={aoSair}><Logout /> Sair</button>
          </div>
        </div>
      </header>
      <main className="app__main"><div className="container"><Outlet /></div></main>
      <footer className="app__footer">
        <div className="container"><span>Ambiente protegido</span><span>© Mister Banco Privado</span></div>
      </footer>
    </div>
  )
}
