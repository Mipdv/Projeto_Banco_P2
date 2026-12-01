import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHead from '../../components/app/PageHead'
import TransacaoLinha from '../../components/app/TransacaoLinha'
import { Eye, EyeOff, ArrowRight } from '../../components/icons'
import { contaApi } from '../../api/contaApi'
import { useRequest } from '../../hooks/useRequest'
import { formatMoeda } from '../../utils/formatters'

const ATALHOS = [
  { to: '/conta/extrato', titulo: 'Extrato', texto: 'Todas as suas movimentações, da mais recente à mais antiga.' },
  { to: '/cambio', titulo: 'Câmbio', texto: 'Simule a conversão entre moedas com a cotação do momento.' },
  { to: '/acoes', titulo: 'Ações', texto: 'Consulte cotações, compre e venda ações e acompanhe sua carteira.' },
]

export default function Painel() {
  const saldo = useRequest(contaApi.saldo)
  const limite = useRequest(contaApi.limite)
  const extrato = useRequest(contaApi.extrato)
  const [oculto, setOculto] = useState(false)

  return (
    <>
      <PageHead eyebrow="Painel" title="Sua conta Mister">
        Acompanhe seu saldo e suas últimas movimentações em um só lugar.
      </PageHead>

      <section className="balance" aria-label="Saldo">
        <div>
          <p className="balance__label">
            Saldo disponível
            <button type="button" className="balance__eye" onClick={() => setOculto(!oculto)} aria-label={oculto ? 'Mostrar saldo' : 'Ocultar saldo'}>
              {oculto ? <Eye /> : <EyeOff />}
            </button>
          </p>
          <p className="balance__value" aria-live="polite">
            {saldo.loading ? '…' : saldo.error ? '—' : oculto ? 'R$ ••••••' : formatMoeda(saldo.data)}
          </p>
          {!saldo.error && !limite.error && !limite.loading && (
            <p className="balance__limit">Limite do cartão: {oculto ? 'R$ ••••••' : formatMoeda(limite.data)}</p>
          )}
          {saldo.error && <p className="state state--error">{saldo.error} <button type="button" onClick={saldo.reload}>Tentar de novo</button></p>}
        </div>
        <div className="balance__actions">
          <Link to="/conta/movimentar?tipo=deposito" className="btn btn--gold">Depositar</Link>
          <Link to="/conta/movimentar?tipo=saque" className="btn btn--ghost">Sacar</Link>
        </div>
      </section>

      <div className="shortcuts">
        {ATALHOS.map((a) => (
          <Link key={a.to} to={a.to} className="shortcut">
            <h3>{a.titulo}</h3>
            <p>{a.texto}</p>
            <span className="shortcut__go"><ArrowRight size={18} /></span>
          </Link>
        ))}
      </div>

      <section>
        <div className="section-head">
          <h2>Últimas movimentações</h2>
          <Link to="/conta/extrato">Ver extrato completo</Link>
        </div>
        {extrato.loading && <p className="state">Carregando…</p>}
        {extrato.error && <p className="state state--error">{extrato.error} <button type="button" onClick={extrato.reload}>Tentar de novo</button></p>}
        {extrato.data && extrato.data.length === 0 && <p className="state">Você ainda não tem movimentações. Que tal começar com um depósito?</p>}
        {extrato.data && extrato.data.length > 0 && (
          <ul className="tx-list">{extrato.data.slice(0, 5).map((t) => <TransacaoLinha key={t.id} t={t} />)}</ul>
        )}
      </section>
    </>
  )
}
