import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import estilos from './fornecedor.module.css'

/** "Voltar ao painel": o link de saída das telas de nova oferta, edição e importação. */
export function VoltarAoPainel() {
  return (
    <p>
      <Link href="/fornecedor" className={estilos.voltar}>
        <ArrowLeft aria-hidden="true" size="1.25rem" strokeWidth={1.75} />
        Voltar ao painel
      </Link>
    </p>
  )
}
