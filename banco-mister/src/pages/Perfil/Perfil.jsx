import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHead from '../../components/app/PageHead'
import Avatar from '../../components/app/Avatar'
import { Field } from '../../components/auth/Field'
import SubmitButton from '../../components/auth/SubmitButton'
import { useAuth } from '../../contexts/AuthContext'
import { usuarioApi } from '../../api/usuarioApi'
import { celularValido, emailValido, formatData, maskCelular, maskCpf, mensagemErro, somenteDigitos } from '../../utils/formatters'

const FOTO_TIPOS = ['image/jpeg', 'image/png', 'image/webp']
const FOTO_MAX = 5 * 1024 * 1024 // mesmo limite do back-end (5 MB)

// Cada bloco do perfil tem o próprio estado de envio, erro e sucesso.
function useSalvar() {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  async function executar(acao, mensagemOk) {
    setErro('')
    setSucesso('')
    setEnviando(true)
    try {
      await acao()
      if (mensagemOk) setSucesso(mensagemOk)
      return true
    } catch (err) {
      setErro(mensagemErro(err))
      return false
    } finally {
      setEnviando(false)
    }
  }
  return { enviando, erro, sucesso, setErro, setSucesso, executar }
}

function Mensagens({ erro, sucesso }) {
  return (
    <>
      {erro && <p role="alert" className="auth__alert">{erro}</p>}
      {sucesso && <p role="status" className="notice">{sucesso}</p>}
    </>
  )
}

function Secao({ titulo, texto, children }) {
  return (
    <section className="card perfil__secao">
      <h2>{titulo}</h2>
      {texto && <p className="hint" style={{ marginTop: 8 }}>{texto}</p>}
      {children}
    </section>
  )
}

function Foto({ usuario, recarregarFoto }) {
  const inputRef = useRef(null)
  const { enviando, erro, sucesso, setErro, setSucesso, executar } = useSalvar()

  async function escolher(e) {
    const arquivo = e.target.files?.[0]
    e.target.value = '' // permite escolher o mesmo arquivo outra vez
    if (!arquivo) return
    setSucesso('')
    if (!FOTO_TIPOS.includes(arquivo.type)) return setErro('Use uma imagem JPG, PNG ou WebP.')
    if (arquivo.size > FOTO_MAX) return setErro('A foto deve ter no máximo 5 MB.')
    const ok = await executar(() => usuarioApi.enviarFoto(arquivo), 'Foto atualizada.')
    if (ok) await recarregarFoto()
  }

  async function remover() {
    const ok = await executar(() => usuarioApi.removerFoto(), 'Foto removida.')
    if (ok) await recarregarFoto()
  }

  return (
    <aside className="card perfil__foto">
      <Avatar nome={usuario.nome} fotoUrl={usuario.fotoUrl} tamanho={120} />
      <p className="perfil__nome">{usuario.nome}</p>
      <p className="hint" style={{ marginTop: 4 }}>{usuario.acesso === 'ADMIN' ? 'Administrador' : 'Cliente Mister'}</p>
      <input ref={inputRef} type="file" accept={FOTO_TIPOS.join(',')} onChange={escolher} hidden />
      <div className="perfil__foto-acoes">
        <button type="button" className="btn btn--outline btn--sm" disabled={enviando} onClick={() => inputRef.current?.click()}>
          {enviando ? 'Enviando…' : usuario.fotoUrl ? 'Trocar foto' : 'Adicionar foto'}
        </button>
        {usuario.fotoUrl && <button type="button" className="chip" disabled={enviando} onClick={remover}>Remover</button>}
      </div>
      <p className="hint">JPG, PNG ou WebP, até 5 MB.</p>
      <Mensagens erro={erro} sucesso={sucesso} />
    </aside>
  )
}

function DadosPessoais({ dados, recarregarPerfil }) {
  const [nome, setNome] = useState(dados.nome || '')
  const { enviando, erro, sucesso, setErro, setSucesso, executar } = useSalvar()

  async function salvar(e) {
    e.preventDefault()
    setSucesso('')
    const limpo = nome.trim()
    if (limpo.length < 3) return setErro('Informe o seu nome completo.')
    if (limpo === dados.nome) return setErro('Você não alterou o nome.')
    const ok = await executar(() => usuarioApi.atualizar({ nome: limpo }), 'Nome atualizado.')
    if (ok) await recarregarPerfil()
  }

  return (
    <Secao titulo="Dados pessoais" texto="CPF e data de nascimento não podem ser alterados. Para corrigi-los, fale com o seu especialista.">
      <form onSubmit={salvar} noValidate>
        <div className="stack" style={{ marginTop: 24 }}>
          <Field label="Nome completo" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />
          <div className="perfil__duo">
            <Field label="CPF" value={maskCpf(dados.cpf || '')} readOnly />
            <Field label="Data de nascimento" value={formatData(dados.dataDeNascimento)} readOnly />
          </div>
          <SubmitButton loading={enviando} loadingText="Salvando…">Salvar nome</SubmitButton>
        </div>
        <Mensagens erro={erro} sucesso={sucesso} />
      </form>
    </Secao>
  )
}

