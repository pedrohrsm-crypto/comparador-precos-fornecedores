// Normalização do nome de um produto, escrito livremente pelo fornecedor, para uma forma canônica
// comparável, e extração da especificação (números com dimensão, quantidade da embalagem e
// atributos que distinguem variantes). Módulo puro (sem banco, sem React).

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

/** Palavras com o mesmo sentido viram uma só (palavra genérica de categoria, abreviação, gênero). */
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
  preta: 'preto',
  branca: 'branco',
  vermelha: 'vermelho',
  amarela: 'amarelo',
  roxa: 'roxo',
  dourada: 'dourado',
  prateado: 'prata',
  prateada: 'prata',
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

/** Unidades de contagem: o número que as acompanha é a quantidade da embalagem. */
const UNIDADES_DE_QUANTIDADE: ReadonlySet<string> = new Set(['un', 'pecas', 'fls'])

/** Unidades com dimensão: valor convertido para a unidade-base da dimensão ("1l" = "1000ml", "1tb" = "1000gb"). */
const BASE: Readonly<Record<string, readonly [string, number]>> = {
  tb: ['gb', 1000],
  gb: ['gb', 1],
  mb: ['gb', 0.001],
  l: ['ml', 1000],
  ml: ['ml', 1],
  kg: ['g', 1000],
  g: ['g', 1],
  mg: ['g', 0.001],
  m: ['mm', 1000],
  cm: ['mm', 10],
  mm: ['mm', 1],
  w: ['w', 1],
  v: ['v', 1],
}

/**
 * Atributos que distinguem variantes do mesmo produto. Se os dois nomes trazem um atributo da mesma
 * família com valores diferentes (azul × preto, P × G, neutro × limão), não são o mesmo produto.
 */
const ATRIBUTOS: Readonly<Record<string, string>> = Object.fromEntries([
  ...['preto', 'branco', 'azul', 'vermelho', 'verde', 'amarelo', 'rosa', 'cinza', 'prata', 'dourado', 'roxo']
    .concat(['laranja', 'marrom', 'bege', 'grafite', 'transparente', 'colorido'])
    .map((cor) => [cor, 'cor']),
  ...['pp', 'p', 'm', 'g', 'gg', 'xg', 'xgg'].map((tamanho) => [tamanho, 'tamanho']),
  ...['neutro', 'limao', 'coco', 'lavanda', 'morango', 'chocolate', 'baunilha', 'menta', 'uva', 'maca']
    .concat(['pessego', 'eucalipto', 'floral', 'citrico', 'original'])
    .map((sabor) => [sabor, 'sabor']),
])

/** Expressões de mais de uma palavra trocadas antes de separar os termos. */
const EXPRESSOES: readonly (readonly [RegExp, string])[] = [
  [/\bpen drive\b/g, 'pendrive'],
  [/\bs\/ ?fio\b/g, 'semfio'],
  [/\bsem fio\b/g, 'semfio'],
  // "p/" é "para", não o tamanho P.
  [/\bp\//g, ' para '],
]

/** Palavras que não ajudam a distinguir um produto de outro. */
const STOPWORDS: ReadonlySet<string> = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'para', 'c', 'e', 'x', 'a', 'o'])

const NUMERO = /^\d+(?:,\d+)?$/

