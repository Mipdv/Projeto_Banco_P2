import { Link } from 'react-router-dom'
import Logo from './Logo'
import { useAuth } from '../contexts/AuthContext'

// Links com "/#..." funcionam de qualquer página (levam à home e rolam até a seção).
const links = [
  { label: 'O banco', to: '/#banco' },
  { label: 'Patrimônio', to: '/#patrimonio' },
  { label: 'Experiência', to: '/#experiencia' },
  { label: 'Conteúdo', to: '/caderno' },
]

export default function Header() {
  const { autenticado } = useAuth()
  return (
    <>
      <div className="topbar">
        Atendimento pessoal para o que importa. <Link to="/#contato">Fale com um especialista</Link>
      </div>
      <header className="header">
        <div className="container header__inner">
          <Link to="/" aria-label="Mister, página inicial"><Logo /></Link>
          <nav className="header__nav" aria-label="Principal">
            {links.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
          </nav>
          <div className="header__actions">
            {autenticado ? (
              <Link to="/conta" className="btn btn--outline btn--sm">Minha conta</Link>
            ) : (
              <>
                <Link to="/cadastro" className="header__link">Abra sua conta</Link>
                <Link to="/login" className="btn btn--outline btn--sm">Acessar conta</Link>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  )
}
