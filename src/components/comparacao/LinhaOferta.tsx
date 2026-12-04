import { semEstoque } from '@/lib/comparacao'
import { formatarCentavos } from '@/lib/dinheiro'
import type { OfertaComFornecedor } from '@/lib/ofertas/leitura'
import { AcoesOferta } from './AcoesOferta'
import estilos from './comparacao.module.css'
import type { ContextoComprador } from './tipos'

const quantidade = new Intl.NumberFormat('pt-BR')

type Props = { oferta: OfertaComFornecedor; menorPreco: boolean; contexto: ContextoComprador }

/**
 * Uma oferta dentro do cartão do grupo. Linha de tabela na tela larga; cartão empilhado abaixo de
 * 40rem (os rótulos vêm de `data-rotulo`). Os `role` explícitos mantêm a semântica de tabela para
 * leitores de tela quando o CSS troca o `display`.
 */
export function LinhaOferta({ oferta, menorPreco, contexto }: Props) {
  const esgotada = semEstoque(oferta)
  const classes = [estilos.linha, menorPreco ? estilos.linhaMenorPreco : '', esgotada ? estilos.linhaSemEstoque : '']
    .filter(Boolean)
    .join(' ')
  return (
    <tr role="row" className={classes} data-testid="oferta" data-menor-preco={menorPreco ? 'sim' : undefined}>
      <td role="cell" data-rotulo="Fornecedor" className={estilos.fornecedor}>
        {oferta.fornecedorNome}
      </td>
      <td role="cell" data-rotulo="Cidade/UF" className={estilos.semQuebra}>
        {oferta.cidade}/{oferta.uf}
      </td>
      <td role="cell" data-rotulo="Como o fornecedor escreveu" data-testid="nome-oferta">
        {oferta.nome}
      </td>
      <td role="cell" data-rotulo="Preço" className={estilos.preco}>
        <span>
          <span data-testid="preco">{formatarCentavos(oferta.precoCentavos)}</span>
          {menorPreco && <span className={estilos.seloMenorPreco}>Menor preço</span>}
        </span>
      </td>
      <td role="cell" data-rotulo="Estoque" className={estilos.semQuebra}>
        {esgotada ? (
          <span className={estilos.seloSemEstoque}>Sem estoque</span>
        ) : (
          `${quantidade.format(oferta.estoque)} ${oferta.unidade}`
        )}
      </td>
      <td role="cell" data-rotulo="Ações">
        <AcoesOferta oferta={oferta} contexto={contexto} />
      </td>
    </tr>
  )
}
