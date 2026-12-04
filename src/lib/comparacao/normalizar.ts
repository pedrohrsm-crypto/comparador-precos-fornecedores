// Normalização do nome de um produto, escrito livremente pelo fornecedor, para uma forma canônica
// comparável, e extração da especificação (números com dimensão, quantidade da embalagem e
// atributos que distinguem variantes). Módulo puro (sem banco, sem React).

// As tabelas são `Map`, nunca objeto literal: a chave vem do texto do fornecedor, e um objeto devolveria
// o que está no protótipo ("constructor", "__proto__", "toString") — catálogo de erros 04, 8.5.
const tabela = (pares: readonly (readonly [string, string])[]): ReadonlyMap<string, string> => new Map(pares)

/** Unidades que se colam ao número anterior ("128 GB" → "128gb"). Chave: grafia; valor: forma canônica. */
const UNIDADES = tabela([
  ['gb', 'gb'],
  ['mb', 'mb'],
  ['tb', 'tb'],
  ['ml', 'ml'],
  ['l', 'l'],
  ['lt', 'l'],
  ['litro', 'l'],
  ['litros', 'l'],
  ['kg', 'kg'],
  ['g', 'g'],
  ['gr', 'g'],
  ['gramas', 'g'],
  ['mg', 'mg'],
  ['w', 'w'],
  ['v', 'v'],
  ['m', 'm'],
  ['metro', 'm'],
  ['metros', 'm'],
  ['mm', 'mm'],
  ['cm', 'cm'],
  ['fls', 'fls'],
  ['folhas', 'fls'],
  ['folha', 'fls'],
  ['un', 'un'],
  ['und', 'un'],
  ['unidades', 'un'],
  ['pcs', 'pecas'],
  ['pecas', 'pecas'],
  ['peca', 'pecas'],
  ['rolo', 'rolos'],
  ['rolos', 'rolos'],
  ['mat', 'materias'],
  ['materia', 'materias'],
  ['materias', 'materias'],
])

/** Palavras com o mesmo sentido viram uma só (palavra genérica de categoria, abreviação, gênero). */
const SINONIMOS = tabela([
  ['celular', 'smartphone'],
  ['laptop', 'notebook'],
  ['wireless', 'semfio'],
  ['bt', 'bluetooth'],
  ['cx', 'caixa'],
  ['pct', 'pacote'],
  ['pc', 'pacote'],
  ['univ', 'universitario'],
  ['resma', 'pacote'],
  ['transp', 'transparente'],
  ['preta', 'preto'],
  ['branca', 'branco'],
  ['vermelha', 'vermelho'],
  ['amarela', 'amarelo'],
  ['roxa', 'roxo'],
  ['dourada', 'dourado'],
  ['prateado', 'prata'],
  ['prateada', 'prata'],
])

/** Unidade escrita por extenso sem número antes ("folhas" em "c/ folhas") também fica canônica. */
const UNIDADES_SOLTAS = tabela([
  ['folhas', 'fls'],
  ['folha', 'fls'],
  ['unidades', 'un'],
  ['pcs', 'pecas'],
  ['peca', 'pecas'],
  ['litro', 'l'],
  ['litros', 'l'],
  ['metros', 'm'],
  ['materia', 'materias'],
  ['mat', 'materias'],
])

/** Unidades de contagem: o número que as acompanha é a quantidade da embalagem. */
const UNIDADES_DE_QUANTIDADE: ReadonlySet<string> = new Set(['un', 'pecas', 'fls', 'rolos'])

/** Unidades com dimensão: valor convertido para a unidade-base da dimensão ("1l" = "1000ml", "1tb" = "1000gb"). */
const BASE: ReadonlyMap<string, readonly [string, number]> = new Map([
  ['tb', ['gb', 1000]],
  ['gb', ['gb', 1]],
  ['mb', ['gb', 0.001]],
  ['l', ['ml', 1000]],
  ['ml', ['ml', 1]],
  ['kg', ['g', 1000]],
  ['g', ['g', 1]],
  ['mg', ['g', 0.001]],
  ['m', ['mm', 1000]],
  ['cm', ['mm', 10]],
  ['mm', ['mm', 1]],
  ['w', ['w', 1]],
  ['v', ['v', 1]],
] as const)

