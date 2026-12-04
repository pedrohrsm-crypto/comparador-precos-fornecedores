// Busca, filtros e ordenação da página /comparar. Módulo puro: lê os parâmetros da URL, devolve a
// consulta tipada; nada de banco nem de React. A normalização dos nomes é a da comparação.
import { type Grupo, type OfertaBase, termos } from './comparacao/index.ts'
import { lerPreco } from './dinheiro.ts'
import type { FiltrosOfertas } from './ofertas/leitura.ts'

export type Ordem = 'fornecedores' | 'preco' | 'economia'

/** Ordens aceitas na URL, com o rótulo da tela. A primeira é o padrão (a ordem em que `agrupar` entrega). */
export const ORDENS: readonly { valor: Ordem; rotulo: string }[] = [
  { valor: 'fornecedores', rotulo: 'Mais fornecedores' },
  { valor: 'preco', rotulo: 'Menor preço' },
  { valor: 'economia', rotulo: 'Maior economia' },
]
const ORDENS_VALIDAS: ReadonlySet<string> = new Set(ORDENS.map((o) => o.valor))

/** Os parâmetros como o Next entrega: um texto, uma lista (parâmetro repetido) ou nada. */
export type ParametrosDaUrl = { [chave: string]: string | string[] | undefined }

/** O que a pessoa digitou, para repor nos campos do formulário. */
export type Entrada = { q: string; categoria: string; min: string; max: string; uf: string; soComEstoque: boolean; ordem: Ordem }

export type Consulta = {
  entrada: Entrada
  /** Filtros que vão para o SQL (categoria, faixa de preço, estoque, UF). A busca por texto não entra aqui. */
  filtros: FiltrosOfertas
  /** Termos normalizados da busca; vazio = sem busca. */
  termosDaBusca: string[]
  /** Há algum filtro (além da busca por texto) em uso? Decide se mostra "Limpar filtros". */
  temFiltro: boolean
  /** Entradas recusadas ou incoerentes, para a tela explicar em vez de ignorar em silêncio. */
  avisos: string[]
}

function primeiro(valor: string | string[] | undefined): string {
  const texto = Array.isArray(valor) ? valor[0] : valor
  return (texto ?? '').trim()
}

/** Lê os `searchParams` de /comparar. Valor inválido é ignorado e vira aviso; nunca lança. */
export function lerConsulta(params: ParametrosDaUrl): Consulta {
  const avisos: string[] = []
  const q = primeiro(params.q)
  const categoria = primeiro(params.categoria)
  const uf = primeiro(params.uf).toUpperCase()
  const min = primeiro(params.min)
  const max = primeiro(params.max)
  const soComEstoque = primeiro(params.estoque) === '1'
  const ordemBruta = primeiro(params.ordem)
  const ordem: Ordem = ORDENS_VALIDAS.has(ordemBruta) ? (ordemBruta as Ordem) : 'fornecedores'

  const filtros: FiltrosOfertas = {}
  if (categoria !== '') filtros.categoria = categoria
  if (/^[A-Z]{2}$/.test(uf)) filtros.uf = uf
  else if (uf !== '') avisos.push(`UF inválida (“${uf}”): o filtro foi ignorado.`)
  if (soComEstoque) filtros.soComEstoque = true

  for (const [texto, rotulo, campo] of [
    [min, 'mínimo', 'precoMinCentavos'],
    [max, 'máximo', 'precoMaxCentavos'],
  ] as const) {
    if (texto === '') continue
    const leitura = lerPreco(texto)
    if (leitura.ok) filtros[campo] = leitura.centavos
    else avisos.push(`Preço ${rotulo} inválido (“${texto}”): o filtro foi ignorado.`)
  }
  const { precoMinCentavos: de, precoMaxCentavos: ate } = filtros
  if (de !== undefined && ate !== undefined && de > ate) {
    avisos.push('O preço mínimo é maior que o máximo: nenhuma oferta cabe nessa faixa.')
  }

  return {
    entrada: { q, categoria, min, max, uf, soComEstoque, ordem },
    filtros,
    termosDaBusca: termos(q),
    temFiltro: Object.keys(filtros).length > 0,
    avisos,
  }
}

/**
 * O nome casa com a busca? Cada termo da busca precisa ser o começo de algum termo do nome, depois de
 * os dois passarem pela normalização da comparação ("celular nebula" acha "Smartphone Nébula X10";
 * "neb" acha "Nebula"). Busca sem termos casa com tudo.
 */
export function nomeCasaBusca(termosDaBusca: readonly string[], nome: string): boolean {
  if (termosDaBusca.length === 0) return true
  const doNome = termos(nome)
  return termosDaBusca.every((busca) => doNome.some((termo) => termo.startsWith(busca)))
}

/** Mantém os grupos em que alguma oferta casa com a busca. O grupo continua inteiro (todas as ofertas dele). */
export function filtrarGruposPorBusca<T extends OfertaBase>(grupos: readonly Grupo<T>[], termosDaBusca: readonly string[]): Grupo<T>[] {
  if (termosDaBusca.length === 0) return [...grupos]
  return grupos.filter((grupo) => grupo.ofertas.some((oferta) => nomeCasaBusca(termosDaBusca, oferta.nome)))
}

/** Ordena os grupos; empate mantém a ordem que já tinham (a ordem sort é estável). */
export function ordenarGrupos<T extends OfertaBase>(grupos: readonly Grupo<T>[], ordem: Ordem): Grupo<T>[] {
  const copia = [...grupos]
  if (ordem === 'preco') copia.sort((a, b) => a.menorPrecoCentavos - b.menorPrecoCentavos)
  else if (ordem === 'economia') copia.sort((a, b) => b.economiaCentavos - a.economiaCentavos)
  return copia
}

/** Endereço de /comparar só com a busca e a ordem, sem os filtros (o "Limpar filtros"). */
export function enderecoSemFiltros(entrada: Entrada): string {
  const parametros = new URLSearchParams()
  if (entrada.q !== '') parametros.set('q', entrada.q)
  if (entrada.ordem !== 'fornecedores') parametros.set('ordem', entrada.ordem)
  const consulta = parametros.toString()
  return consulta === '' ? '/comparar' : `/comparar?${consulta}`
}
