'use client'

import { RotateCcw, TriangleAlert } from 'lucide-react'
import { useEffect } from 'react'
import estilos from './ui.module.css'

/** Estado de erro: uma frase e "Tentar de novo". `aoTentar` refaz a renderização do trecho que falhou. */
export function EstadoErro({ aoTentar }: { aoTentar: () => void }) {
  return (
    <div className={estilos.estado} role="alert" data-testid="estado-erro">
      <TriangleAlert size="1.5rem" strokeWidth={1.75} aria-hidden="true" className={estilos.iconeErro} />
      <div>
        <p className={estilos.estadoTitulo}>Não foi possível carregar esta tela.</p>
        <p className="texto-suave">Nada foi alterado. Tente de novo; se continuar, volte daqui a pouco.</p>
        <div className={estilos.estadoAcao}>
          <button type="button" className="botao botao-secundario" onClick={aoTentar}>
            <RotateCcw size="1.25rem" strokeWidth={1.75} aria-hidden="true" />
            Tentar de novo
          </button>
        </div>
      </div>
    </div>
  )
}

/** Corpo dos `error.tsx` do comprador: o erro não se perde (vai para o console, com o digest do log do servidor). */
export function ErroDaRota({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])
  return <EstadoErro aoTentar={retry} />
}
