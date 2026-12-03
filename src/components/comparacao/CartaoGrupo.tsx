import { ehMenorPreco, type Grupo } from '@/lib/comparacao'
import { formatarCentavos } from '@/lib/dinheiro'
import type { OfertaComFornecedor } from '@/lib/ofertas/leitura'
import estilos from './comparacao.module.css'
import { LinhaOferta } from './LinhaOferta'

type Props = { grupo: Grupo<OfertaComFornecedor> }

function plural(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`
}

/** Um produto: as ofertas dos fornecedores, do menor para o maior preço, e a economia. */
export function CartaoGrupo({ grupo }: Props) {
  const idTitulo = `grupo-${grupo.chave}`
  const economia = grupo.maiorPrecoCentavos - grupo.menorPrecoCentavos
  return (
    <article className={estilos.cartao} aria-labelledby={idTitulo} data-testid="grupo">
      <header className={estilos.cabecalho}>
        <h2 id={idTitulo}>{grupo.nome}</h2>
        <p className="texto-suave">
          {grupo.categoria} · {plural(grupo.fornecedores, 'fornecedor', 'fornecedores')} ·{' '}
          {plural(grupo.ofertas.length, 'oferta', 'ofertas')}
        </p>
        <p className={estilos.resumo} data-testid="resumo">
          Menor preço: <strong>{formatarCentavos(grupo.menorPrecoCentavos)}</strong>
          {economia > 0 ? (
            <>
              {' '}
              · economia de <strong>{formatarCentavos(economia)}</strong> ({grupo.diferencaPercentual}%) em relação ao
              maior preço, {formatarCentavos(grupo.maiorPrecoCentavos)}
            </>
          ) : grupo.ofertas.length > 1 ? (
            ' · mesmo preço em todos os fornecedores'
          ) : null}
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
            <th role="columnheader" scope="col">
              Estoque
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {grupo.ofertas.map((oferta) => (
            <LinhaOferta key={oferta.id} oferta={oferta} menorPreco={ehMenorPreco(grupo, oferta)} />
          ))}
        </tbody>
      </table>
    </article>
  )
}
