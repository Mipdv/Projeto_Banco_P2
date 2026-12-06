import { useEffect, useId, useRef } from 'react'

// Modal sobre o <dialog> nativo: o navegador cuida do foco, do Esc e do fundo bloqueado.
// O conteúdo só é montado enquanto aberto, então o formulário volta limpo a cada abertura.
export default function Modal({ aberto, onFechar, titulo, children }) {
  const ref = useRef(null)
  const tituloId = useId()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (aberto && !d.open) d.showModal()
    if (!aberto && d.open) d.close()
  }, [aberto])

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={tituloId}
      onClose={onFechar}
      onClick={(e) => { if (e.target === ref.current) onFechar() }} // clique no fundo escurecido
    >
      {aberto && (
        <div className="modal__box">
          <button type="button" className="modal__close" onClick={onFechar} aria-label="Fechar">×</button>
          <h2 id={tituloId} className="modal__title">{titulo}</h2>
          {children}
        </div>
      )}
    </dialog>
  )
}
