// Semelhança entre dois nomes já normalizados. Módulo puro.
import type { Especificacao } from './normalizar.ts'

/** Trigramas de caracteres de cada termo, com borda ("nebula" → " ne", "neb", …, "la "). */
export function trigramas(listaDeTermos: readonly string[]): Set<string> {
  const saida = new Set<string>()
  for (const termo of listaDeTermos) {
    const comBorda = ` ${termo} `
    for (let i = 0; i + 3 <= comBorda.length; i++) saida.add(comBorda.slice(i, i + 3))
  }
  return saida
}

/** Peso dos termos inteiros na nota; o resto vem dos trigramas (que toleram erro de digitação). */
export const PESO_TERMOS = 0.5

/** Um bloco AxBxC: em milímetros, ou sem unidade (os números como foram escritos). */
type Bloco = { emMm: boolean; valores: readonly number[] }

/**
 * A especificação na forma que a regra dura consulta, calculada uma vez por nome (e não a cada par):
 * medidas por dimensão, blocos AxBxC, quantidade, qualificadores e atributos por família.
 */
export type Perfil = {
  /** A especificação inteira como texto: perfis com a mesma chave são compatíveis sem mais conta. */
  chave: string
  /** Dimensão → valores em ordem, com repetição ("gb" → "128 256"). Sem os blocos AxBxC. */
  medidas: ReadonlyMap<string, string>
  /** Blocos AxBxC, em ordem. */
  blocos: readonly Bloco[]
  /** Todas as dimensões presentes, inclusive `dimensoes` se houver bloco. */
  dimensoes: ReadonlySet<string>
  quantidades: string
  qualificadores: string
  atributos: ReadonlyMap<string, ReadonlySet<string>>
}

const numero = (texto: string) => Number(texto.replace(',', '.'))

export function perfil(e: Especificacao): Perfil {
  const listas = new Map<string, string[]>()
  const blocos: Bloco[] = []
  for (const medida of e.medidas) {
    const separador = medida.indexOf(':')
    const dimensao = medida.slice(0, separador)
    const valor = medida.slice(separador + 1)
    if (dimensao === 'dimensoes') {
      const [unidade, numeros = ''] = valor.split(':')
      blocos.push({ emMm: unidade === 'mm', valores: numeros.split('x').map(numero) })
      continue
    }
    const lista = listas.get(dimensao) ?? []
    lista.push(valor)
    listas.set(dimensao, lista)
  }
  const medidas = new Map([...listas].map(([dimensao, valores]) => [dimensao, valores.sort().join(' ')]))
  const dimensoes = new Set(medidas.keys())
  if (blocos.length > 0) dimensoes.add('dimensoes')

  const atributos = new Map<string, Set<string>>()
  for (const atributo of e.atributos) {
    const [familia, valor] = atributo.split(':') as [string, string]
    const valores = atributos.get(familia) ?? new Set<string>()
    valores.add(valor)
    atributos.set(familia, valores)
  }
  return {
    chave: [e.medidas, e.quantidades, e.qualificadores, e.atributos].map((l) => l.join(' ')).join('|'),
    medidas,
    blocos,
    dimensoes,
    quantidades: e.quantidades.join(' '),
    qualificadores: e.qualificadores.join(' '),
    atributos,
  }
}

const contem = <T>(maior: ReadonlySet<T>, menor: Iterable<T>) => {
  for (const item of menor) if (!maior.has(item)) return false
  return true
}

/** Fatores de mm, cm e m para milímetros: a unidade que um bloco sem unidade pode ter omitido. */
const FATORES_PARA_MM = [1, 10, 1000] as const
const iguais = (x: number, y: number) => Math.round(x * 1e6) === Math.round(y * 1e6)

/**
 * Mesmo bloco? Dois em mm: os mesmos milímetros (`30x20x15 cm` = `300x200x150 mm`; × `30x20x15 mm`, não).
 * Dois sem unidade: os mesmos números. Um sem unidade e um em mm: sim, se o sem unidade, lido em mm, cm
 * ou m, der os mesmos milímetros (a unidade omitida, decisão #13). A ordem escrita conta.
 */
