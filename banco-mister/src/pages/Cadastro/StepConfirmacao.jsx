import { Link } from 'react-router-dom'
import SubmitButton from '../../components/auth/SubmitButton'
import { Check } from '../../components/icons'

export default function StepConfirmacao() {
  return (
    <>
      <p className="auth__eyebrow">Cadastro Mister · 03 de 03</p>
      <h1>Sua conta foi criada com sucesso.</h1>
      <p className="auth__lead" style={{ marginBottom: 36 }}>
        Seja bem-vindo ao Mister. Seus dados foram registrados e a sua conta já está pronta para uso.
      </p>
      <div className="next-steps">
        <p className="auth__eyebrow">Próximo passo</p>
        <div className="next-steps__item">
          <span className="next-steps__icon"><Check /></span>
          <div>
            <h3>Acesse a sua conta</h3>
            <p>Entre com o e-mail e a senha que você cadastrou para ver o seu painel, movimentar o saldo e começar a investir.</p>
          </div>
        </div>
      </div>
      <SubmitButton as={Link} to="/login">Acessar minha conta</SubmitButton>
      <p className="auth__switch" style={{ marginTop: 24 }}><Link to="/">Voltar ao início</Link></p>
    </>
  )
}
