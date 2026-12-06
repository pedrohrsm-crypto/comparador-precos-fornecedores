import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

type Variante = 'primario' | 'secundario'

const classe = (variante: Variante, extra?: string) =>
  ['botao', variante === 'secundario' && 'botao-secundario', extra].filter(Boolean).join(' ')

type PropsLink = { href: string; variante?: Variante; className?: string; children: ReactNode } & Omit<
  ComponentProps<typeof Link>,
  'href' | 'className' | 'children'
>

/** Link com cara de botão. O visual mora em `.botao` (globals.css): primário em tinta, secundário com contorno. */
export function BotaoLink({ variante = 'primario', className, ...resto }: PropsLink) {
  return <Link {...resto} className={classe(variante, className)} />
}

type PropsBotao = { variante?: Variante } & ComponentProps<'button'>

/** `<button>` com o mesmo visual. O tipo padrão é `button`; envio de formulário precisa de `type="submit"`. */
export function Botao({ variante = 'primario', className, type = 'button', ...resto }: PropsBotao) {
  return <button {...resto} type={type} className={classe(variante, className)} />
}
