import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHead from '../../components/app/PageHead'
import TransacaoLinha, { TIPOS } from '../../components/app/TransacaoLinha'
import { contaApi } from '../../api/contaApi'
import { useRequest } from '../../hooks/useRequest'
import { formatMoeda } from '../../utils/formatters'

const FILTROS = [
  { id: 'TODOS', label: 'Todas' },
  { id: 'DEPOSITO', label: 'Depósitos' },
  { id: 'SAQUE', label: 'Saques' },
  { id: 'COMPRA', label: 'Compras' },
  { id: 'VENDA', label: 'Vendas' },
]

export default function Extrato() {
  const { data, loading, error, reload } = useRequest(contaApi.extrato)
  const [filtro, setFiltro] = useState('TODOS')

  const lista = useMemo(() => (data || []).filter((t) => filtro === 'TODOS' || t.tipo === filtro), [data, filtro])
  const total = (entrada) => (data || []).filter((t) => (TIPOS[t.tipo]?.entrada ?? false) === entrada).reduce((s, t) => s + Number(t.valor), 0)

  return (
    <>
      <PageHead eyebrow="Extrato" title="Suas movimentações">Depósitos, saques e operações com ações, da mais recente para a mais antiga.</PageHead>

      {data && data.length > 0 && (
        <div className="stats">
          <div className="stat"><p className="eyebrow">Total de entradas</p><p>{formatMoeda(total(true))}</p></div>
          <div className="stat"><p className="eyebrow">Total de saídas</p><p>{formatMoeda(total(false))}</p></div>
        </div>
      )}

      <div className="tabs tabs--wrap" role="group" aria-label="Filtrar por tipo">
        {FILTROS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>{f.label}</button>
        ))}
      </div>

      {loading && <p className="state">Carregando…</p>}
      {error && <p className="state state--error">{error} <button type="button" onClick={reload}>Tentar de novo</button></p>}
      {data && data.length === 0 && <p className="state">Nenhuma movimentação ainda. <Link to="/conta/movimentar" style={{ textDecoration: 'underline' }}>Faça um depósito</Link>.</p>}
      {data && data.length > 0 && lista.length === 0 && <p className="state">Nenhuma movimentação neste filtro.</p>}
      {lista.length > 0 && <ul className="tx-list" style={{ borderTop: '1px solid rgba(15,38,56,.15)' }}>{lista.map((t) => <TransacaoLinha key={t.id} t={t} />)}</ul>}
    </>
  )
}
