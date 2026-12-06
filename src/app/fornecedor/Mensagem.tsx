import { CircleAlert, CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import estilos from './fornecedor.module.css'

type Props = { tipo: 'sucesso' | 'erro'; children: ReactNode }

/**
 * Resposta de uma ação do painel: ícone + frase. O sucesso usa o verde (sucesso), o erro usa o vermelho de erro com
 * ícone próprio, para a diferença não depender só da cor. `role` anuncia na hora: `status` no sucesso, `alert` no erro.
 */
export function Mensagem({ tipo, children }: Props) {
  const Icone = tipo === 'erro' ? CircleAlert : CircleCheck
  return (
    <p role={tipo === 'erro' ? 'alert' : 'status'} className={`${estilos.mensagem} ${estilos[tipo]}`}>
      <Icone aria-hidden="true" size="1.25rem" strokeWidth={1.75} />
      <span>{children}</span>
    </p>
  )
}
