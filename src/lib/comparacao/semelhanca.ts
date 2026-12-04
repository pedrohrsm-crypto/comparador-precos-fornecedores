// Semelhança entre dois nomes já normalizados. Módulo puro.
import type { Especificacao } from './normalizar.ts'

/** Coeficiente de Dice entre dois conjuntos: 2·|A∩B| / (|A|+|B|), de 0 a 1. Dois vazios não são parecidos: 0. */
export function dice<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): number {
  if (a.size === 0 && b.size === 0) return 0
  let comuns = 0
  const [menor, maior] = a.size <= b.size ? [a, b] : [b, a]
  for (const item of menor) if (maior.has(item)) comuns++
  return (2 * comuns) / (a.size + b.size)
}

/** Trigramas de caracteres de cada termo, com borda ("nebula" → " ne", "neb", …, "la "). */
export function trigramas(listaDeTermos: readonly string[]): Set<string> {
  const saida = new Set<string>()
  for (const termo of listaDeTermos) {
    const comBorda = ` ${termo} `
    for (let i = 0; i + 3 <= comBorda.length; i++) saida.add(comBorda.slice(i, i + 3))
  }
  return saida
}

/** O que a semelhança precisa de cada nome; calculado uma vez por oferta. */
export type Assinatura = {
  termos: ReadonlySet<string>
  trigramas: ReadonlySet<string>
  /** O que precisa coincidir (ver `especificacao`). */
  especificacao: Especificacao
}

/** Peso dos termos inteiros na nota; o resto vem dos trigramas (que toleram erro de digitação). */
export const PESO_TERMOS = 0.5

/** Nota de 0 a 1: média ponderada do Dice dos termos e do Dice dos trigramas. */
export function nota(a: Assinatura, b: Assinatura): number {
  return PESO_TERMOS * dice(a.termos, b.termos) + (1 - PESO_TERMOS) * dice(a.trigramas, b.trigramas)
}

/** Medidas por dimensão: `dimensão → valores em ordem, com repetição` ("gb" → "128 256"). */
function porDimensao(medidas: readonly string[]): Map<string, string> {
  const listas = new Map<string, string[]>()
  for (const medida of medidas) {
    const separador = medida.indexOf(':')
    const dimensao = medida.slice(0, separador)
    const lista = listas.get(dimensao) ?? []
    lista.push(medida.slice(separador + 1))
    listas.set(dimensao, lista)
  }
  return new Map([...listas].map(([dimensao, valores]) => [dimensao, valores.sort().join(' ')]))
}

function familias(atributos: readonly string[]): Map<string, Set<string>> {
  const mapa = new Map<string, Set<string>>()
  for (const atributo of atributos) {
    const [familia, valor] = atributo.split(':') as [string, string]
    const valores = mapa.get(familia) ?? new Set<string>()
    valores.add(valor)
    mapa.set(familia, valores)
  }
  return mapa
}

const contem = <T>(maior: ReadonlySet<T> | ReadonlyMap<T, unknown>, menor: Iterable<T>) => {
  for (const item of menor) if (!maior.has(item)) return false
  return true
}

/**
 * Regra dura (issue #2, decisão #13): dois nomes só podem ser o mesmo produto se
 * 1. em toda dimensão presente nos dois (gb, ml, g, mm, w, v, dimensoes, n…), os valores forem
 *    iguais, com repetição: 128GB × 256GB, X10 × X11, 110V × 220V, 500 ml × 1 L, 2 m × 1,5 m,
 *    20x20x20 × 20x30x40 → não. Número sem unidade (`n`) é outra dimensão: não cobre medida;
 * 2. só um dos lados omitir dimensões (regra "contida"): "Pendrive 32GB" × "Pendrive 32GB USB 3.0"
 *    → sim; cada lado com uma dimensão que o outro não tem → não;
 * 3. a quantidade da embalagem for a mesma, sem omissão ("500ml" × "500ml cx 12" → não);
 * 4. os qualificadores forem os mesmos, sem omissão ("X10" × "X10 Pro", "AA" × "AAA" → não);
 * 5. nenhum atributo da mesma família divergir (azul × preto, P × G, neutro × limão → não).
 */
export function especificacoesCompativeis(a: Especificacao, b: Especificacao): boolean {
  const medidasA = porDimensao(a.medidas)
  const medidasB = porDimensao(b.medidas)
  for (const [dimensao, valores] of medidasA) {
    const deB = medidasB.get(dimensao)
    if (deB !== undefined && deB !== valores) return false
  }
  if (!contem(medidasA, medidasB.keys()) && !contem(medidasB, medidasA.keys())) return false
  if (a.quantidades.join(' ') !== b.quantidades.join(' ')) return false
  if (a.qualificadores.join(' ') !== b.qualificadores.join(' ')) return false
  const deB = familias(b.atributos)
  for (const [familia, valoresA] of familias(a.atributos)) {
    const valoresB = deB.get(familia)
    if (valoresB && (valoresA.size !== valoresB.size || !contem(valoresB, valoresA))) return false
  }
  return true
}
