import type { ComponentProps, ReactNode } from 'react'
import estilos from './ui.module.css'

type Props = { id: string; rotulo: ReactNode; erro?: string; dica?: ReactNode } & Omit<ComponentProps<'input'>, 'id'>

/** Campo de formulário: rótulo acima, input branco com contorno, dica opcional e erro com ícone e texto sob o campo. */
export function Campo({ id, rotulo, erro, dica, className, ...resto }: Props) {
  const idErro = `${id}-erro`
  const idDica = `${id}-dica`
  const descricao = [erro ? idErro : null, dica ? idDica : null].filter(Boolean).join(' ') || undefined
  return (
    <div className={estilos.campo}>
      <label htmlFor={id}>{rotulo}</label>
      <input
        {...resto}
        id={id}
        className={[estilos.entrada, className].filter(Boolean).join(' ')}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao}
      />
      {dica && (
        <p id={idDica} className={estilos.dica}>
          {dica}
        </p>
      )}
      {erro && (
        <p id={idErro} className={estilos.erro}>
          <span aria-hidden="true">⚠</span> {erro}
        </p>
      )}
    </div>
  )
}
