import { ArrowDown, ArrowUp } from '../icons'
import { formatMoeda, formatDataHora } from '../../utils/formatters'

// entrada = dinheiro que entra na conta. Compra de ações tira saldo; venda devolve.
export const TIPOS = {
  DEPOSITO: { label: 'Depósito', entrada: true },
  SAQUE: { label: 'Saque', entrada: false },
  COMPRA: { label: 'Compra de ações', entrada: false },
  VENDA: { label: 'Venda de ações', entrada: true },
}

export default function TransacaoLinha({ t }) {
  const { label, entrada } = TIPOS[t.tipo] || { label: t.tipo, entrada: false }
  return (
    <li className="tx">
      <span className="tx__icon" aria-hidden="true">{entrada ? <ArrowDown /> : <ArrowUp />}</span>
      <div>
        <p className="tx__title">{label}</p>
        <p className="tx__date">{formatDataHora(t.dataHora)}</p>
      </div>
      <p className={`tx__valor ${entrada ? 'tx__valor--in' : 'tx__valor--out'}`}>
        {entrada ? '+' : '−'} {formatMoeda(t.valor)}
        <small>Saldo {formatMoeda(t.saldoApos)}</small>
      </p>
    </li>
  )
}
