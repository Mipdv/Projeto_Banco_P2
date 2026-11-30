import { useState } from 'react'
import PageHead from '../../components/app/PageHead'
import MoneyInput from '../../components/app/MoneyInput'
import SubmitButton from '../../components/auth/SubmitButton'
import { SelectField } from '../../components/auth/Field'
import { Swap } from '../../components/icons'
import { conversaoApi } from '../../api/conversaoApi'
import { formatMoeda, mensagemErro } from '../../utils/formatters'

const MOEDAS = {
  BRL: 'BRL · Real brasileiro',
  USD: 'USD · Dólar americano',
  EUR: 'EUR · Euro',
  GBP: 'GBP · Libra esterlina',
  ARS: 'ARS · Peso argentino',
  CAD: 'CAD · Dólar canadense',
  AUD: 'AUD · Dólar australiano',
  CHF: 'CHF · Franco suíço',
}
const OPCOES = Object.values(MOEDAS)
const codigo = (opcao) => opcao.slice(0, 3)
const opcao = (cod) => MOEDAS[cod]

export default function Cambio() {
  const [de, setDe] = useState('USD')
  const [para, setPara] = useState('BRL')
  const [centavos, setCentavos] = useState(0)
  const [resultado, setResultado] = useState(null) // { de, para, valor, convertido }
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  function inverter() { setDe(para); setPara(de); setResultado(null) }

  async function enviar(e) {
    e.preventDefault()
    setErro('')
    setResultado(null)
    if (centavos <= 0) return setErro('Informe um valor maior que zero.')
    if (de === para) return setErro('Escolha moedas diferentes.')
    setEnviando(true)
    try {
      const valor = centavos / 100
      const convertido = await conversaoApi.converter({ moedaOrigem: de, moedaDestino: para, valor })
      setResultado({ de, para, valor, convertido })
    } catch (err) {
      setErro(mensagemErro(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <PageHead eyebrow="Câmbio" title="Converta entre moedas">Simule quanto um valor representa em outra moeda, com a cotação do momento.</PageHead>
      <div className="two-col">
        <form onSubmit={enviar} noValidate>
          <div className="stack">
            <MoneyInput label="Valor" moeda={de} centavos={centavos} onChange={(v) => { setCentavos(v); setResultado(null) }} />
            <div className="swap-row">
              <SelectField label="De" options={OPCOES} value={opcao(de)} onChange={(e) => { setDe(codigo(e.target.value)); setResultado(null) }} />
              <button type="button" className="swap-btn" onClick={inverter} aria-label="Inverter moedas"><Swap /></button>
              <SelectField label="Para" options={OPCOES} value={opcao(para)} onChange={(e) => { setPara(codigo(e.target.value)); setResultado(null) }} />
            </div>
            <SubmitButton loading={enviando} loadingText="Convertendo…">Converter</SubmitButton>
          </div>
          {erro && <p role="alert" className="auth__alert">{erro}</p>}
          <p className="hint">Valor de referência, calculado a partir da cotação de compra. Não representa uma operação de câmbio.</p>
        </form>

        <aside>
          {resultado ? (
            <div className="result" role="status">
              <p>Resultado</p>
              <strong>{formatMoeda(resultado.convertido, resultado.para)}</strong>
              <small>Conversão de {formatMoeda(resultado.valor, resultado.de)} ({resultado.de}) para {resultado.para}</small>
            </div>
          ) : (
            <div className="card"><p className="eyebrow">Como funciona</p><p className="hint" style={{ marginTop: 12 }}>Escolha o valor, a moeda de origem e a de destino. O resultado aparece aqui.</p></div>
          )}
        </aside>
      </div>
    </>
  )
}
