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

/** Uma medida casa com outra se as bases forem iguais; se uma das duas não tem unidade, compara o número escrito. */
function medidasCasam(a: string, b: string): boolean {
  const [escritoA, baseA] = a.split('|') as [string, string]
  const [escritoB, baseB] = b.split('|') as [string, string]
  return baseA !== '' && baseB !== '' ? baseA === baseB : escritoA === escritoB
}

/**
 * Cada medida de `menor` casa com uma medida diferente de `maior` (casamento um a um, por busca com
 * volta atrás: as listas têm poucos itens). Sem o um a um, o "1" de "tipo 1" casaria com "1 kg" e
 * o "5 kg" ficaria sem par sem ninguém perceber.
 */
function contidas(menor: readonly string[], maior: readonly string[]): boolean {
  if (menor.length > maior.length) return false
  const usadas = new Array<boolean>(maior.length).fill(false)
  const casar = (i: number): boolean => {
    if (i === menor.length) return true
    for (let j = 0; j < maior.length; j++) {
      if (usadas[j] || !medidasCasam(menor[i]!, maior[j]!)) continue
      usadas[j] = true
      if (casar(i + 1)) return true
      usadas[j] = false
    }
    return false
  }
  return casar(0)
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

/**
 * Regra dura (issue #2): dois nomes só podem ser o mesmo produto se
 * 1. as medidas de um estiverem contidas nas do outro. Números iguais → compatível; um nome que
 *    omite um número ("Pendrive 32GB" × "Pendrive 32GB USB 3.0") → compatível; números diferentes
 *    dos dois lados (128GB × 256GB, X10 × X11, 110V × 220V, 500 ml × 1 L, 32GB × 32MB) → não;
 * 2. a quantidade da embalagem for a mesma, sem omissão ("500ml" × "500ml cx 12" → não);
 * 3. nenhum atributo da mesma família divergir (azul × preto, P × G, neutro × limão → não).
 */
export function especificacoesCompativeis(a: Especificacao, b: Especificacao): boolean {
  if (!contidas(a.medidas, b.medidas) && !contidas(b.medidas, a.medidas)) return false
  if (a.quantidades.join(' ') !== b.quantidades.join(' ')) return false
  const deB = familias(b.atributos)
  for (const [familia, valoresA] of familias(a.atributos)) {
    const valoresB = deB.get(familia)
    if (valoresB && (valoresA.size !== valoresB.size || [...valoresA].some((v) => !valoresB.has(v)))) return false
  }
  return true
}
