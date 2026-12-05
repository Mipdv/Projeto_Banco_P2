import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Ao trocar de página: vai para o topo. Se o link tem #ancora (ex.: /#contato), rola até a seção.
export default function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1))
      const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 50)
      return () => clearTimeout(t)
    }
    window.scrollTo(0, 0)
    return undefined
  }, [pathname, hash])
  return null
}
