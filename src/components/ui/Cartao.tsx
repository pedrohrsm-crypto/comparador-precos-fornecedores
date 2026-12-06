import type { ComponentProps } from 'react'
import estilos from './ui.module.css'

/** Moldura de cartão: raio de 16 px, sombra suave no claro e borda no escuro. */
export function Cartao({ className, ...resto }: ComponentProps<'div'>) {
  return <div {...resto} className={[estilos.cartao, className].filter(Boolean).join(' ')} />
}
