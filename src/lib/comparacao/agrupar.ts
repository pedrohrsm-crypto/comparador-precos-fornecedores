// Agrupamento das ofertas do mesmo produto. Módulo puro e determinístico: a mesma entrada dá os
// mesmos grupos, na mesma ordem, com as ofertas na mesma ordem.
import { dicionarioDeMarcas, marcaDaOferta, marcasCompativeis } from './marca.ts'
import { especificacao, termos } from './normalizar.ts'
import { diceOrdenado, PESO_TERMOS, perfil, perfisCompativeis, trigramas, type Perfil } from './semelhanca.ts'

/** O mínimo que o agrupamento precisa de uma oferta. A consulta pode trazer mais campos. */
export type OfertaBase = {
  id: number
  nome: string
  categoria: string
  precoCentavos: number
  estoque: number
  fornecedorId: number
  /**
   * Marca informada pelo fornecedor. Vazia ou ausente: a comparação procura no nome uma das marcas que
   * existem nos dados (ver `marca.ts`); se não acha, a marca não barra o agrupamento (decisão #13).
   */
  marca?: string | null
  /**
   * Marca achada no nome por quem leu do banco, com o dicionário do catálogo inteiro (`lerOfertas`).
   * `null`: procurada e não achada (ou ambígua). `undefined`: não procurada; o agrupamento procura.
   */
  marcaDoNome?: string | null
}

export type Grupo<T extends OfertaBase> = {
  /** Identificador estável do grupo: o menor id de oferta dentro dele. */
  chave: number
  /** Nome legível que representa o grupo (um dos nomes como os fornecedores escreveram). */
  nome: string
  categoria: string
  /** Com estoque primeiro; dentro de cada parte, preço crescente; empate: maior estoque, depois menor id. */
  ofertas: T[]
  /** Menor e maior preço entre as ofertas com estoque (ou entre todas, se nenhuma tiver estoque). */
  menorPrecoCentavos: number
  maiorPrecoCentavos: number
  /** Maior preço − menor preço, em centavos. */
  economiaCentavos: number
  /** Quanto o menor preço economiza em relação ao maior, em % do maior (inteiro arredondado). */
  diferencaPercentual: number
  /** Todas as ofertas (com ou sem estoque) têm o mesmo preço. */
  mesmoPreco: boolean
  /** Quantas ofertas do grupo têm estoque. */
  ofertasComEstoque: number
  /** Número de fornecedores diferentes no grupo. */
  fornecedores: number
}

export type OpcoesAgrupamento = {
  /** Nota mínima (0 a 1) para duas ofertas serem candidatas ao mesmo grupo. */
  limiar?: number
  /**
   * Marcas conhecidas além das que vêm nas próprias ofertas (por exemplo, as do catálogo inteiro quando
   * a lista está filtrada), para achar a marca no nome de quem não a informou.
   */
  marcasConhecidas?: Iterable<string>
}

/** Limiar padrão, calibrado no seed: ver o teste "separa a nota mínima dentro do grupo da máxima fora". */
export const LIMIAR_PADRAO = 0.5

/**
 * O que o agrupamento precisa de cada par (nome, marca) distinto, calculado uma vez: termos e trigramas
 * numerados e em ordem (para o Dice sem tabela de hash), o perfil da regra dura e a marca.
 */
type Assinatura = {
  termos: Int32Array
  trigramas: Int32Array
  perfil: Perfil
  marca: string | null
}

/** Numera textos: o mesmo texto recebe sempre o mesmo número. */
function numerador() {
  const numeros = new Map<string, number>()
  return (textos: Iterable<string>): Int32Array => {
    const saida: number[] = []
    for (const texto of textos) {
      let n = numeros.get(texto)
      if (n === undefined) {
        n = numeros.size
        numeros.set(texto, n)
      }
      saida.push(n)
    }
    return Int32Array.from(new Set(saida)).sort()
  }
}

/** Oferta sem estoque: aparece no grupo, marcada, depois das com estoque. */
export function semEstoque(oferta: Pick<OfertaBase, 'estoque'>): boolean {
  return oferta.estoque === 0
}

/** Ordem das ofertas dentro do grupo (regra do brief #5). */
export function compararOfertas(a: OfertaBase, b: OfertaBase): number {
  return Number(semEstoque(a)) - Number(semEstoque(b)) || a.precoCentavos - b.precoCentavos || b.estoque - a.estoque || a.id - b.id
}

const ehTudoMaiusculo = (nome: string) => nome === nome.toUpperCase() && nome !== nome.toLowerCase()

/**
 * Nome do grupo: entre os nomes cuja forma normalizada é a mais frequente, o que não está todo em
 * maiúsculas, depois o mais curto, depois o primeiro em ordem alfabética.
 */
