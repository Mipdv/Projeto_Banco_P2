import { useState } from 'react'
import PageHead from '../../components/app/PageHead'
import SubmitButton from '../../components/auth/SubmitButton'
import { Field } from '../../components/auth/Field'
import { acoesApi } from '../../api/acoesApi'
import { useRequest } from '../../hooks/useRequest'
import { formatMoeda, formatDataHora, mensagemErro } from '../../utils/formatters'

const SUGESTOES = ['PETR4', 'VALE3', 'ITUB4', 'BBAS3', 'WEGE3', 'MGLU3']
const FORMATO = /^[A-Za-z]{4}\d{1,2}$/ // mesmo padrão validado no back-end

export default function Acoes() {
  const carteira = useRequest(acoesApi.carteira)
  const historico = useRequest(acoesApi.historico)

  const [ticker, setTicker] = useState('')
  const [acao, setAcao] = useState(null)
  const [erro, setErro] = useState('')
  const [consultando, setConsultando] = useState(false)
  const [recentes, setRecentes] = useState([])

  const [qtd, setQtd] = useState('')
  const [negociando, setNegociando] = useState('') // '' | 'comprar' | 'vender'
  const [erroNeg, setErroNeg] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function buscar(valor) {
    const t = valor.trim().toUpperCase()
    setErro('')
    setSucesso('')
    setErroNeg('')
    if (!FORMATO.test(t)) return setErro('Informe um código válido, como PETR4 ou VALE3.')
    setConsultando(true)
    try {
      setAcao(await acoesApi.cotacao(t))
      setRecentes((r) => [t, ...r.filter((x) => x !== t)].slice(0, 6))
    } catch (err) {
      setAcao(null)
      setErro(mensagemErro(err))
    } finally {
      setConsultando(false)
    }
  }

  async function negociar(tipo) {
    setErroNeg('')
    setSucesso('')
    const quantidade = Number(qtd)
    if (!Number.isInteger(quantidade) || quantidade < 1) return setErroNeg('Informe uma quantidade inteira, maior que zero.')
    setNegociando(tipo)
    try {
      const op = tipo === 'comprar' ? await acoesApi.comprar(acao.symbol, quantidade) : await acoesApi.vender(acao.symbol, quantidade)
      setSucesso(`${tipo === 'comprar' ? 'Compra' : 'Venda'} de ${op.quantidade} ${op.acao} por ${formatMoeda(op.precoFinal)} concluída (${formatMoeda(op.precoUnitario)} por ação).`)
      setQtd('')
      carteira.reload()
      historico.reload()
    } catch (err) {
      setErroNeg(mensagemErro(err))
    } finally {
      setNegociando('')
    }
  }

  const estimado = acao && Number(qtd) > 0 ? Number(qtd) * Number(acao.regularMarketPrice) : 0
  const itens = carteira.data?.acoes || []

  return (
    <>
      <PageHead eyebrow="Ações" title="Cotação, compra e venda">Consulte o preço de uma ação da bolsa brasileira e negocie com o saldo da sua conta.</PageHead>

      <div className="two-col">
        <div>
          <form onSubmit={(e) => { e.preventDefault(); buscar(ticker) }} noValidate>
            <div className="stack">
              <div>
                <Field label="Código da ação" placeholder="Ex.: PETR4" maxLength={6} autoCapitalize="characters" value={ticker} onChange={(e) => setTicker(e.target.value.toUpperCase())} />
                <div className="chips">
                  {(recentes.length ? recentes : SUGESTOES).map((t) => <button key={t} type="button" className="chip" onClick={() => { setTicker(t); buscar(t) }}>{t}</button>)}
                </div>
              </div>
              <SubmitButton loading={consultando} loadingText="Buscando…">Consultar cotação</SubmitButton>
            </div>
            {erro && <p role="alert" className="auth__alert">{erro}</p>}
          </form>
        </div>

        <aside>
          {acao ? (
            <>
              <div className="result" role="status">
                <p>{acao.symbol}</p>
                <strong>{formatMoeda(acao.regularMarketPrice)}</strong>
                <small>{acao.longName}</small>
              </div>
              <div className="trade">
                <Field label="Quantidade" inputMode="numeric" placeholder="Ex.: 10" value={qtd} onChange={(e) => setQtd(e.target.value.replace(/\D/g, '').slice(0, 7))} />
                <p className="hint" style={{ marginTop: 12 }}>
                  {estimado > 0 ? `Valor estimado: ${formatMoeda(estimado)}. O preço final é o do momento da operação.` : 'Informe a quantidade para ver o valor estimado.'}
                </p>
                <div className="trade__actions">
                  <button type="button" className="btn btn--navy" disabled={Boolean(negociando)} onClick={() => negociar('comprar')}>{negociando === 'comprar' ? 'Comprando…' : 'Comprar'}</button>
                  <button type="button" className="btn btn--outline" disabled={Boolean(negociando)} onClick={() => negociar('vender')}>{negociando === 'vender' ? 'Vendendo…' : 'Vender'}</button>
                </div>
                {erroNeg && <p role="alert" className="auth__alert">{erroNeg}</p>}
                {sucesso && <p role="status" className="notice">{sucesso}</p>}
              </div>
            </>
          ) : (
            <div className="card"><p className="eyebrow">Cotação</p><p className="hint" style={{ marginTop: 12 }}>Digite o código ou escolha um dos atalhos para ver o preço atual e negociar.</p></div>
          )}
        </aside>
      </div>

      <section style={{ marginTop: 64 }}>
        <div className="section-head"><h2>Minha carteira</h2></div>
        {carteira.loading && <p className="state">Carregando…</p>}
        {carteira.error && <p className="state state--error">{carteira.error} <button type="button" onClick={carteira.reload}>Tentar de novo</button></p>}
        {carteira.data && (
          <>
            <div className="stats" style={{ marginTop: 24 }}>
              <div className="stat"><p className="eyebrow">Saldo em conta</p><p>{formatMoeda(carteira.data.saldo)}</p></div>
              <div className="stat"><p className="eyebrow">Patrimônio total</p><p>{formatMoeda(carteira.data.patrimonio)}</p></div>
            </div>
            {itens.length === 0 ? (
              <p className="state">Você ainda não tem ações. Consulte uma cotação acima e faça sua primeira compra.</p>
            ) : (
              <ul className="holdings">
                <li className="hold hold__head"><span>Ação</span><span>Quantidade</span><span>Preço atual</span><span>Total</span><span /></li>
                {itens.map((i) => (
                  <li key={i.acao} className="hold">
                    <strong>{i.acao}</strong>
                    <span>{i.quantidade}</span>
                    <span>{formatMoeda(i.precoAtual)}</span>
                    <span>{formatMoeda(i.total)}</span>
                    <button type="button" className="chip" onClick={() => { setTicker(i.acao); buscar(i.acao); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Negociar</button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <section style={{ marginTop: 64 }}>
        <div className="section-head"><h2>Histórico de negociações</h2></div>
        {historico.loading && <p className="state">Carregando…</p>}
        {historico.error && <p className="state state--error">{historico.error} <button type="button" onClick={historico.reload}>Tentar de novo</button></p>}
        {historico.data && historico.data.length === 0 && <p className="state">Nenhuma negociação ainda.</p>}
        {historico.data && historico.data.length > 0 && (
          <ul className="tx-list">
            {historico.data.map((n) => (
              <li key={n.id} className="tx">
                <span className="tx__icon" aria-hidden="true">{n.tipo === 'COMPRA' ? 'C' : 'V'}</span>
                <div>
                  <p className="tx__title">{n.tipo === 'COMPRA' ? 'Compra' : 'Venda'} de {n.quantidade} {n.acao}</p>
                  <p className="tx__date">{formatDataHora(n.dataHora)} · {formatMoeda(n.precoUnitario)} por ação</p>
                </div>
                <p className={`tx__valor ${n.tipo === 'COMPRA' ? 'tx__valor--out' : 'tx__valor--in'}`}>{n.tipo === 'COMPRA' ? '−' : '+'} {formatMoeda(n.precoFinal)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
