import { Link } from 'react-router-dom'
import { ARTIGOS } from '../../data/conteudo'

// Quando o back-end tiver endpoint de artigos, troque ARTIGOS por uma chamada em src/api/artigosApi.js.
export default function Caderno() {
  const [destaque, ...demais] = ARTIGOS

  return (
    <section id="conteudo" className="section section--paper">
      <div className="container">
        <div className="caderno__head">
          <div>
            <p className="eyebrow">Caderno Mister</p>
            <h2>Pensar também é investir.</h2>
          </div>
          <Link to="/caderno" className="link-arrow">Ver todos os artigos <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="caderno__grid">
          <Link to={`/caderno/${destaque.slug}`} className="destaque">
            <div className="destaque__top"><span>Leitura · {String(destaque.leitura).padStart(2, '0')} min</span><span>01 / {String(ARTIGOS.length).padStart(2, '0')}</span></div>
            <div>
              <h3>{destaque.titulo}</h3>
              <p>{destaque.resumo}</p>
            </div>
          </Link>
          <div className="caderno__list">
            {demais.map((a) => (
              <Link key={a.slug} to={`/caderno/${a.slug}`} className="caderno__item">
                <span className="eyebrow">{a.categoria}</span>
                <h4>{a.titulo}</h4>
                <p className="muted">{a.resumo}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
