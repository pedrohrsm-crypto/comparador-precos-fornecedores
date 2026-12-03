// Normalização do nome de um produto, escrito livremente pelo fornecedor, para uma forma canônica
// comparável. Módulo puro (sem banco, sem React): a mesma regra vale no servidor e nos testes.

/** Unidades que se colam ao número anterior ("128 GB" → "128gb"). Chave: grafia; valor: forma canônica. */
const UNIDADES: Readonly<Record<string, string>> = {
  gb: 'gb',
  mb: 'mb',
  tb: 'tb',
  ml: 'ml',
  l: 'l',
  lt: 'l',
  litro: 'l',
  litros: 'l',
  kg: 'kg',
  g: 'g',
  gr: 'g',
  gramas: 'g',
  mg: 'mg',
  w: 'w',
  v: 'v',
  m: 'm',
  metro: 'm',
  metros: 'm',
  mm: 'mm',
  cm: 'cm',
  fls: 'fls',
  folhas: 'fls',
  folha: 'fls',
  un: 'un',
  und: 'un',
  unidades: 'un',
  pcs: 'pecas',
  pecas: 'pecas',
  peca: 'pecas',
  mat: 'materias',
  materia: 'materias',
  materias: 'materias',
}

/** Palavras com o mesmo sentido viram uma só (palavra genérica de categoria e abreviações comuns). */
const SINONIMOS: Readonly<Record<string, string>> = {
  celular: 'smartphone',
  laptop: 'notebook',
  wireless: 'semfio',
  bt: 'bluetooth',
  cx: 'caixa',
  pct: 'pacote',
  pc: 'pacote',
  univ: 'universitario',
  resma: 'pacote',
  transp: 'transparente',
}

/** Unidade escrita por extenso sem número antes ("folhas" em "c/ folhas") também fica canônica. */
const UNIDADES_SOLTAS: Readonly<Record<string, string>> = {
  folhas: 'fls',
  folha: 'fls',
  unidades: 'un',
  pcs: 'pecas',
  peca: 'pecas',
  litro: 'l',
  litros: 'l',
  metros: 'm',
  materia: 'materias',
  mat: 'materias',
}

/** Expressões de mais de uma palavra trocadas antes de separar os termos. */
const EXPRESSOES: readonly (readonly [RegExp, string])[] = [
  [/\bpen drive\b/g, 'pendrive'],
  [/\bs\/ ?fio\b/g, 'semfio'],
  [/\bsem fio\b/g, 'semfio'],
]

/** Palavras que não ajudam a distinguir um produto de outro. */
const STOPWORDS: ReadonlySet<string> = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'para', 'p', 'c', 'e', 'x', 'a', 'o'])

const NUMERO = /^\d+(?:,\d+)?$/

/** "1,30" → "1,3"; "3,0" → "3": o mesmo número escrito de jeitos diferentes vira uma grafia só. */
function numeroCanonico(texto: string): string {
  if (!texto.includes(',')) return texto.replace(/^0+(?=\d)/, '')
  const [inteiro = '0', decimal = ''] = texto.split(',')
  const semZeros = decimal.replace(/0+$/, '')
  const parteInteira = inteiro.replace(/^0+(?=\d)/, '')
  return semZeros === '' ? parteInteira : `${parteInteira},${semZeros}`
}

/**
 * Termos canônicos do nome, na ordem em que aparecem: minúsculas, sem acento, sem pontuação,
 * unidade colada ao número, modelo sem hífen, sinônimos trocados e sem stopwords.
 */
export function termos(nome: string): string[] {
  let texto = nome
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
  // Separador de milhar: "1.000" → "1000" (só grupos de exatamente 3 dígitos).
  texto = texto.replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2')
  // Decimal com ponto ou vírgula vira vírgula: "3.0" e "1,30" → "3,0" e "1,30".
  texto = texto.replace(/(\d)[.,](\d)/g, '$1,$2')
  // Medidas: "30 x 20 x 15" → "30x20x15"; com unidade no meio, separa: "48mmx100m" → "48mm 100m".
  texto = texto.replace(/(\d)\s*x\s*(?=\d)/g, '$1x')
  texto = texto.replace(/(\d(?:mm|cm|m))x(?=\d)/g, '$1 ')
  // Modelo com hífen: "X-10" → "x10", "FI-650" → "fi650".
  texto = texto.replace(/\b([a-z]+)-(\d)/g, '$1$2')
  for (const [expressao, troca] of EXPRESSOES) texto = texto.replace(expressao, troca)
  // Tudo que não é letra, dígito ou vírgula decimal vira espaço.
  texto = texto.replace(/,(?!\d)|(?<!\d),/g, ' ').replace(/[^a-z0-9,]+/g, ' ')

  const brutos = texto.split(' ').filter((t) => t !== '')
  const saida: string[] = []
  for (let i = 0; i < brutos.length; i++) {
    const atual = brutos[i]!
    const proximo = brutos[i + 1]
    if (NUMERO.test(atual)) {
      const numero = numeroCanonico(atual)
      const unidade = proximo === undefined ? undefined : UNIDADES[proximo]
      if (unidade !== undefined) {
        saida.push(numero + unidade)
        i++
      } else {
        saida.push(numero)
      }
      continue
    }
    const colado = /^(\d+(?:,\d+)?)([a-z]+)$/.exec(atual)
    if (colado) {
      const unidade = UNIDADES[colado[2]!]
      saida.push(numeroCanonico(colado[1]!) + (unidade ?? colado[2]!))
      continue
    }
    const palavra = SINONIMOS[atual] ?? UNIDADES_SOLTAS[atual] ?? atual
    if (!STOPWORDS.has(palavra)) saida.push(palavra)
  }
  return saida
}

/** Nome normalizado, termos separados por um espaço. Ex.: "Celular Nebula X-10 128 GB" → "smartphone nebula x10 128gb". */
export function normalizar(nome: string): string {
  return termos(nome).join(' ')
}

/** Multiplicador para comparar volume e peso na mesma base: "1l" = "1000ml", "1kg" = "1000g". */
const CONVERSAO: Readonly<Record<string, number>> = { l: 1000, kg: 1000 }

/**
 * Especificação numérica do nome: todos os números que aparecem nos termos (capacidade, modelo,
 * voltagem, volume, medidas), com litro e quilo convertidos para mililitro e grama.
 * Ex.: "Nebula X10 128GB" → ["10", "128"]; "Detergente 1 L" → ["1000"].
 */
export function especificacao(listaDeTermos: readonly string[]): string[] {
  const valores = new Set<string>()
  for (const termo of listaDeTermos) {
    if (!/\d/.test(termo)) continue
    const medida = /^(\d+(?:,\d+)?)([a-z]+)$/.exec(termo)
    const fator = medida ? CONVERSAO[medida[2]!] : undefined
    if (medida && fator !== undefined) {
      const valor = Number(medida[1]!.replace(',', '.')) * fator
      valores.add(numeroCanonico(String(Math.round(valor * 1000) / 1000).replace('.', ',')))
      continue
    }
    for (const numero of termo.match(/\d+(?:,\d+)?/g) ?? []) valores.add(numeroCanonico(numero))
  }
  return [...valores].sort()
}
