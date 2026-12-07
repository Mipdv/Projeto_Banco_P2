import { useMemo, useState } from 'react'
import PageHead from '../../components/app/PageHead'
import { Field } from '../../components/auth/Field'
import { adminApi } from '../../api/adminApi'
import { useAuth } from '../../contexts/AuthContext'
import { useRequest } from '../../hooks/useRequest'
import { cpfOculto, formatDataHora, maskCelular, mensagemErro } from '../../utils/formatters'

const ACESSOS = ['USER', 'ADMIN']
const ROTULO = { USER: 'Cliente', ADMIN: 'Administrador' }

function Usuarios() {
  const { usuario } = useAuth()
  const { data, loading, error, reload } = useRequest(adminApi.usuarios)
  const [busca, setBusca] = useState('')
  const [pendente, setPendente] = useState(null) // { id, acesso }: troca aguardando confirmação
  const [salvando, setSalvando] = useState(false)
  const [msg, setMsg] = useState({ tipo: '', texto: '' })

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return (data || []).filter((u) => !q || `${u.nome} ${u.email}`.toLowerCase().includes(q))
  }, [data, busca])

  async function confirmar() {
    setSalvando(true)
    setMsg({ tipo: '', texto: '' })
    try {
      await adminApi.alterarAcesso(pendente.id, pendente.acesso)
      setMsg({ tipo: 'ok', texto: 'Acesso alterado.' })
      setPendente(null)
      await reload()
    } catch (err) {
      setMsg({ tipo: 'erro', texto: mensagemErro(err) })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <div className="admin__barra">
        <Field label="Buscar por nome ou e-mail" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <button type="button" className="chip" onClick={reload}>Atualizar</button>
      </div>
      {msg.texto && <p role={msg.tipo === 'erro' ? 'alert' : 'status'} className={msg.tipo === 'erro' ? 'auth__alert' : 'notice'}>{msg.texto}</p>}
      {loading && <p className="state">Carregando…</p>}
      {error && <p className="state state--error">{error} <button type="button" onClick={reload}>Tentar de novo</button></p>}
      {data && (
        <div className="tabela-wrap">
          <table className="tabela">
            <thead><tr><th>Nome</th><th>E-mail</th><th>CPF</th><th>Acesso</th></tr></thead>
            <tbody>
              {lista.map((u) => {
                const id = u.id ?? u.Id
                const proprio = id === usuario?.dados?.id
                const emTroca = pendente?.id === id
                return (
                  <tr key={id}>
                    <td data-label="Nome">{u.nome}{proprio && <span className="tag-voce"> você</span>}</td>
                    <td data-label="E-mail">{u.email}</td>
                    <td data-label="CPF">{cpfOculto(u.cpf)}</td>
                    <td data-label="Acesso">
                      <div className="tabela__acesso">
                        <select
                          aria-label={`Acesso de ${u.nome}`}
                          value={emTroca ? pendente.acesso : u.acesso}
                          disabled={proprio || salvando}
                          title={proprio ? 'Você não pode alterar o seu próprio acesso.' : undefined}
                          onChange={(e) => { setMsg({ tipo: '', texto: '' }); setPendente(e.target.value === u.acesso ? null : { id, acesso: e.target.value }) }}
                        >
                          {ACESSOS.map((a) => <option key={a} value={a}>{ROTULO[a]}</option>)}
                        </select>
                        {emTroca && (
                          <>
                            <button type="button" className="chip" disabled={salvando} onClick={confirmar}>{salvando ? 'Salvando…' : 'Confirmar'}</button>
                            <button type="button" className="chip" disabled={salvando} onClick={() => setPendente(null)}>Cancelar</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {lista.length === 0 && <p className="state">Nenhum usuário encontrado.</p>}
        </div>
      )}
      {data && <p className="hint">{lista.length} de {data.length} usuários. O CPF aparece parcialmente de propósito.</p>}
    </>
  )
}

function Contatos() {
  const { data, loading, error, reload } = useRequest(adminApi.contatos)
  return (
    <>
      <div className="admin__barra admin__barra--fim">
        <button type="button" className="chip" onClick={reload}>Atualizar</button>
      </div>
      {loading && <p className="state">Carregando…</p>}
      {error && <p className="state state--error">{error} <button type="button" onClick={reload}>Tentar de novo</button></p>}
      {data && data.length === 0 && <p className="state">Nenhum pedido de contato ainda.</p>}
      {data && data.length > 0 && (
        <div className="tabela-wrap">
          <table className="tabela">
            <thead><tr><th>Recebido em</th><th>E-mail</th><th>Telefone</th></tr></thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id}>
                  <td data-label="Recebido em">{formatDataHora(c.criadoEm)}</td>
                  <td data-label="E-mail"><a href={`mailto:${c.email}`}>{c.email}</a></td>
                  <td data-label="Telefone"><a href={`tel:+55${c.telefone}`}>{maskCelular(c.telefone)}</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

export default function Admin() {
  const [aba, setAba] = useState('usuarios')
  return (
    <>
      <PageHead eyebrow="Administração" title="Painel administrativo">Gerencie quem tem acesso à plataforma e acompanhe os pedidos de contato do site.</PageHead>
      <div className="tabs" role="group" aria-label="Seção">
        <button type="button" aria-pressed={aba === 'usuarios'} onClick={() => setAba('usuarios')}>Usuários</button>
        <button type="button" aria-pressed={aba === 'contatos'} onClick={() => setAba('contatos')}>Pedidos de contato</button>
      </div>
      {aba === 'usuarios' ? <Usuarios /> : <Contatos />}
    </>
  )
}
