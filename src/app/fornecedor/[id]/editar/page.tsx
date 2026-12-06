import type { Metadata } from 'next'
import { Trash2 } from 'lucide-react'
import { notFound } from 'next/navigation'
import { Botao } from '@/components/ui/Botao'
import { banco } from '@/lib/db'
import { buscarOfertaDoFornecedor, fornecedorDoUsuario, listarCategorias } from '@/lib/ofertas/escrita'
import { precoParaCampo } from '@/lib/ofertas/apresentacao'
import { lerIdDePerfil, usuarioAtual } from '@/lib/sessao'
import { AcessoNegado } from '../../AcessoNegado'
import { editarOfertaAcao, excluirOfertaAcao } from '../../acoes'
import { FormularioOferta } from '../../FormularioOferta'
import estilos from '../../fornecedor.module.css'
import { VoltarAoPainel } from '../../Voltar'

export const metadata: Metadata = { title: 'Editar oferta' }

type Props = { params: Promise<{ id: string }> }

export default async function EditarOfertaPage({ params }: Props) {
  const fornecedorId = fornecedorDoUsuario(await usuarioAtual())
  if (fornecedorId === null) return <AcessoNegado />

  // `lerIdDePerfil` é a leitura de "inteiro positivo" da fundação; serve também para o id da rota.
  const id = lerIdDePerfil((await params).id)
  // Oferta que não existe e oferta de outro fornecedor dão a mesma resposta: 404.
  const oferta = id === null ? null : buscarOfertaDoFornecedor(banco(), fornecedorId, id)
  if (id === null || oferta === null) notFound()

  return (
    <div className={estilos.painel}>
      <VoltarAoPainel />
      <h1>Editar oferta</h1>
      <FormularioOferta
        acao={editarOfertaAcao.bind(null, id)}
        inicial={{
          erros: {},
          geral: null,
          valores: {
            nome: oferta.nome,
            marca: oferta.marca ?? '',
            categoria: oferta.categoria,
            unidade: oferta.unidade,
            preco: precoParaCampo(oferta.precoCentavos),
            estoque: String(oferta.estoque),
          },
        }}
        categorias={listarCategorias(banco())}
        rotuloDoBotao="Salvar alterações"
      />

      <details className={estilos.perigo}>
        <summary>
          <Trash2 aria-hidden="true" size="1.25rem" strokeWidth={1.75} />
          Excluir esta oferta
        </summary>
        <p>A oferta sai da comparação e dos favoritos de quem a salvou. Isto não pode ser desfeito.</p>
        <form action={excluirOfertaAcao.bind(null, id)}>
          <Botao type="submit" variante="secundario" className={estilos.botaoPerigo}>
            Excluir definitivamente
          </Botao>
        </form>
      </details>
    </div>
  )
}
