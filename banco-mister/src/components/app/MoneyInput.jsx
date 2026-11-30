import { Field } from '../auth/Field'
import { formatMoeda } from '../../utils/formatters'

// Campo de valor em estilo bancário: o usuário digita só números e eles preenchem os centavos.
// `centavos` é um inteiro (ex.: 123456 = R$ 1.234,56).
export default function MoneyInput({ centavos, onChange, moeda = 'BRL', ...props }) {
  return (
    <Field
      inputMode="numeric"
      placeholder={formatMoeda(0, moeda)}
      value={centavos ? formatMoeda(centavos / 100, moeda) : ''}
      onChange={(e) => onChange(Math.min(Number(e.target.value.replace(/\D/g, '')) || 0, 99999999999))}
      {...props}
    />
  )
}
