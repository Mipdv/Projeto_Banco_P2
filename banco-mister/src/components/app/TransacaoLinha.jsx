import { ArrowDown, ArrowUp } from '../icons'
import { formatMoeda, formatDataHora } from '../../utils/formatters'

export default function TransacaoLinha({ t }) {
  const entrada = t.tipo === 'DEPOSITO'
  return (
    <li className="tx">
      <span className="tx__icon" aria-hidden="true">{entrada ? <ArrowDown /> : <ArrowUp />}</span>
      <div>
        <p className="tx__title">{entrada ? 'Depósito' : 'Saque'}</p>
        <p className="tx__date">{formatDataHora(t.dataHora)}</p>
      </div>
      <p className={`tx__valor ${entrada ? 'tx__valor--in' : 'tx__valor--out'}`}>
        {entrada ? '+' : '−'} {formatMoeda(t.valor)}
        <small>Saldo {formatMoeda(t.saldoApos)}</small>
      </p>
    </li>
  )
}
