import { Link, Navigate, useParams } from 'react-router-dom'
import { SERVICOS, servicoPorSlug } from '../../data/conteudo'
import Contato from '../Home/Contato'

export default function Servico() {
  const { slug } = useParams()
  const servico = servicoPorSlug(slug)
  if (!servico) return <Navigate to="/" replace />
  const outros = SERVICOS.filter((s) => s.slug !== slug)

  return (
    <>
      <section className="section section--cream page-hero">
        <div className="container">
          <Link to="/#patrimonio" className="crumb">← Patrimônio</Link>
          <p className="eyebrow">Patrimônio</p>
          <h1>{servico.titulo}</h1>
          <p className="page-hero__lead">{servico.intro}</p>
        </div>
      </section>

      <section className="section section--paper">
        <div className="container">
          <p className="eyebrow">Como trabalhamos</p>
          <div className="pillars">
            {servico.pilares.map((p, i) => (
              <article key={p.titulo}>
                <span className="num">{String(i + 1).padStart(2, '0')}</span>
                <h3>{p.titulo}</h3>
                <p className="muted">{p.texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--sand">
        <div className="container patrimonio">
          <div>
            <p className="eyebrow">Por onde começar</p>
            <h2>Uma conversa antes de qualquer decisão.</h2>
          </div>
          <ol className="steps">
            {servico.passos.map((t, i) => (
              <li key={t}><span className="num">{String(i + 1).padStart(2, '0')}</span><p>{t}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--paper">
        <div className="container">
          <p className="eyebrow">Outras frentes</p>
          <ul className="list" style={{ maxWidth: 560 }}>
            {outros.map((s) => (
              <li key={s.slug}><Link to={`/patrimonio/${s.slug}`}>{s.titulo}<span aria-hidden="true">›</span></Link></li>
            ))}
          </ul>
          <p className="legal">Conteúdo informativo, sem caráter de recomendação de investimento. Cada caso é analisado individualmente.</p>
        </div>
      </section>

      <Contato />
    </>
  )
}
