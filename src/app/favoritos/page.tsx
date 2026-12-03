import type { Metadata } from 'next'
import { EmConstrucao } from '@/components/EmConstrucao'

export const metadata: Metadata = { title: 'Favoritos' }

export default function FavoritosPage() {
  return <EmConstrucao titulo="Favoritos" descricao="Aqui ficam as ofertas que você salvou para comprar depois." />
}
