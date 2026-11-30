import { useState } from 'react'
import PageHead from '../../components/app/PageHead'
import SubmitButton from '../../components/auth/SubmitButton'
import { Field } from '../../components/auth/Field'
import { acoesApi } from '../../api/acoesApi'
import { formatMoeda, mensagemErro } from '../../utils/formatters'

const SUGESTOES = ['PETR4', 'VALE3', 'ITUB4', 'BBDC4', 'WEGE3', 'MGLU3']
const FORMATO = /^[A-Za-z]{4}\d{1,2}$/ // mesmo padrão validado no back-end

export default function Acoes() {
  const [ticker, setTicker] = useState('')
  const [acao, setAcao] = useState(null)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [recentes, setRecentes] = useState([])

  async function buscar(valor) {
    const t = valor.trim().toUpperCase()
    setErro('')
    if (!FORMATO.test(t)) return setErro('Informe um código válido, como PETR4 ou VALE3.')
    setEnviando(true)
    try {
      setAcao(await acoesApi.cotacao(t))
      setRecentes((r) => [t, ...r.filter((x) => x !== t)].slice(0, 6))
    } catch (err) {
      setAcao(null)
      setErro(mensagemErro(err))
    } finally {
      setEnviando(false)
    }
  }

  const aoEnviar = (e) => { e.preventDefault(); buscar(ticker) }
  const escolher = (t) => { setTicker(t); buscar(t) }

  return (
    <>
      <PageHead eyebrow="Ações" title="Cotação de ativos">Consulte o preço atual de uma ação negociada na bolsa brasileira.</PageHead>
      <div className="two-col">
        <form onSubmit={aoEnviar} noValidate>
          <div className="stack">
            <div>
              <Field label="Código da ação" placeholder="Ex.: PETR4" maxLength={6} autoCapitalize="characters" value={ticker} onChange={(e) => setTicker(e.target.value.toUpperCase())} />
              <div className="chips">
                {(recentes.length ? recentes : SUGESTOES).map((t) => <button key={t} type="button" className="chip" onClick={() => escolher(t)}>{t}</button>)}
              </div>
            </div>
            <SubmitButton loading={enviando} loadingText="Buscando…">Consultar cotação</SubmitButton>
          </div>
          {erro && <p role="alert" className="auth__alert">{erro}</p>}
        </form>

        <aside>
          {acao ? (
            <div className="result" role="status">
              <p>{acao.symbol}</p>
              <strong>{formatMoeda(acao.regularMarketPrice)}</strong>
              <small>{acao.longName}</small>
            </div>
          ) : (
            <div className="card"><p className="eyebrow">Cotação</p><p className="hint" style={{ marginTop: 12 }}>Digite o código ou escolha um dos atalhos para ver o preço atual.</p></div>
          )}
        </aside>
      </div>
    </>
  )
}
