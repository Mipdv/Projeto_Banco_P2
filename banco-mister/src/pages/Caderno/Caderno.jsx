import { Link } from 'react-router-dom'
import { ARTIGOS } from '../../data/conteudo'
import Contato from '../Home/Contato'

export default function CadernoLista() {
  return (
    <>
      <section className="section section--cream page-hero">
        <div className="container">
          <Link to="/#conteudo" className="crumb">← Início</Link>
          <p className="eyebrow">Caderno Mister</p>
          <h1>Pensar também é investir.</h1>
          <p className="page-hero__lead">Leituras para decidir com mais calma: patrimônio, mercado e planejamento, sem pressa e sem jargão.</p>
        </div>
      </section>

      <section className="section section--paper">
        <div className="container artigos-lista">
          {ARTIGOS.map((a) => (
            <Link key={a.slug} to={`/caderno/${a.slug}`} className="artigo-card">
              <div className="artigo-card__top"><span className="eyebrow">{a.categoria}</span><span>Leitura · {String(a.leitura).padStart(2, '0')} min</span></div>
              <h3>{a.titulo}</h3>
              <p className="muted">{a.resumo}</p>
              <span className="link-arrow" style={{ marginTop: 20 }}>Ler artigo <span aria-hidden="true">↗</span></span>
            </Link>
          ))}
        </div>
      </section>

      <Contato />
    </>
  )
}
