import { useCallback, useEffect, useState } from 'react'
import { mensagemErro } from '../utils/formatters'

// Executa uma chamada ao carregar a tela. Devolve { data, loading, error, reload }.
export function useRequest(fn) {
  const [state, setState] = useState({ data: null, loading: true, error: '' })

  const run = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }))
    try {
      setState({ data: await fn(), loading: false, error: '' })
    } catch (err) {
      setState({ data: null, loading: false, error: mensagemErro(err) })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { run() }, [run])
  return { ...state, reload: run }
}
