import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHead from '../../components/app/PageHead'
import Avatar from '../../components/app/Avatar'
import { Field, SelectField } from '../../components/auth/Field'
import SubmitButton from '../../components/auth/SubmitButton'
import { useAuth } from '../../contexts/AuthContext'
import { usuarioApi } from '../../api/usuarioApi'
import { celularValido, emailValido, formatData, maskCelular, maskCep, maskCpf, mensagemErro, somenteDigitos } from '../../utils/formatters'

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

const UFS = ['Selecione', 'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO']

function Endereco({ dados, recarregarPerfil }) {
  const atual = dados.endereco?.[0] // o perfil edita o endereço principal
  const [form, setForm] = useState({
    cep: atual?.cep || '',
    rua: atual?.rua || '',
    numero: atual?.numero != null ? String(atual.numero) : '',
    complemento: atual?.complemento || '',
    cidade: atual?.cidade || '',
    estado: atual?.estado || 'Selecione',
  })
  const [erros, setErros] = useState({})
  const { enviando, erro, sucesso, executar } = useSalvar()
  const set = (campo, mask = (v) => v) => (e) => setForm({ ...form, [campo]: mask(e.target.value) })

  async function salvar(e) {
    e.preventDefault()
    const novos = {}
    if (somenteDigitos(form.cep).length !== 8) novos.cep = 'Informe um CEP com 8 dígitos.'
    if (form.rua.trim().length < 2) novos.rua = 'Informe a rua.'
    if (!form.numero || Number(form.numero) < 1) novos.numero = 'Informe o número.'
    if (form.cidade.trim().length < 2) novos.cidade = 'Informe a cidade.'
    if (form.estado === 'Selecione') novos.estado = 'Escolha o estado.'
    setErros(novos)
    if (Object.keys(novos).length) return
    const endereco = {
      cep: form.cep,
      rua: form.rua.trim(),
      numero: Number(form.numero),
      complemento: form.complemento.trim(),
      cidade: form.cidade.trim(),
      estado: form.estado,
    }
    const ok = await executar(
      () => (atual ? usuarioApi.atualizarEndereco(atual.id, endereco) : usuarioApi.cadastrarEndereco(endereco)),
      'Endereço salvo.',
    )
    if (ok) await recarregarPerfil()
  }

  return (
    <Secao titulo="Endereço" texto="Usado para correspondências e para o seu especialista.">
      <form onSubmit={salvar} noValidate>
        <div className="stack" style={{ marginTop: 24 }}>
          <div className="perfil__duo">
            <Field label="CEP" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" value={form.cep} error={erros.cep} onChange={set('cep', maskCep)} />
            <Field label="Número" inputMode="numeric" autoComplete="off" value={form.numero} error={erros.numero} onChange={set('numero', (v) => v.replace(/\D/g, '').slice(0, 9))} />
          </div>
          <Field label="Rua" autoComplete="address-line1" value={form.rua} error={erros.rua} onChange={set('rua')} />
          <Field label="Complemento (opcional)" maxLength={10} placeholder="Ex.: apto 2" value={form.complemento} onChange={set('complemento')} />
          <div className="perfil__duo">
            <Field label="Cidade" autoComplete="address-level2" maxLength={150} value={form.cidade} error={erros.cidade} onChange={set('cidade')} />
            <div>
              <SelectField label="Estado" options={UFS} value={form.estado} onChange={set('estado')} />
              {erros.estado && <p className="field__error" role="alert">{erros.estado}</p>}
            </div>
          </div>
          <SubmitButton loading={enviando} loadingText="Salvando…">{atual ? 'Salvar endereço' : 'Adicionar endereço'}</SubmitButton>
        </div>
        <Mensagens erro={erro} sucesso={sucesso} />
      </form>
    </Secao>
  )
}

function ExcluirConta({ dados, sair }) {
  const navigate = useNavigate()
  const [aberto, setAberto] = useState(false)
  const [email, setEmail] = useState('')
  const { enviando, erro, executar } = useSalvar()
  const confere = email.trim().toLowerCase() === (dados.email || '').toLowerCase()

  async function excluir(e) {
    e.preventDefault()
    if (!confere) return
    const ok = await executar(() => usuarioApi.excluirConta(dados.email))
    if (ok) {
      sair()
      navigate('/login', { replace: true, state: { aviso: 'Sua conta foi excluída.' } })
    }
  }

  return (
    <Secao titulo="Excluir conta" texto="Remove o seu cadastro, a conta bancária, o extrato e a carteira de ações. Essa ação não pode ser desfeita.">
      {!aberto ? (
        <button type="button" className="btn btn--danger btn--sm" style={{ marginTop: 24 }} onClick={() => setAberto(true)}>Quero excluir a minha conta</button>
      ) : (
        <form onSubmit={excluir} noValidate>
          <div className="stack" style={{ marginTop: 24 }}>
            <Field label={`Digite ${dados.email} para confirmar`} autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
            <div className="perfil__foto-acoes" style={{ justifyContent: 'flex-start' }}>
              <button type="submit" className="btn btn--danger btn--sm" disabled={!confere || enviando}>{enviando ? 'Excluindo…' : 'Excluir definitivamente'}</button>
              <button type="button" className="chip" disabled={enviando} onClick={() => { setAberto(false); setEmail('') }}>Cancelar</button>
            </div>
          </div>
          {erro && <p role="alert" className="auth__alert">{erro}</p>}
        </form>
      )}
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
            <Endereco dados={dados} recarregarPerfil={recarregarPerfil} />
            <Senha sair={sair} />
            <ExcluirConta dados={dados} sair={sair} />
          </div>
        </div>
      )}
    </>
  )
}
