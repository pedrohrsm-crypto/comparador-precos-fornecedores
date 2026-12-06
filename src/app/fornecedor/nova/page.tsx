import type { Metadata } from 'next'
import { banco } from '@/lib/db'
import { fornecedorDoUsuario, listarCategorias } from '@/lib/ofertas/escrita'
import { usuarioAtual } from '@/lib/sessao'
import { AcessoNegado } from '../AcessoNegado'
import { criarOfertaAcao } from '../acoes'
import { FormularioOferta } from '../FormularioOferta'
import estilos from '../fornecedor.module.css'
import { VoltarAoPainel } from '../Voltar'
import { VALORES_VAZIOS } from '../tipos'

export const metadata: Metadata = { title: 'Nova oferta' }

export default async function NovaOfertaPage() {
  if (fornecedorDoUsuario(await usuarioAtual()) === null) return <AcessoNegado />

  return (
    <div className={estilos.painel}>
      <VoltarAoPainel />
      <h1>Nova oferta</h1>
      <FormularioOferta
        acao={criarOfertaAcao}
        inicial={{ erros: {}, geral: null, valores: VALORES_VAZIOS }}
        categorias={listarCategorias(banco())}
        rotuloDoBotao="Criar oferta"
      />
    </div>
  )
}
