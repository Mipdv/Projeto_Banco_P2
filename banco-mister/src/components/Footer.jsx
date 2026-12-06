import { Link } from 'react-router-dom'
import Logo from './Logo'
import { useEspecialista } from '../contexts/EspecialistaContext'

export default function Footer() {
  const { abrirEspecialista } = useEspecialista()
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div>
            <Logo light />
            <p>Private banking com mais proximidade, clareza e tempo para o que realmente importa.</p>
          </div>
          <nav className="footer__nav" aria-label="Rodapé">
            <Link to="/#banco">O banco</Link>
            <Link to="/#patrimonio">Patrimônio</Link>
            <Link to="/caderno">Caderno</Link>
            <button type="button" className="linklike" onClick={abrirEspecialista}>Contato</button>
          </nav>
        </div>
        <div className="footer__bottom">
          <span>© 2026 Mister Banco Privado</span>
          <a href="#">Termos e privacidade</a>
        </div>
      </div>
    </footer>
  )
}
