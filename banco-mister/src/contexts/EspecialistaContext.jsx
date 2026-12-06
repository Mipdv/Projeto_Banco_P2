import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import EspecialistaModal from '../components/EspecialistaModal'

const EspecialistaContext = createContext({ abrirEspecialista: () => {} })

// Mantém um único modal "Fale com um especialista" para o site todo (topbar, botão da home e rodapé).
export function EspecialistaProvider({ children }) {
  const [aberto, setAberto] = useState(false)
  const abrirEspecialista = useCallback(() => setAberto(true), [])
  const value = useMemo(() => ({ abrirEspecialista }), [abrirEspecialista])
  return (
    <EspecialistaContext.Provider value={value}>
      {children}
      <EspecialistaModal aberto={aberto} onFechar={() => setAberto(false)} />
    </EspecialistaContext.Provider>
  )
}

export const useEspecialista = () => useContext(EspecialistaContext)
