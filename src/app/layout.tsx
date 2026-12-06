import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Mono, IBM_Plex_Sans, Inter } from 'next/font/google'
import { Cabecalho } from '@/components/Cabecalho'
import { FaixaDemo } from '@/components/FaixaDemo'
import { modoSomenteLeitura } from '@/lib/demo'
import { usuarioAtual } from '@/lib/sessao'
import './globals.css'

// Fontes baixadas no build e servidas do próprio site (sem pedido ao Google em tempo de execução).
const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--fonte-inter', display: 'swap' })
const plexSans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['600', '700'], variable: '--fonte-plex-sans', display: 'swap' })
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['500'], variable: '--fonte-plex-mono', display: 'swap' })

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
    <html lang="pt-BR" className={`${inter.variable} ${plexSans.variable} ${plexMono.variable}`}>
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
