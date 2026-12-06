import type { ComponentProps, ReactNode } from 'react'
import estilos from './ui.module.css'

type Props = { id: string; rotulo: ReactNode; erro?: string } & Omit<ComponentProps<'input'>, 'id'>

/** Campo de formulário: rótulo acima, input branco com contorno, erro com ícone e texto sob o campo. */
export function Campo({ id, rotulo, erro, className, ...resto }: Props) {
  const idErro = `${id}-erro`
  return (
    <div className={estilos.campo}>
      <label htmlFor={id}>{rotulo}</label>
      <input
        {...resto}
        id={id}
        className={[estilos.entrada, className].filter(Boolean).join(' ')}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? idErro : undefined}
      />
      {erro && (
        <p id={idErro} className={estilos.erro}>
          <span aria-hidden="true">⚠</span> {erro}
        </p>
      )}
    </div>
  )
}
