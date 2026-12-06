import { Check } from 'lucide-react'
import estilos from './ui.module.css'

/** Selo verde "Menor preço": o verde só significa economia. */
export function SeloMenorPreco() {
  return (
    <span className={estilos.selo}>
      <Check aria-hidden="true" size={14} strokeWidth={2.5} />
      Menor preço
    </span>
  )
}