export function nomeRepresentativo(nomes: readonly string[]): string {
  if (nomes.length === 0) throw new Error('Grupo sem ofertas não tem nome')
  const frequencia = new Map<string, number>()
  const normalizados = nomes.map((nome) => termos(nome).join(' '))
  for (const n of normalizados) frequencia.set(n, (frequencia.get(n) ?? 0) + 1)
  const maior = Math.max(...frequencia.values())
  const candidatos = nomes.filter((_, i) => frequencia.get(normalizados[i]!) === maior)
  candidatos.sort(
    (a, b) =>
      Number(ehTudoMaiusculo(a)) - Number(ehTudoMaiusculo(b)) ||
      a.length - b.length ||
      (a < b ? -1 : a > b ? 1 : 0),
  )
  return candidatos[0]!
}

function montarGrupo<T extends OfertaBase>(membros: T[]): Grupo<T> {
  const ofertas = [...membros].sort(compararOfertas)
  const comEstoque = ofertas.filter((o) => !semEstoque(o))
  const base = comEstoque.length > 0 ? comEstoque : ofertas
  const menor = base[0]!.precoCentavos
  const maior = Math.max(...base.map((o) => o.precoCentavos))
  return {
    chave: Math.min(...ofertas.map((o) => o.id)),
    nome: nomeRepresentativo(ofertas.map((o) => o.nome)),
    categoria: ofertas[0]!.categoria,
    ofertas,
    menorPrecoCentavos: menor,
    maiorPrecoCentavos: maior,
    economiaCentavos: maior - menor,
    diferencaPercentual: maior === 0 ? 0 : Math.round(((maior - menor) / maior) * 100),
    mesmoPreco: ofertas.every((o) => o.precoCentavos === ofertas[0]!.precoCentavos),
    ofertasComEstoque: comEstoque.length,
    fornecedores: new Set(ofertas.map((o) => o.fornecedorId)).size,
  }
}

/**
 * A oferta é a de menor preço do grupo (a que a tela destaca)? Empate destaca todas as do mesmo preço.
 * Oferta sem estoque só é destacada se nenhuma do grupo tiver estoque.
 */
export function ehMenorPreco<T extends OfertaBase>(grupo: Grupo<T>, oferta: T): boolean {
  if (oferta.precoCentavos !== grupo.menorPrecoCentavos) return false
  return !semEstoque(oferta) || grupo.ofertas.every(semEstoque)
}

/** Ordem dos grupos: mais fornecedores primeiro; depois nome; depois chave. */
function compararGrupos<T extends OfertaBase>(a: Grupo<T>, b: Grupo<T>): number {
  return b.fornecedores - a.fornecedores || a.nome.localeCompare(b.nome, 'pt-BR') || a.chave - b.chave
}

/**
 * Union-find sobre os nós de uma categoria (cada nó: ofertas com a mesma assinatura). Cada par de nós
 * é avaliado uma vez: incompatível vai para o bitset de incompatíveis dos dois; compatível com nota
 * ≥ `limiar` vira candidato. Os candidatos se unem da nota maior para a menor (empate: o nó mais antigo
 * primeiro). Cada raiz guarda dois bitsets, o dos seus membros e o dos nós incompatíveis com algum
 * membro; dois grupos só se unem se os bitsets não se cruzam, e na fusão eles se juntam por OU. Assim
 * um nome sem capacidade não serve de ponte entre o 128GB e o 256GB, e a checagem custa O(nós/32).
 * Devolve as ofertas (índices) de cada grupo, na ordem da primeira oferta.
 */
function unirNos<A>(
  nos: readonly (readonly number[])[],
  assinaturaDe: (oferta: number) => A,
  util: (oferta: number) => boolean,
  compativeis: (a: A, b: A) => boolean,
  notaDe: (a: A, b: A) => number,
  limiar: number,
): number[][] {
  const n = nos.length
  const palavras = Math.ceil(n / 32)
  const bitset = () => new Uint32Array(palavras)
  const ligar = (b: Uint32Array, k: number) => {
    b[k >>> 5]! |= 1 << (k & 31)
  }
  const membros = nos.map((_, k) => {
    const b = bitset()
    ligar(b, k)
    return b
  })
  const incompativeis = nos.map(() => bitset())

  const candidatos: { x: number; y: number; nota: number }[] = []
  for (let x = 0; x < n; x++) {
    const ox = nos[x]![0]!
    const a = assinaturaDe(ox)
    for (let y = x + 1; y < n; y++) {
      const oy = nos[y]![0]!
      const b = assinaturaDe(oy)
      if (!compativeis(a, b)) {
        ligar(incompativeis[x]!, y)
        ligar(incompativeis[y]!, x)
      } else if (util(ox) && util(oy)) {
        const nota = notaDe(a, b)
        if (nota >= limiar && nota > 0) candidatos.push({ x, y, nota })
      }
    }
  }
  candidatos.sort((p, q) => q.nota - p.nota || p.x - q.x || p.y - q.y)

  const pai = nos.map((_, k) => k)
  const raiz = (k: number): number => {
    while (pai[k] !== k) {
      pai[k] = pai[pai[k]!]!
      k = pai[k]!
    }
    return k
  }
  const cruzam = (p: Uint32Array, q: Uint32Array) => {
    for (let w = 0; w < palavras; w++) if ((p[w]! & q[w]!) !== 0) return true
    return false
  }
  for (const { x, y } of candidatos) {
    const rx = raiz(x)
    const ry = raiz(y)
    if (rx === ry || cruzam(incompativeis[rx]!, membros[ry]!)) continue
    const [fica, sai] = rx < ry ? [rx, ry] : [ry, rx]
    pai[sai] = fica
    for (let w = 0; w < palavras; w++) {
      membros[fica]![w]! |= membros[sai]![w]!
      incompativeis[fica]![w]! |= incompativeis[sai]![w]!
    }
  }

  const porRaiz = new Map<number, number[]>()
  nos.forEach((ofertas, k) => {
    const r = raiz(k)
    const grupo = porRaiz.get(r) ?? []
    grupo.push(...ofertas)
    porRaiz.set(r, grupo)
  })
  return [...porRaiz.values()]
}

