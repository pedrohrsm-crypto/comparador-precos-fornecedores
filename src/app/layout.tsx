import type { Metadata, Viewport } from 'next'
import { Cabecalho } from '@/components/Cabecalho'
import { FaixaDemo } from '@/components/FaixaDemo'
import { modoSomenteLeitura } from '@/lib/demo'
import { usuarioAtual } from '@/lib/sessao'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Comparador de Preços de Fornecedores',
    template: '%s · Comparador de Preços',
  },
  description:
    'Demonstração: compare o preço do mesmo produto entre fornecedores, mesmo quando cada um escreve o nome de um jeito.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const usuario = await usuarioAtual()
  return (
    <html lang="pt-BR">
      <body>
        <a href="#conteudo" className="pular-para-conteudo">
          Pular para o conteúdo
        </a>
        {modoSomenteLeitura() && <FaixaDemo />}
        <Cabecalho usuario={usuario} />
        <main id="conteudo" className="conteudo">
          {children}
        </main>
      </body>
    </html>
  )
}
