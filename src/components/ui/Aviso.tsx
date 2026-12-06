import type { ReactNode } from 'react'

type Props = { children: ReactNode; alerta?: boolean; testId?: string }

/** Aviso com marca-texto na lateral. `alerta` marca o texto como anúncio imediato (`role="alert"`). */
export function Aviso({ children, alerta = false, testId }: Props) {
  return (
    <p className="aviso" role={alerta ? 'alert' : undefined} data-testid={testId}>
      {children}
    </p>
  )
}