/**
 * Atributos que distinguem variantes do mesmo produto. Se os dois nomes trazem um atributo da mesma
 * família com valores diferentes (azul × preto, P × G, neutro × limão), não são o mesmo produto.
 */
const ATRIBUTOS = tabela([
  ...['preto', 'branco', 'azul', 'vermelho', 'verde', 'amarelo', 'rosa', 'cinza', 'prata', 'dourado', 'roxo']
    .concat(['laranja', 'marrom', 'bege', 'grafite', 'transparente', 'colorido'])
    .map((cor) => [cor, 'cor'] as const),
  ...['pp', 'p', 'm', 'g', 'gg', 'xg', 'xgg'].map((tamanho) => [tamanho, 'tamanho'] as const),
  ...['neutro', 'limao', 'coco', 'lavanda', 'morango', 'chocolate', 'baunilha', 'menta', 'uva', 'maca']
    .concat(['pessego', 'eucalipto', 'floral', 'citrico', 'original'])
    .map((sabor) => [sabor, 'sabor'] as const),
])

/**
 * Qualificadores que mudam o produto e precisam coincidir, inclusive na ausência: "X10" × "X10 Pro"
 * não é o mesmo aparelho, e pilha "AA" × "AAA" não é a mesma pilha.
 */
const QUALIFICADORES: ReadonlySet<string> = new Set(['pro', 'max', 'plus', 'mini', 'lite', 'ultra', 'aa', 'aaa'])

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
/** Bloco de medidas sem unidade colada: "30x20x15", "1,3x100". */
const BLOCO_PURO = /^\d+(?:,\d+)?(?:x\d+(?:,\d+)?)+$/

// Número de embalagem: "cx 12", "caixa c/50", "pct 25", "c/ 100", "kit 3" → "12un", "50un"…, desde que o
// número não seja medida ("pacote 5 kg") nem já tenha unidade de contagem ("cx 12 un", "c/ 12 peças").
const UNIDADE_DEPOIS = String.raw`(?:gb|mb|tb|ml|l|lt|litros?|kg|g|gr|mg|w|v|m|mm|cm|metros?|un|und|unidades|pcs|pecas?|fls|folhas?|rolos?|mat|materias?)`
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
  // Medidas com a mesma unidade dos dois lados: "1,3 m x 100 m" → "1,3x100 m" (uma medida só).
  // Repete até estabilizar, para juntar três lados ou mais: "30cm x 20cm x 15cm" → "30x20x15 cm".
  for (let anterior = ''; anterior !== texto; ) {
    anterior = texto
    texto = texto.replace(
      /(\d+(?:,\d+)?)\s*(mm|cm|m)\s*x\s*(\d+(?:,\d+)?)\s*\2(?![a-z])/g,
      (_, a: string, unidade: string, b: string) => `${a}x${b} ${unidade}`,
    )
  }
  // Medidas: "30 x 20 x 15" → "30x20x15"; com unidades diferentes, separa: "48mmx100m" → "48mm 100m".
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
      const unidade = proximo === undefined ? undefined : UNIDADES.get(proximo)
      if (unidade !== undefined) {
        saida.push(numero + unidade)
        i++
      } else {
        saida.push(numero)
      }
      continue
    }
    // Bloco de medidas seguido da unidade de comprimento: "30x20x15 cm" → "30x20x15cm" e
    // "1,3x100 m" → "1,3x100m". Sem isto a unidade se perdia e o "m" que sobrava virava o tamanho M.
    const unidadeDoBloco = proximo === undefined ? undefined : UNIDADES.get(proximo)
    if (BLOCO_PURO.test(atual) && unidadeDoBloco !== undefined && BASE.get(unidadeDoBloco)?.[0] === 'mm') {
      saida.push(atual + unidadeDoBloco)
      i++
      continue
    }
    const colado = /^(\d+(?:,\d+)?)([a-z]+)$/.exec(atual)
    if (colado) {
      const unidade = UNIDADES.get(colado[2]!)
      saida.push(numeroCanonico(colado[1]!) + (unidade ?? colado[2]!))
      continue
    }
    const palavra = SINONIMOS.get(atual) ?? UNIDADES_SOLTAS.get(atual) ?? atual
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
 * Todas as listas são multiconjuntos ordenados: a repetição conta ("20x20x20" não é "20x30x40").
 * - `medidas`: `dimensão:valor`. Com unidade, o valor vai para a unidade-base da dimensão
 *   ("1 L" → `ml:1000`, "1TB" → `gb:1000`, "32MB" → `gb:0,032`). Um bloco AxBxC é uma medida só,
 *   na ordem escrita, em milímetros se tiver unidade ("30x20x15 cm" → `dimensoes:mm:300x200x150`;
 *   "30x20x15" → `dimensoes:?:30x20x15`). Um número sem unidade fica na dimensão
 *   `n` ("X10" → `n:10`, "tipo 1" → `n:1`) e nunca cobre uma medida com unidade.
 * - `quantidades`: números de contagem da embalagem ("cx 12", "500 folhas", "12 peças", "12 rolos").
 * - `atributos`: `familia:valor` dos atributos que distinguem variantes ("cor:azul", "tamanho:p").
 * - `qualificadores`: "pro", "max", "mini", "aa", "aaa"…, que precisam coincidir inclusive na ausência.
 */
