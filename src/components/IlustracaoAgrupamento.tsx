import { ArrowRight } from 'lucide-react'
import { agrupar } from '@/lib/comparacao'
import { formatarCentavos } from '@/lib/dinheiro'
import { GRAFIAS, type Trecho } from './IlustracaoAgrupamento.dados'
import estilos from './IlustracaoAgrupamento.module.css'
import { SeloMenorPreco } from './ui/Selo'

const texto = (trechos: Trecho[]) => trechos.map((t) => (typeof t === 'string' ? t : t.divergente)).join('')

function Grafia({ trechos }: { trechos: Trecho[] }) {
  return (
    <>
      {trechos.map((t, i) =>
        typeof t === 'string' ? t : (
          <mark key={i} className={estilos.marca}>
            {t.divergente}
          </mark>
        ),
      )}
    </>
  )
}

/**
 * Ilustração da home: as grafias dos fornecedores empilhadas em mono (dado bruto), com o marca-texto no que
 * diverge, e a seta para o cartão agrupado em sans (dado organizado). O agrupamento e a economia vêm do mesmo
 * `agrupar` do app; um teste confere que as quatro ofertas são as do seed.
 */
export function IlustracaoAgrupamento() {
  const [grupo] = agrupar(
    GRAFIAS.map((g) => ({
      id: g.id,
      nome: texto(g.trechos),
      categoria: 'Eletrônicos',
      precoCentavos: g.precoCentavos,
      estoque: 1,
      fornecedorId: g.fornecedorId,
      marca: 'Kávora',
    })),
  )
  if (!grupo) return null
  const nomeDe = (id: number) => GRAFIAS.find((g) => g.id === id)!.fornecedor

  return (
    <figure className={estilos.figura} aria-label="Exemplo: quatro grafias do mesmo produto viram um cartão com as ofertas do menor para o maior preço">
      <div className={estilos.bruto}>
        <p className={estilos.legenda}>como cada fornecedor escreveu</p>
        <ul className={estilos.grafias}>
          {GRAFIAS.map((g) => (
            <li key={g.id} className={estilos.grafia}>
              <Grafia trechos={g.trechos} />
            </li>
          ))}
        </ul>
      </div>

      <ArrowRight className={estilos.seta} size="2rem" strokeWidth={1.75} aria-hidden="true" />

      <div className={estilos.agrupado}>
        <p className={estilos.legenda}>agrupado e ordenado</p>
        <p className={estilos.titulo}>{grupo.nome}</p>
        <ul className={estilos.ofertas}>
          {grupo.ofertas.map((o, i) => (
            <li key={o.id} className={i === 0 ? `${estilos.oferta} ${estilos.menor}` : estilos.oferta}>
              <span>
                {nomeDe(o.id)}
                {i === 0 && (
                  <>
                    {' '}
                    <SeloMenorPreco />
                  </>
                )}
              </span>
              <span className={estilos.preco}>{formatarCentavos(o.precoCentavos)}</span>
            </li>
          ))}
        </ul>
        {grupo.economiaCentavos > 0 && (
          <p className={estilos.economia}>
            − {formatarCentavos(grupo.economiaCentavos)} ({grupo.diferencaPercentual}%) do maior ao menor preço
          </p>
        )}
      </div>
    </figure>
  )
}
