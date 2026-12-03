import type { Metadata } from 'next'
import { EmConstrucao } from '@/components/EmConstrucao'

export const metadata: Metadata = { title: 'Painel do fornecedor' }

export default function FornecedorPage() {
  return <EmConstrucao titulo="Painel do fornecedor" descricao="Aqui o fornecedor publica e atualiza produtos, preço e estoque." />
}
