import { useState } from 'react'
import Modal from './Modal'
import { Field } from './auth/Field'
import SubmitButton from './auth/SubmitButton'
import { contatoApi } from '../api/contatoApi'
import { celularValido, emailValido, maskCelular, mensagemErro, somenteDigitos } from '../utils/formatters'

// "Fale com um especialista": pede só e-mail e telefone e envia para o back-end (POST /contatos).
function Formulario({ onFechar }) {
  const [form, setForm] = useState({ email: '', telefone: '' })
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    const novos = {}
    if (!emailValido(form.email.trim())) novos.email = 'Informe um e-mail válido.'
    if (!celularValido(form.telefone)) novos.telefone = 'Informe o telefone com DDD.'
    setErros(novos)
    setErroGeral('')
    if (Object.keys(novos).length) return

    setEnviando(true)
    try {
      await contatoApi.solicitarContato({ email: form.email.trim(), telefone: somenteDigitos(form.telefone) })
      setEnviado(true)
    } catch (err) {
      setErroGeral(mensagemErro(err))
    } finally {
      setEnviando(false)
    }
  }

  if (enviado) {
    return (
      <>
        <p role="status" className="notice" style={{ marginTop: 0 }}>Recebemos o seu contato. Um especialista Mister fala com você em breve.</p>
        <button type="button" className="btn btn--navy" onClick={onFechar}>Fechar</button>
      </>
    )
  }

  return (
    <form onSubmit={enviar} noValidate>
      <p className="modal__lead">Deixe seu e-mail e telefone e um especialista entra em contato.</p>
      <div className="stack" style={{ marginTop: 24 }}>
        <Field label="E-mail" type="email" autoComplete="email" placeholder="voce@email.com" value={form.email} error={erros.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Field label="Telefone" type="tel" inputMode="numeric" autoComplete="tel" placeholder="(11) 98765-4321" value={form.telefone} error={erros.telefone}
          onChange={(e) => setForm({ ...form, telefone: maskCelular(e.target.value) })} />
        <SubmitButton loading={enviando}>Quero ser contatado</SubmitButton>
      </div>
      {erroGeral && <p role="alert" className="auth__alert">{erroGeral}</p>}
    </form>
  )
}

export default function EspecialistaModal({ aberto, onFechar }) {
  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo="Fale com um especialista">
      <Formulario onFechar={onFechar} />
    </Modal>
  )
}