export type Especificacao = {
  medidas: readonly string[]
  quantidades: readonly string[]
  atributos: readonly string[]
  qualificadores: readonly string[]
}

function naBase(numero: string, fator: number): string {
  const valor = Math.round(Number(numero.replace(',', '.')) * fator * 1e6) / 1e6
  return numeroCanonico(String(valor).replace('.', ','))
}

const BLOCO = /^(\d+(?:,\d+)?(?:x\d+(?:,\d+)?)+)([a-z]*)$/

/** Especificação a partir dos termos normalizados. Listas ordenadas, com repetição. */
export function especificacao(listaDeTermos: readonly string[]): Especificacao {
  const medidas: string[] = []
  const quantidades: string[] = []
  const atributos: string[] = []
  const qualificadores: string[] = []
  for (const termo of listaDeTermos) {
    const familia = ATRIBUTOS.get(termo)
    if (familia !== undefined) {
      atributos.push(`${familia}:${termo}`)
      continue
    }
    if (QUALIFICADORES.has(termo)) {
      qualificadores.push(termo)
      continue
    }
    if (!/\d/.test(termo)) continue
    const bloco = BLOCO.exec(termo)
    if (bloco) {
      // Com unidade de comprimento, em milímetros ("30x20x15 cm" → `dimensoes:mm:300x200x150`); sem
      // unidade, os números como foram escritos (`dimensoes:?:30x20x15`), que `semelhanca.ts` compara
      // com o bloco em milímetros admitindo mm, cm ou m (a unidade omitida).
      // A unidade colada ao bloco ("30x20x15metros") passa pela mesma tabela que a separada.
      const base = BASE.get(UNIDADES.get(bloco[2]!) ?? bloco[2]!)
      const valores = bloco[1]!.split('x')
      medidas.push(
        base !== undefined && base[0] === 'mm'
          ? `dimensoes:mm:${valores.map((v) => naBase(v, base[1])).join('x')}`
          : `dimensoes:?:${valores.map(numeroCanonico).join('x')}`,
      )
      continue
    }
    const comUnidade = /^(\d+(?:,\d+)?)([a-z]+)$/.exec(termo)
    if (comUnidade) {
      const numero = comUnidade[1]!
      const unidade = comUnidade[2]!
      if (UNIDADES_DE_QUANTIDADE.has(unidade)) {
        quantidades.push(numero)
        continue
      }
      const base = BASE.get(unidade)
      medidas.push(base ? `${base[0]}:${naBase(numero, base[1])}` : `${unidade}:${numero}`)
      continue
    }
    for (const numero of termo.match(/\d+(?:,\d+)?/g) ?? []) medidas.push(`n:${numeroCanonico(numero)}`)
  }
  return {
    medidas: medidas.sort(),
    quantidades: quantidades.sort(),
    atributos: atributos.sort(),
    qualificadores: qualificadores.sort(),
  }
}