function mesmoBloco(a: Bloco, b: Bloco): boolean {
  if (a.valores.length !== b.valores.length) return false
  if (a.emMm === b.emMm) return a.valores.every((v, i) => iguais(v, b.valores[i]!))
  const [semUnidade, emMm] = a.emMm ? [b, a] : [a, b]
  return FATORES_PARA_MM.some((fator) => semUnidade.valores.every((v, i) => iguais(v * fator, emMm.valores[i]!)))
}

/**
 * Os dois multiconjuntos de blocos se correspondem um a um. Busca com retrocesso, não gulosa: um bloco
 * sem unidade casa com mais de um bloco em mm, e a primeira escolha pode tirar o par de outro. Um nome
 * tem poucos blocos, então o custo é desprezível.
 */
function blocosCompativeis(a: readonly Bloco[], b: readonly Bloco[]): boolean {
  if (a.length !== b.length) return false
  const usados = new Array<boolean>(b.length).fill(false)
  const casar = (i: number): boolean => {
    if (i === a.length) return true
    for (let k = 0; k < b.length; k++) {
      if (usados[k] || !mesmoBloco(a[i]!, b[k]!)) continue
      usados[k] = true
      if (casar(i + 1)) return true
      usados[k] = false
    }
    return false
  }
  return casar(0)
}

/**
 * Regra dura (issue #2, decisão #13): dois nomes só podem ser o mesmo produto se
 * 1. em toda dimensão presente nos dois (gb, ml, g, mm, w, v, dimensoes, n…), os valores forem
 *    iguais, com repetição: 128GB × 256GB, X10 × X11, 110V × 220V, 500 ml × 1 L, 2 m × 1,5 m,
 *    20x20x20 × 20x30x40, 30x20x15 cm × 30x20x15 mm → não. Número sem unidade (`n`) é outra
 *    dimensão: não cobre medida;
 * 2. só um dos lados omitir dimensões (regra "contida"): "Pendrive 32GB" × "Pendrive 32GB USB 3.0"
 *    → sim; cada lado com uma dimensão que o outro não tem → não;
 * 3. a quantidade da embalagem for a mesma, sem omissão ("500ml" × "500ml cx 12" → não);
 * 4. os qualificadores forem os mesmos, sem omissão ("X10" × "X10 Pro", "AA" × "AAA" → não);
 * 5. nenhum atributo da mesma família divergir (azul × preto, P × G, neutro × limão → não).
 * A marca, que não vem do nome, é conferida à parte (`marca.ts`).
 */
export function perfisCompativeis(a: Perfil, b: Perfil): boolean {
  if (a.chave === b.chave) return true
  if (a.quantidades !== b.quantidades || a.qualificadores !== b.qualificadores) return false
  for (const [dimensao, valores] of a.medidas) {
    const deB = b.medidas.get(dimensao)
    if (deB !== undefined && deB !== valores) return false
  }
  if (a.blocos.length > 0 && b.blocos.length > 0 && !blocosCompativeis(a.blocos, b.blocos)) return false
  if (!contem(a.dimensoes, b.dimensoes) && !contem(b.dimensoes, a.dimensoes)) return false
  for (const [familia, valoresA] of a.atributos) {
    const valoresB = b.atributos.get(familia)
    if (valoresB && (valoresA.size !== valoresB.size || !contem(valoresB, valoresA))) return false
  }
  return true
}

/** A regra dura a partir das especificações (para quem não guarda o perfil). */
export function especificacoesCompativeis(a: Especificacao, b: Especificacao): boolean {
  return perfisCompativeis(perfil(a), perfil(b))
}

/**
 * Coeficiente de Dice, 2·|A∩B| / (|A|+|B|), de 0 a 1, entre duas listas de inteiros ordenadas e sem
 * repetição (os termos e trigramas já numerados): sem consulta a tabela de hash a cada par.
 * Dois vazios não são parecidos: 0.
 */
export function diceOrdenado(a: Int32Array, b: Int32Array): number {
  if (a.length === 0 && b.length === 0) return 0
  let comuns = 0
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    const x = a[i]!
    const y = b[j]!
    if (x === y) {
      comuns++
      i++
      j++
    } else if (x < y) i++
    else j++
  }
  return (2 * comuns) / (a.length + b.length)
}
