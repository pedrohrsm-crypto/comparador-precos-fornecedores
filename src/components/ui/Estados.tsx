import { SearchX } from 'lucide-react'
import type { ReactNode } from 'react'
import estilos from './ui.module.css'

type PropsVazio = { titulo: string; children?: ReactNode; acao?: ReactNode; testId?: string }

/** Estado vazio: ícone, frase e (quando houver) a saída. Componente de servidor: funciona sem JavaScript. */
export function EstadoVazio({ titulo, children, acao, testId }: PropsVazio) {
  return (
    <div className={estilos.estado} data-testid={testId}>
      <SearchX size="1.5rem" strokeWidth={1.75} aria-hidden="true" />
      <div>
        <p className={estilos.estadoTitulo}>{titulo}</p>
        {children}
        {acao && <div className={estilos.estadoAcao}>{acao}</div>}
      </div>
    </div>
  )
}
