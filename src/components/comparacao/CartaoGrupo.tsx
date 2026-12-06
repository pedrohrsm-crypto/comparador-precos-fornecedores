import { ehMenorPreco, type Grupo } from '@/lib/comparacao'
import { formatarCentavos } from '@/lib/dinheiro'
import type { OfertaComFornecedor } from '@/lib/ofertas/leitura'
import estilos from './comparacao.module.css'
import { economiaDaLinha, percentual } from './economia'
import { LinhaOferta } from './LinhaOferta'
import type { ContextoComprador } from './tipos'

type Props = { grupo: Grupo<OfertaComFornecedor>; contexto: ContextoComprador }

function plural(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`
}

/** Um produto: as ofertas dos fornecedores, do menor para o maior preço, e a economia. */
export function CartaoGrupo({ grupo, contexto }: Props) {
  const idTitulo = `grupo-${grupo.chave}`
  // Em empate no menor preço todas as linhas empatadas levam o selo, mas a economia aparece só na primeira.
  const primeiraDoMenorPreco = grupo.ofertas.findIndex((oferta) => ehMenorPreco(grupo, oferta))
  return (
    <article className={estilos.cartao} aria-labelledby={idTitulo} data-testid="grupo">
      <header className={estilos.cabecalho}>
        <div className={estilos.titulo}>
          <h2 id={idTitulo}>{grupo.nome}</h2>
          <p className="texto-suave">
            {grupo.categoria} · {plural(grupo.fornecedores, 'fornecedor', 'fornecedores')} ·{' '}
            {plural(grupo.ofertas.length, 'oferta', 'ofertas')}
          </p>
        </div>
        <p className={estilos.resumo} data-testid="resumo">
          <span className={estilos.aPartirDe}>A partir de</span>
          <strong className={estilos.display}>{formatarCentavos(grupo.menorPrecoCentavos)}</strong>
          <span className={estilos.explicacao}>
            {grupo.economiaCentavos > 0 ? (
              <>
                economia de <strong>{formatarCentavos(grupo.economiaCentavos)}</strong> ({percentual(grupo)}) em relação
                ao maior preço com estoque, {formatarCentavos(grupo.maiorPrecoCentavos)}
              </>
            ) : grupo.ofertas.length === 1 ? null : grupo.mesmoPreco ? (
              'mesmo preço em todas as ofertas'
            ) : grupo.ofertasComEstoque === 1 ? (
              'só uma oferta com estoque'
            ) : (
              'mesmo preço entre as ofertas com estoque'
            )}
          </span>
        </p>
      </header>
      <table role="table" className={estilos.tabela}>
        <caption className={estilos.visualmenteOculto}>
          Ofertas de {grupo.nome}, da mais barata para a mais cara; as sem estoque ficam no fim
        </caption>
        <thead role="rowgroup" className={estilos.cabecalhoTabela}>
          <tr role="row">
            <th role="columnheader" scope="col">
              Fornecedor
            </th>
            <th role="columnheader" scope="col">
              Cidade/UF
            </th>
            <th role="columnheader" scope="col">
              Como o fornecedor escreveu
            </th>
            <th role="columnheader" scope="col">
              Preço
            </th>
            <th role="columnheader" scope="col" className={estilos.semQuebra}>
              Estoque
            </th>
            <th role="columnheader" scope="col">
              Ações
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {grupo.ofertas.map((oferta, i) => (
            <LinhaOferta key={oferta.id} oferta={oferta} menorPreco={ehMenorPreco(grupo, oferta)}
              economia={i === primeiraDoMenorPreco ? economiaDaLinha(grupo) : null}
              contexto={contexto} />
          ))}
        </tbody>
      </table>
    </article>
  )
}
