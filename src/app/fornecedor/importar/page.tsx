import type { Metadata } from 'next'
import Link from 'next/link'
import { fornecedorDoUsuario } from '@/lib/ofertas/escrita'
import { usuarioAtual } from '@/lib/sessao'
import { AcessoNegado } from '../AcessoNegado'
import estilos from '../fornecedor.module.css'
import { ImportarCsv } from './ImportarCsv'

export const metadata: Metadata = { title: 'Importar ofertas por CSV' }

export default async function ImportarPage() {
  if (fornecedorDoUsuario(await usuarioAtual()) === null) return <AcessoNegado />

  return (
    <div className={estilos.painel}>
      <p>
        <Link href="/fornecedor">← Voltar ao painel</Link>
      </p>
      <h1>Importar ofertas por CSV</h1>
      <p>
        Envie o catálogo em um arquivo CSV. Antes de gravar você vê o que cada linha vai virar: <strong>nova</strong>,{' '}
        <strong>atualiza</strong> (mesmo nome de uma oferta sua, sem diferenciar maiúsculas nem acentos) ou <strong>erro</strong>.
      </p>
      <p>
        As colunas são nome, marca, categoria, unidade, preco e estoque, nessa ordem. A <strong>marca</strong> é opcional: o
        arquivo sem essa coluna também é aceito, e aí a marca já gravada de cada oferta fica como está. Não sabe por onde
        começar?{' '}
        <a href="/exemplo-ofertas.csv" download>Baixe o arquivo de exemplo</a>.
      </p>
      <ImportarCsv />
    </div>
  )
}
