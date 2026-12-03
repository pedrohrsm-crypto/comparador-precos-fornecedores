// Semelhança entre dois nomes já normalizados. Módulo puro.

/** Coeficiente de Dice entre dois conjuntos: 2·|A∩B| / (|A|+|B|), de 0 a 1. */
export function dice<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): number {
  if (a.size === 0 && b.size === 0) return 1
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
  /** Números da especificação (ver `especificacao`). */
  especificacao: ReadonlySet<string>
}

/** Peso dos termos inteiros na nota; o resto vem dos trigramas (que toleram erro de digitação). */
export const PESO_TERMOS = 0.5

/** Nota de 0 a 1: média ponderada do Dice dos termos e do Dice dos trigramas. */
export function nota(a: Assinatura, b: Assinatura): number {
  return PESO_TERMOS * dice(a.termos, b.termos) + (1 - PESO_TERMOS) * dice(a.trigramas, b.trigramas)
}

/**
 * Regra dura (issue #2): dois nomes só podem ser o mesmo produto se a especificação numérica de um
 * estiver contida na do outro. Números iguais → compatível; um nome que omite um número ("Pendrive
 * 32GB" × "Pendrive 32GB USB 3.0") → compatível; números diferentes dos dois lados
 * (128GB × 256GB, X10 × X11, 110V × 220V, 500 ml × 1 L) → incompatível.
 */
export function especificacoesCompativeis(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  const [menor, maior] = a.size <= b.size ? [a, b] : [b, a]
  for (const valor of menor) if (!maior.has(valor)) return false
  return true
}
