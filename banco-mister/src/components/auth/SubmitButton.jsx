import { ArrowRight } from '../icons'

export default function SubmitButton({ children, loading = false, loadingText = 'Enviando…', as: Tag = 'button', ...props }) {
  return (
    <Tag className="auth-btn" disabled={loading} {...props}>
      <span>{loading ? loadingText : children}</span>
      <ArrowRight />
    </Tag>
  )
}