function Email({ dados, trocarToken }) {
  const [novo, setNovo] = useState('')
  const [senha, setSenha] = useState('')
  const { enviando, erro, sucesso, setErro, setSucesso, executar } = useSalvar()

  async function salvar(e) {
    e.preventDefault()
    setSucesso('')
    if (!emailValido(novo.trim())) return setErro('Informe um e-mail válido.')
    if (!senha) return setErro('Digite a sua senha atual para confirmar.')
    // O back-end devolve um token novo (o e-mail é o assunto do token); guardá-lo mantém a sessão.
    const ok = await executar(async () => trocarToken(await usuarioApi.alterarEmail(novo.trim(), senha)), 'E-mail alterado. Você continua conectado.')
    if (ok) { setNovo(''); setSenha('') }
  }

  return (
    <Secao titulo="E-mail de acesso" texto="É com ele que você entra na conta. Para alterar, confirme com a sua senha.">
      <form onSubmit={salvar} noValidate>
        <div className="stack" style={{ marginTop: 24 }}>
          <Field label="E-mail atual" value={dados.email || ''} readOnly />
          <Field label="Novo e-mail" type="email" autoComplete="email" placeholder="novo@email.com" value={novo} onChange={(e) => setNovo(e.target.value)} />
          <Field label="Senha atual" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
          <SubmitButton loading={enviando} loadingText="Salvando…">Alterar e-mail</SubmitButton>
        </div>
        <Mensagens erro={erro} sucesso={sucesso} />
      </form>
    </Secao>
  )
}

function Telefone({ dados, recarregarPerfil }) {
  const atual = dados.telefone?.[0] // o perfil edita o telefone principal
  const [valor, setValor] = useState(atual ? maskCelular(`${atual.ddd || ''}${atual.numero || ''}`) : '')
  const { enviando, erro, sucesso, setErro, setSucesso, executar } = useSalvar()

  async function salvar(e) {
    e.preventDefault()
    setSucesso('')
    if (!celularValido(valor)) return setErro('Informe o telefone com DDD.')
    const d = somenteDigitos(valor)
    const telefone = { ddd: d.slice(0, 2), numero: d.slice(2) }
    const ok = await executar(
      () => (atual ? usuarioApi.atualizarTelefone(atual.id, telefone) : usuarioApi.cadastrarTelefone(telefone)),
      'Telefone salvo.',
    )
    if (ok) await recarregarPerfil()
  }

  return (
    <Secao titulo="Telefone">
      <form onSubmit={salvar} noValidate>
        <div className="stack" style={{ marginTop: 24 }}>
          <Field label="Celular com DDD" type="tel" inputMode="numeric" autoComplete="tel" placeholder="(11) 98765-4321" value={valor} onChange={(e) => setValor(maskCelular(e.target.value))} />
          <SubmitButton loading={enviando} loadingText="Salvando…">{atual ? 'Salvar telefone' : 'Adicionar telefone'}</SubmitButton>
        </div>
        <Mensagens erro={erro} sucesso={sucesso} />
      </form>
    </Secao>
  )
}

function Senha({ sair }) {
  const navigate = useNavigate()
  const [nova, setNova] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const { enviando, erro, setErro, executar } = useSalvar()

  async function salvar(e) {
    e.preventDefault()
    if (nova.length < 6) return setErro('A senha deve ter pelo menos 6 caracteres.')
    if (nova !== confirmar) return setErro('As senhas não conferem.')
    const ok = await executar(() => usuarioApi.atualizar({ senha: nova }))
    // Trocar a senha invalida os tokens antigos: o cliente entra de novo com a senha nova.
    if (ok) {
      sair()
      navigate('/login', { replace: true, state: { aviso: 'Senha alterada. Entre novamente com a nova senha.' } })
    }
  }

  return (
    <Secao titulo="Senha" texto="Ao alterar a senha, você será desconectado e precisará entrar de novo.">
      <form onSubmit={salvar} noValidate>
        <div className="stack" style={{ marginTop: 24 }}>
          <Field label="Nova senha" type="password" autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} />
          <Field label="Confirmar nova senha" type="password" autoComplete="new-password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} />
          <SubmitButton loading={enviando} loadingText="Salvando…">Alterar senha</SubmitButton>
        </div>
        {erro && <p role="alert" className="auth__alert">{erro}</p>}
      </form>
    </Secao>
  )
}

export default function Perfil() {
  const { usuario, sair, trocarToken, recarregarPerfil, recarregarFoto } = useAuth()
  const dados = usuario?.dados

  return (
    <>
      <PageHead eyebrow="Perfil" title="Seus dados">Mantenha as suas informações de contato e de acesso sempre atualizadas.</PageHead>

      {!dados ? (
        <p className="state">{usuario?.carregandoPerfil ? 'Carregando…' : 'Não foi possível carregar o seu perfil. Atualize a página.'}</p>
      ) : (
        <div className="perfil">
          <Foto usuario={usuario} recarregarFoto={recarregarFoto} />
          <div className="perfil__secoes">
            <DadosPessoais dados={dados} recarregarPerfil={recarregarPerfil} />
            <Email dados={dados} trocarToken={trocarToken} />
            <Telefone dados={dados} recarregarPerfil={recarregarPerfil} />
            <Senha sair={sair} />
          </div>
        </div>
      )}
    </>
  )
}
