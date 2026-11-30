import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHead from '../../components/app/PageHead'
import MoneyInput from '../../components/app/MoneyInput'
import SubmitButton from '../../components/auth/SubmitButton'
import { contaApi } from '../../api/contaApi'
import { useRequest } from '../../hooks/useRequest'
import { formatMoeda, mensagemErro } from '../../utils/formatters'

const RAPIDOS = [100, 500, 1000, 5000]

export default function Movimentar() {
  const [params, setParams] = useSearchParams()
  const tipo = params.get('tipo') === 'saque' ? 'saque' : 'deposito'
  const saldo = useRequest(contaApi.saldo)
  const [centavos, setCentavos] = useState(0)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [enviando, setEnviando] = useState(false)

  const trocar = (novo) => { setParams({ tipo: novo }); setErro(''); setSucesso('') }

  async function enviar(e) {
    e.preventDefault()
    setErro('')
    setSucesso('')
    if (centavos <= 0) return setErro('Informe um valor maior que zero.')
    if (tipo === 'saque' && saldo.data != null && centavos / 100 > Number(saldo.data)) return setErro('Saldo insuficiente para este saque.')

    setEnviando(true)
    try {
      const valor = (centavos / 100).toFixed(2)
      const conta = tipo === 'deposito' ? await contaApi.depositar(valor) : await contaApi.sacar(valor)
      setSucesso(`${tipo === 'deposito' ? 'Depósito' : 'Saque'} de ${formatMoeda(valor)} realizado. Novo saldo: ${formatMoeda(conta.saldo)}.`)
      setCentavos(0)
      saldo.reload()
    } catch (err) {
      setErro(mensagemErro(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <PageHead eyebrow="Movimentar" title="Depósito e saque">Informe o valor e confirme. A movimentação aparece no extrato na hora.</PageHead>
      <div className="two-col">
        <div>
          <div className="tabs" role="group" aria-label="Tipo de movimentação">
            <button type="button" aria-pressed={tipo === 'deposito'} onClick={() => trocar('deposito')}>Depósito</button>
            <button type="button" aria-pressed={tipo === 'saque'} onClick={() => trocar('saque')}>Saque</button>
          </div>
          <form onSubmit={enviar} noValidate>
            <div className="stack">
              <div>
                <MoneyInput label="Valor" centavos={centavos} onChange={setCentavos} />
                <div className="chips">
                  {RAPIDOS.map((v) => (
                    <button key={v} type="button" className="chip" onClick={() => setCentavos((c) => c + v * 100)}>+ {formatMoeda(v).replace(',00', '')}</button>
                  ))}
                  {centavos > 0 && <button type="button" className="chip" onClick={() => setCentavos(0)}>Limpar</button>}
                </div>
              </div>
              <SubmitButton loading={enviando} loadingText="Processando…">{tipo === 'deposito' ? 'Confirmar depósito' : 'Confirmar saque'}</SubmitButton>
            </div>
            {erro && <p role="alert" className="auth__alert">{erro}</p>}
            {sucesso && <p role="status" className="notice">{sucesso}</p>}
          </form>
        </div>
        <aside className="card">
          <p className="eyebrow">Saldo atual</p>
          <p style={{ font: '400 36px var(--serif)', marginTop: 12 }}>
            {saldo.loading ? '…' : saldo.error ? '—' : formatMoeda(saldo.data)}
          </p>
          <p className="hint">{tipo === 'saque' ? 'O saque não pode ser maior que o saldo disponível.' : 'Depósitos entram imediatamente no seu saldo.'}</p>
        </aside>
      </div>
    </>
  )
}
