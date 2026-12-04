import Link from 'next/link'
import { enderecoSemFiltros, type Consulta, ORDENS } from '@/lib/busca'
import estilos from './busca.module.css'

type Props = { consulta: Consulta; categorias: readonly string[]; ufs: readonly string[] }

/**
 * Busca, filtros e ordenação num formulário GET: o endereço fica compartilhável e tudo funciona sem
 * JavaScript. Campo vazio vira parâmetro vazio, que a leitura ignora.
 */
export function FormularioBusca({ consulta, categorias, ufs }: Props) {
  const { entrada } = consulta
  return (
    <form method="get" action="/comparar" role="search" aria-label="Buscar e filtrar produtos" className={estilos.formulario}>
      <div className={estilos.busca}>
        <label htmlFor="busca-q">Buscar produto</label>
        <div className={estilos.linhaBusca}>
          <input id="busca-q" name="q" type="search" defaultValue={entrada.q} placeholder="Ex.: nebula x10, papel A4" enterKeyHint="search" />
          <button type="submit" className="botao">
            Buscar
          </button>
        </div>
      </div>

      <fieldset className={estilos.filtros}>
        <legend>Filtros</legend>
        <div className={estilos.campo}>
          <label htmlFor="filtro-categoria">Categoria</label>
          <select id="filtro-categoria" name="categoria" defaultValue={entrada.categoria}>
            <option value="">Todas</option>
            {categorias.map((categoria) => (
              <option key={categoria} value={categoria}>
                {categoria}
              </option>
            ))}
          </select>
        </div>
        <div className={estilos.campo}>
          <label htmlFor="filtro-uf">UF do fornecedor</label>
          <select id="filtro-uf" name="uf" defaultValue={consulta.filtros.uf ?? ''}>
            <option value="">Todas</option>
            {ufs.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
        </div>
        <div className={estilos.campo}>
          <label htmlFor="filtro-min">Preço mínimo (R$)</label>
          <input id="filtro-min" name="min" type="text" inputMode="decimal" defaultValue={entrada.min} placeholder="0,00" />
        </div>
        <div className={estilos.campo}>
          <label htmlFor="filtro-max">Preço máximo (R$)</label>
          <input id="filtro-max" name="max" type="text" inputMode="decimal" defaultValue={entrada.max} placeholder="Sem limite" />
        </div>
        <div className={estilos.marcador}>
          <input id="filtro-estoque" name="estoque" type="checkbox" value="1" defaultChecked={entrada.soComEstoque} />
          <label htmlFor="filtro-estoque">Só com estoque</label>
        </div>
      </fieldset>

      <div className={estilos.rodape}>
        <div className={estilos.campo}>
          <label htmlFor="filtro-ordem">Ordenar produtos por</label>
          <select id="filtro-ordem" name="ordem" defaultValue={entrada.ordem}>
            {ORDENS.map(({ valor, rotulo }) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="botao botao-secundario">
          Aplicar filtros
        </button>
        {consulta.temFiltro && (
          <Link href={enderecoSemFiltros(entrada)} className="botao botao-secundario">
            Limpar filtros
          </Link>
        )}
      </div>
    </form>
  )
}
