import { SlidersHorizontal, X } from 'lucide-react'
import Link from 'next/link'
import { enderecoSemFiltros, type Consulta, ORDENS } from '@/lib/busca'
import { formatarCentavos } from '@/lib/dinheiro'
import estilos from './busca.module.css'

/** Id do formulário de busca: os controles do painel se ligam a ele pelo atributo `form`. */
export const ID_FORMULARIO_BUSCA = 'formulario-busca'

const ICONE = { size: '1.25rem', strokeWidth: 1.75, 'aria-hidden': true } as const

type Props = { consulta: Consulta; categorias: readonly string[]; ufs: readonly string[] }

/** Chip de escolha: o `<input>` cobre o chip inteiro (clique e toque caem nele), o rótulo desenha a pílula. */
function Chip({ id, tipo, nome, valor, marcado, rotulo }: { id: string; tipo: 'radio' | 'checkbox'; nome: string; valor: string; marcado: boolean; rotulo: string }) {
  return (
    <span className={estilos.chip}>
      <input id={id} type={tipo} name={nome} value={valor} defaultChecked={marcado} form={ID_FORMULARIO_BUSCA} />
      <label htmlFor={id}>{rotulo}</label>
    </span>
  )
}

/** Resumo dos filtros aplicados (fora da gaveta, para aparecer também no celular) e o "Limpar filtros". */
/** Os filtros que valem de fato (já lidos e validados): a entrada recusada aparece nos avisos, não aqui. */
function filtrosVigentes({ filtros }: Consulta): string[] {
  const itens: string[] = []
  if (filtros.categoria !== undefined) itens.push(filtros.categoria)
  if (filtros.uf !== undefined) itens.push(`UF ${filtros.uf}`)
  if (filtros.precoMinCentavos !== undefined) itens.push(`a partir de ${formatarCentavos(filtros.precoMinCentavos)}`)
  if (filtros.precoMaxCentavos !== undefined) itens.push(`até ${formatarCentavos(filtros.precoMaxCentavos)}`)
  if (filtros.soComEstoque) itens.push('com estoque')
  return itens
}

/** Resumo dos filtros aplicados (fora da gaveta, para aparecer também no celular) e o "Limpar filtros". */
export function FiltrosAplicados({ consulta }: { consulta: Consulta }) {
  if (!consulta.temFiltro) return null
  const itens = filtrosVigentes(consulta)
  return (
    <div className={estilos.aplicados}>
      {itens.length > 0 && (
        <ul aria-label="Filtros aplicados" className={estilos.listaAplicados}>
          {itens.map((item) => (
            <li key={item} className={estilos.aplicado}>
              {item}
            </li>
          ))}
        </ul>
      )}
      <Link href={enderecoSemFiltros(consulta.entrada)} className={estilos.limpar}>
        Limpar filtros
      </Link>
    </div>
  )
}

/**
 * Filtros e ordenação. No desktop é a coluna ao lado dos resultados; no celular (360 px) vira uma gaveta, folha
 * inferior aberta pelo endereço `#filtros` (CSS `:target`), sem JavaScript. Enviar o formulário recarrega a página
 * e fecha a gaveta; "Fechar" e o fundo escuro voltam por um endereço sem alvo.
 */
export function PainelFiltros({ consulta, categorias, ufs }: Props) {
  const { entrada } = consulta
  const aplicados = filtrosVigentes(consulta).length
  return (
    <>
      <a href="#filtros" className={`botao botao-secundario ${estilos.abrir}`}>
        <SlidersHorizontal {...ICONE} />
        Filtros
        {aplicados > 0 && (
          <span className={estilos.contador}>
            {aplicados}
            <span className={estilos.oculto}> aplicados</span>
          </span>
        )}
      </a>
      <aside id="filtros" aria-label="Filtros" className={estilos.painel}>
        <a href="#fechar-filtros" className={estilos.fundo} aria-label="Fechar filtros" tabIndex={-1} />
        <div className={estilos.folha}>
          <div className={estilos.topoFolha}>
            <p className={estilos.tituloFolha}>Filtros</p>
            <a href="#fechar-filtros" className={estilos.fechar}>
              <X {...ICONE} />
              Fechar
            </a>
          </div>

          <fieldset className={estilos.grupo}>
            <legend>Categoria</legend>
            <div className={estilos.chips}>
              <Chip id="categoria-todas" tipo="radio" nome="categoria" valor="" marcado={entrada.categoria === ''} rotulo="Todas" />
              {categorias.map((categoria, i) => (
                <Chip key={categoria} id={`categoria-${i}`} tipo="radio" nome="categoria" valor={categoria} marcado={entrada.categoria === categoria} rotulo={categoria} />
              ))}
            </div>
          </fieldset>

          <fieldset className={estilos.grupo}>
            <legend>Estoque</legend>
            <div className={estilos.chips}>
              <Chip id="filtro-estoque" tipo="checkbox" nome="estoque" valor="1" marcado={entrada.soComEstoque} rotulo="Só com estoque" />
            </div>
          </fieldset>

          <div className={estilos.campo}>
            <label htmlFor="filtro-uf">UF do fornecedor</label>
            <select id="filtro-uf" name="uf" form={ID_FORMULARIO_BUSCA} defaultValue={consulta.filtros.uf ?? ''}>
              <option value="">Todas</option>
              {ufs.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
          </div>
          <div className={estilos.faixa}>
            <div className={estilos.campo}>
              <label htmlFor="filtro-min">Preço mínimo (R$)</label>
              <input id="filtro-min" name="min" type="text" inputMode="decimal" form={ID_FORMULARIO_BUSCA} defaultValue={entrada.min} placeholder="0,00" />
            </div>
            <div className={estilos.campo}>
              <label htmlFor="filtro-max">Preço máximo (R$)</label>
              <input id="filtro-max" name="max" type="text" inputMode="decimal" form={ID_FORMULARIO_BUSCA} defaultValue={entrada.max} placeholder="Sem limite" />
            </div>
          </div>
          <div className={estilos.campo}>
            <label htmlFor="filtro-ordem">Ordenar produtos por</label>
            <select id="filtro-ordem" name="ordem" form={ID_FORMULARIO_BUSCA} defaultValue={entrada.ordem}>
              {ORDENS.map(({ valor, rotulo }) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" form={ID_FORMULARIO_BUSCA} className={`botao ${estilos.aplicar}`}>
            Aplicar filtros
          </button>
        </div>
      </aside>
    </>
  )
}