// Número de embalagem: "cx 12", "caixa c/50", "pct 25", "c/ 100", "kit 3" → "12un", "50un"…, desde que o
// número não seja medida ("pacote 5 kg") nem já tenha unidade de contagem ("cx 12 un", "c/ 12 peças").
const UNIDADE_DEPOIS = String.raw`(?:gb|mb|tb|ml|l|lt|litros?|kg|g|gr|mg|w|v|m|mm|cm|metros?|un|und|unidades|pcs|pecas?|fls|folhas?|mat|materias?)`
const EMBALAGEM = new RegExp(
  String.raw`\b(cx|caixa|pct|pacote|kit|fardo|c\/|com)\s*(?:c\/|com)?\s*(\d+)(?![\d,]|\s*${UNIDADE_DEPOIS}(?![a-z])|\s*x\s*\d|[a-z])`,
  'g',
)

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
  // Separador de milhar: "1.000" → "1000", "1.000.000" → "1000000" (grupos de exatamente 3 dígitos).
  texto = texto.replace(/(?<![\d.,])\d{1,3}(?:\.\d{3})+(?![\d.])/g, (milhar) => milhar.replace(/\./g, ''))
  // Decimal com ponto ou vírgula vira vírgula: "3.0" e "1,30" → "3,0" e "1,30".
  texto = texto.replace(/(\d)[.,](\d)/g, '$1,$2')
  // Gramatura "75 g/m²" é a mesma coisa que "75g".
  texto = texto.replace(/g\/m[²2]/g, 'g')
  // Multiplicador de embalagem: "2 x 500ml" → "2un 500ml" (antes da regra das medidas).
  texto = texto.replace(/(\d+)\s*x\s*(?=\d+(?:,\d+)?\s*(?:ml|l|lt|litros?|g|kg)(?![a-z]))/g, '$1un ')
  // Medidas: "30 x 20 x 15" → "30x20x15"; com unidade no meio, separa: "48mmx100m" → "48mm 100m".
  texto = texto.replace(/(\d)\s*x\s*(?=\d)/g, '$1x')
  texto = texto.replace(/(\d(?:mm|cm|m))x(?=\d)/g, '$1 ')
  // Modelo com hífen: "X-10" → "x10", "FI-650" → "fi650".
  texto = texto.replace(/\b([a-z]+)-(\d)/g, '$1$2')
  texto = texto.replace(EMBALAGEM, '$1 $2un')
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

/**
 * O que precisa coincidir para dois nomes serem o mesmo produto (ver `especificacoesCompativeis`).
 * - `medidas`: cada número do nome como `escrito|base`. Com unidade de dimensão, `base` é o valor
 *   na unidade-base ("1 L" → `1|1000ml`, "32GB" → `32|32gb`); sem unidade, `base` fica vazia
 *   ("X10" → `10|`, "30x20x15" → `30|`, `20|`, `15|`).
 * - `quantidades`: números de contagem da embalagem ("cx 12", "500 folhas", "12 peças").
 * - `atributos`: `familia:valor` dos atributos que distinguem variantes ("cor:azul", "tamanho:p").
 */
export type Especificacao = {
  medidas: readonly string[]
  quantidades: readonly string[]
  atributos: readonly string[]
}

function naBase(numero: string, fator: number): string {
  const valor = Math.round(Number(numero.replace(',', '.')) * fator * 1e6) / 1e6
  return numeroCanonico(String(valor).replace('.', ','))
}

/** Especificação a partir dos termos normalizados. Listas ordenadas e sem repetição. */
export function especificacao(listaDeTermos: readonly string[]): Especificacao {
  const medidas = new Set<string>()
  const quantidades = new Set<string>()
  const atributos = new Set<string>()
  for (const termo of listaDeTermos) {
    const familia = ATRIBUTOS[termo]
    if (familia !== undefined) {
      atributos.add(`${familia}:${termo}`)
      continue
    }
    if (!/\d/.test(termo)) continue
    const comUnidade = /^(\d+(?:,\d+)?)([a-z]+)$/.exec(termo)
    if (comUnidade) {
      const numero = comUnidade[1]!
      const unidade = comUnidade[2]!
      if (UNIDADES_DE_QUANTIDADE.has(unidade)) {
        quantidades.add(numero)
        continue
      }
      const base = BASE[unidade]
      medidas.add(base ? `${numero}|${naBase(numero, base[1])}${base[0]}` : `${numero}|${numero}${unidade}`)
      continue
    }
    for (const numero of termo.match(/\d+(?:,\d+)?/g) ?? []) medidas.add(`${numeroCanonico(numero)}|`)
  }
  const ordenar = (conjunto: Set<string>) => [...conjunto].sort()
  return { medidas: ordenar(medidas), quantidades: ordenar(quantidades), atributos: ordenar(atributos) }
}
