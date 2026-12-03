import type { Metadata } from 'next'
import { EmConstrucao } from '@/components/EmConstrucao'

export const metadata: Metadata = { title: 'Comparar' }

export default function CompararPage() {
  return <EmConstrucao titulo="Comparar preços" descricao="Aqui você vai ver as ofertas do mesmo produto agrupadas, do menor para o maior preço." />
}