/**
 * Agrupa as ofertas do mesmo produto.
 *
 * 1. Cada nome vira termos normalizados, trigramas e a especificação numérica.
 * 2. Só se comparam ofertas da mesma categoria. Um par é candidato se as especificações forem
 *    compatíveis (regra dura) e a nota de semelhança for ≥ `limiar`.
 * 3. Os candidatos são unidos (union-find) da nota maior para a menor; dois grupos só se unem se
 *    TODOS os pares entre eles tiverem especificações compatíveis. Isso impede que um nome sem
 *    capacidade ("Kavora X10") sirva de ponte entre o 128GB e o 256GB (ver `unirNos`).
 * A regra dura inclui a marca: informada, ou achada no nome pelas marcas dos dados (`marca.ts`).
 */
export function agrupar<T extends OfertaBase>(ofertas: readonly T[], opcoes: OpcoesAgrupamento = {}): Grupo<T>[] {
  const limiar = opcoes.limiar ?? LIMIAR_PADRAO
  if (!(limiar >= 0 && limiar <= 1)) throw new RangeError(`Limiar fora de 0 a 1: ${limiar}`)

  const lista = [...ofertas].sort((a, b) => a.id - b.id)
  for (let i = 1; i < lista.length; i++) {
    if (lista[i]!.id === lista[i - 1]!.id) throw new Error(`Oferta repetida no agrupamento: id ${lista[i]!.id}`)
  }

  // Marca de cada oferta: a informada ou a achada no nome pelas marcas que existem nos dados.
  const dicionario = dicionarioDeMarcas([...lista.map((o) => o.marca), ...(opcoes.marcasConhecidas ?? [])])
  const numerar = numerador()

  // Uma assinatura por par (nome, marca) distinto; `qual[i]` é o índice da assinatura da oferta i.
  const porNome = new Map<string, number>()
  const assinaturas: Assinatura[] = []
  const qual = lista.map((o) => {
    const marca = marcaDaOferta(o, dicionario)
    const chave = `${marca ?? ''}\u0000${o.nome}`
    let k = porNome.get(chave)
    if (k === undefined) {
      k = assinaturas.length
      const termosDoNome = termos(o.nome)
      assinaturas.push({
        termos: numerar(termosDoNome),
        trigramas: numerar(trigramas(termosDoNome)),
        perfil: perfil(especificacao(termosDoNome)),
        marca,
      })
      porNome.set(chave, k)
    }
    return k
  })

  // Nome sem nenhum termo útil (só pontuação ou stopwords) não é parecido com nada, nem com o mesmo nome.
  // `k` é índice de assinatura; `unirNos` recebe a versão por oferta, `util(qual[i])`.
  const util = (k: number) => assinaturas[k]!.termos.length > 0
  const compativeis = (a: Assinatura, b: Assinatura) =>
    marcasCompativeis(a.marca, b.marca) && perfisCompativeis(a.perfil, b.perfil)
  const notaDe = (a: Assinatura, b: Assinatura) =>
    PESO_TERMOS * diceOrdenado(a.termos, b.termos) + (1 - PESO_TERMOS) * diceOrdenado(a.trigramas, b.trigramas)

  // Nós da categoria: as ofertas com a mesma assinatura já nascem juntas (nota 1, sempre compatíveis);
  // a oferta sem termo útil é um nó sozinho. Os nós ficam na ordem da primeira oferta (por id).
  const porCategoria = new Map<string, number[][]>()
  const noDaAssinatura = new Map<string, number[]>()
  lista.forEach((o, i) => {
    const nos = porCategoria.get(o.categoria) ?? []
    porCategoria.set(o.categoria, nos)
    const chave = `${o.categoria}\u0000${qual[i]!}`
    const no = util(qual[i]!) ? noDaAssinatura.get(chave) : undefined
    if (no) no.push(i)
    else {
      const novo = [i]
      nos.push(novo)
      if (util(qual[i]!)) noDaAssinatura.set(chave, novo)
    }
  })

  const grupos: Grupo<T>[] = []
  for (const nos of porCategoria.values()) {
    for (const membrosDoGrupo of unirNos(nos, (i) => assinaturas[qual[i]!]!, (i) => util(qual[i]!), compativeis, notaDe, limiar)) {
      grupos.push(montarGrupo(membrosDoGrupo.map((k) => lista[k]!)))
    }
  }
  return grupos.sort(compararGrupos)
}
