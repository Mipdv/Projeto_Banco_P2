import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import { Field } from '../../components/auth/Field'
import SubmitButton from '../../components/auth/SubmitButton'
import { Lock, Eye, EyeOff, Help } from '../../components/icons'
import { authApi } from '../../api/authApi'
import monograma from '../../assets/monograma-dourado.png'
import { cpfValido, emailValido, maskCpf, mensagemErro, somenteDigitos } from '../../utils/formatters'

function validar(d) {
  const e = {}
  if (!emailValido(d.email.trim())) e.email = 'Informe um e-mail válido.'
  if (!cpfValido(d.cpf)) e.cpf = 'Informe um CPF válido.'
  if (!d.dataNascimento) e.dataNascimento = 'Informe sua data de nascimento.'
  if (d.senha.length < 6) e.senha = 'A senha deve ter pelo menos 6 caracteres.'
  if (d.confirmar !== d.senha) e.confirmar = 'As senhas não conferem.'
  return e
}

// "Esqueci minha senha": sem e-mail de recuperação, o cliente confirma a identidade com CPF e data de nascimento.
export default function EsqueciSenha() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', cpf: '', dataNascimento: '', senha: '', confirmar: '' })
  const [erros, setErros] = useState({})
  const [mostrar, setMostrar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erroGeral, setErroGeral] = useState('')

  const set = (campo, mask = (v) => v) => (e) => setForm({ ...form, [campo]: mask(e.target.value) })

  async function enviar(e) {
    e.preventDefault()
    const novos = validar(form)
    setErros(novos)
    setErroGeral('')
    if (Object.keys(novos).length) return

    setEnviando(true)
    try {
      await authApi.redefinirSenha({
        email: form.email.trim(),
        cpf: somenteDigitos(form.cpf),
        dataDeNascimento: `${form.dataNascimento}T00:00:00`,
        senha: form.senha,
      })
      navigate('/login', { replace: true, state: { aviso: 'Senha redefinida. Entre com a sua nova senha.' } })
    } catch (err) {
      setErroGeral(mensagemErro(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <AuthLayout
      width="sm"
      back={{ to: '/login', label: 'Voltar ao login' }}
      topRight={<a href="/#contato"><Help /> Precisa de ajuda?</a>}
      footer={<><span>Ambiente protegido</span><span>© Mister Banco Privado</span></>}
      aside={{
        eyebrow: 'Recuperação de acesso',
        title: 'Esqueceu a senha? Vamos resolver juntos.',
        text: 'Confirme alguns dados do seu cadastro e defina uma nova senha em instantes.',
        bottom: (
          <div className="auth__brand-foot">
            <div>
              <img src={monograma} alt="" />
              <small>Confiança que se constrói</small>
            </div>
            <p>Segurança, transparência e presença em cada detalhe.</p>
          </div>
        ),
      }}
    >
      <div className="lock-box"><Lock /></div>
      <p className="auth__eyebrow">Redefinir senha</p>
      <h1>Esqueci minha senha</h1>
      <p className="auth__lead" style={{ marginBottom: 32 }}>Informe os dados do seu cadastro. Se conferirem, você cria uma nova senha na hora.</p>

      <form onSubmit={enviar} noValidate>
        <div style={{ display: 'grid', gap: 28 }}>
          <Field label="E-mail" type="email" autoComplete="username" placeholder="voce@email.com" value={form.email} error={erros.email} onChange={set('email')} />
          <Field label="CPF" inputMode="numeric" placeholder="123.456.789-10" value={form.cpf} error={erros.cpf} onChange={set('cpf', maskCpf)} />
          <Field label="Data de nascimento" type="date" autoComplete="bday" value={form.dataNascimento} error={erros.dataNascimento} onChange={set('dataNascimento')} />
          <Field
            label="Nova senha" type={mostrar ? 'text' : 'password'} autoComplete="new-password" placeholder="Pelo menos 6 caracteres"
            value={form.senha} error={erros.senha} onChange={set('senha')}
            right={
              <button type="button" className="field__toggle" onClick={() => setMostrar(!mostrar)} aria-label={mostrar ? 'Ocultar senha' : 'Mostrar senha'}>
                {mostrar ? <EyeOff /> : <Eye />}
              </button>
            }
          />
          <Field label="Confirmar nova senha" type={mostrar ? 'text' : 'password'} autoComplete="new-password" value={form.confirmar} error={erros.confirmar} onChange={set('confirmar')} />
        </div>
        <SubmitButton loading={enviando} loadingText="Validando…">Redefinir senha</SubmitButton>
        {erroGeral && <p role="alert" className="auth__alert">{erroGeral}</p>}
      </form>

      <hr className="auth__divider" />
      <p className="auth__switch">Lembrou a senha? <Link to="/login">Voltar ao login</Link></p>
    </AuthLayout>
  )
}
