'use client'

import { useEffect } from 'react'
import { EstadoErro } from '@/components/ui/Estados'

export default function Erro({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // O erro não se perde: vai para o console do navegador, com o digest que casa com o log do servidor.
    console.error(error)
  }, [error])
  return <EstadoErro aoTentar={retry} />
}
