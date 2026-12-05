import { Link } from 'react-router-dom'
import Logo from './Logo'

export default function Footer() {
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
            <Link to="/#contato">Contato</Link>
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
