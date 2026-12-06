'use client'

import { RotateCcw, SearchX, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import estilos from './ui.module.css'

const ICONE = { size: '1.5rem', strokeWidth: 1.75, 'aria-hidden': true } as const

type PropsVazio = { titulo: string; children?: ReactNode; acao?: ReactNode; testId?: string }

/** Estado vazio: ícone, frase e (quando houver) a saída. */
export function EstadoVazio({ titulo, children, acao, testId }: PropsVazio) {
  return (
    <div className={estilos.estado} data-testid={testId}>
      <SearchX {...ICONE} />
      <div>
        <p className={estilos.estadoTitulo}>{titulo}</p>
        {children}
        {acao && <div className={estilos.estadoAcao}>{acao}</div>}
      </div>
    </div>
  )
}

/** Estado de erro: uma frase e "Tentar de novo". `aoTentar` refaz a renderização do trecho que falhou. */
export function EstadoErro({ aoTentar }: { aoTentar: () => void }) {
  return (
    <div className={estilos.estado} role="alert" data-testid="estado-erro">
      <TriangleAlert {...ICONE} className={estilos.iconeErro} />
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
