import { iniciais } from '../../utils/formatters'

// Foto de perfil redonda; sem foto, mostra as iniciais do nome.
export default function Avatar({ nome, fotoUrl, tamanho = 36 }) {
  const estilo = { width: tamanho, height: tamanho, fontSize: Math.round(tamanho * 0.38) }
  return fotoUrl
    ? <img className="avatar" src={fotoUrl} alt="" style={estilo} />
    : <span className="avatar avatar--iniciais" style={estilo} aria-hidden="true">{iniciais(nome) || '·'}</span>
}
