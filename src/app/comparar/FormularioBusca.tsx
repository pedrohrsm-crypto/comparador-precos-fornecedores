import { ID_FORMULARIO_BUSCA } from './PainelFiltros'
import type { Consulta } from '@/lib/busca'
import estilos from './busca.module.css'

type Props = { consulta: Consulta }

/**
 * Campo de busca de /comparar: um formulário GET. Os filtros do painel ao lado pertencem a este mesmo
 * formulário (atributo `form`), então o endereço fica compartilhável e tudo funciona sem JavaScript.
 */
export function FormularioBusca({ consulta }: Props) {
  return (
    <form
      id={ID_FORMULARIO_BUSCA}
      method="get"
      action="/comparar"
      role="search"
      aria-label="Buscar e filtrar produtos"
      className={estilos.formulario}
    >
      <label htmlFor="busca-q">Buscar produto</label>
      <div className={estilos.linhaBusca}>
        <input
          id="busca-q"
          name="q"
          type="search"
          defaultValue={consulta.entrada.q}
          placeholder="Ex.: kavora x10, papel A4"
          enterKeyHint="search"
        />
        <button type="submit" className="botao">
          Buscar
        </button>
      </div>
    </form>
  )
}
