import { Link, Navigate, useParams } from 'react-router-dom'
import { ARTIGOS, artigoPorSlug } from '../../data/conteudo'
import Contato from '../Home/Contato'

export default function Artigo() {
  const { slug } = useParams()
  const artigo = artigoPorSlug(slug)
  if (!artigo) return <Navigate to="/caderno" replace />
  const outros = ARTIGOS.filter((a) => a.slug !== slug)

  return (
    <>
      <article className="section section--paper page-hero artigo">
        <div className="container artigo__col">
          <Link to="/caderno" className="crumb">← Caderno Mister</Link>
          <p className="eyebrow">{artigo.categoria} · Leitura {String(artigo.leitura).padStart(2, '0')} min</p>
          <h1>{artigo.titulo}</h1>
          <p className="page-hero__lead">{artigo.resumo}</p>
          <div className="artigo__corpo">
            {artigo.corpo.map((p) => <p key={p}>{p}</p>)}
          </div>
          <p className="legal">Conteúdo informativo, sem caráter de recomendação de investimento.</p>
        </div>
      </article>

      <section className="section section--cream">
        <div className="container">
          <p className="eyebrow">Continue lendo</p>
          <div className="artigos-lista" style={{ marginTop: 24 }}>
            {outros.map((a) => (
              <Link key={a.slug} to={`/caderno/${a.slug}`} className="artigo-card">
                <div className="artigo-card__top"><span className="eyebrow">{a.categoria}</span><span>Leitura · {String(a.leitura).padStart(2, '0')} min</span></div>
                <h3>{a.titulo}</h3>
                <p className="muted">{a.resumo}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Contato />
    </>
  )
}
