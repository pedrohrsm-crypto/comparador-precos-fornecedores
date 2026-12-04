// Agrupamento das ofertas do mesmo produto. Módulo puro e determinístico: a mesma entrada dá os
// mesmos grupos, na mesma ordem, com as ofertas na mesma ordem.
import { especificacao, termos } from './normalizar.ts'
import { type Assinatura, especificacoesCompativeis, nota, trigramas } from './semelhanca.ts'

/** O mínimo que o agrupamento precisa de uma oferta. A consulta pode trazer mais campos. */
export type OfertaBase = {
  id: number
  nome: string
  categoria: string
  precoCentavos: number
  estoque: number
  fornecedorId: number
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
}

/** Limiar padrão, calibrado no seed: ver o teste "separa a nota mínima dentro do grupo da máxima fora". */
export const LIMIAR_PADRAO = 0.5

function assinar(nome: string): Assinatura {
  const lista = termos(nome)
  return {
    termos: new Set(lista),
    trigramas: trigramas(lista),
    especificacao: especificacao(lista),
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
 * Agrupa as ofertas do mesmo produto.
 *
 * 1. Cada nome vira termos normalizados, trigramas e a especificação numérica.
 * 2. Só se comparam ofertas da mesma categoria. Um par é candidato se as especificações forem
 *    compatíveis (regra dura) e a nota de semelhança for ≥ `limiar`.
 * 3. Os candidatos são unidos (union-find) da nota maior para a menor; dois grupos só se unem se
 *    TODOS os pares entre eles tiverem especificações compatíveis. Isso impede que um nome sem
 *    capacidade ("Nebula X10") sirva de ponte entre o 128GB e o 256GB.
 */
export function agrupar<T extends OfertaBase>(ofertas: readonly T[], opcoes: OpcoesAgrupamento = {}): Grupo<T>[] {
  const limiar = opcoes.limiar ?? LIMIAR_PADRAO
  if (!(limiar >= 0 && limiar <= 1)) throw new RangeError(`Limiar fora de 0 a 1: ${limiar}`)

  const lista = [...ofertas].sort((a, b) => a.id - b.id)
  for (let i = 1; i < lista.length; i++) {
    if (lista[i]!.id === lista[i - 1]!.id) throw new Error(`Oferta repetida no agrupamento: id ${lista[i]!.id}`)
  }

  // Uma assinatura por nome distinto; `qual[i]` é o índice da assinatura da oferta i.
  const porNome = new Map<string, number>()
  const assinaturas: Assinatura[] = []
  const qual = lista.map((o) => {
    let k = porNome.get(o.nome)
    if (k === undefined) {
      k = assinaturas.length
      assinaturas.push(assinar(o.nome))
      porNome.set(o.nome, k)
    }
    return k
  })

  // Compatibilidade e nota calculadas uma vez por par de nomes distintos (o catálogo repete nomes).
  type Par = { compativel: boolean; nota: number }
  const pares = new Map<number, Par>()
  const avaliar = (ka: number, kb: number): Par => {
    const [x, y] = ka <= kb ? [ka, kb] : [kb, ka]
    const chave = x * assinaturas.length + y
    let par = pares.get(chave)
    if (!par) {
      const a = assinaturas[x]!
      const b = assinaturas[y]!
      const compativel = especificacoesCompativeis(a.especificacao, b.especificacao)
      // Nome sem nenhum termo útil (só pontuação ou stopwords) não é parecido com nada.
      const semTermos = a.termos.size === 0 || b.termos.size === 0
      par = { compativel, nota: compativel && !semTermos ? nota(a, b) : 0 }
      pares.set(chave, par)
    }
    return par
  }

  const porCategoria = new Map<string, number[]>()
  lista.forEach((o, i) => {
    const indices = porCategoria.get(o.categoria)
    if (indices) indices.push(i)
    else porCategoria.set(o.categoria, [i])
  })

  // Union-find. Cada raiz guarda as raízes com que é incompatível (algum par entre os dois grupos
  // tem especificação incompatível); na fusão, os conjuntos se unem. Invariante: os conjuntos só
  // contêm raízes atuais e são simétricos. Assim a checagem entre grupos custa O(1) por candidato.
  const pai = lista.map((_, i) => i)
  const membros = lista.map((_, i) => [i])
  const incompativeis = lista.map(() => new Set<number>())

  const candidatos: { i: number; j: number; nota: number }[] = []
  for (const indices of porCategoria.values()) {
    for (let x = 0; x < indices.length; x++) {
      for (let y = x + 1; y < indices.length; y++) {
        const i = indices[x]!
        const j = indices[y]!
        const par = avaliar(qual[i]!, qual[j]!)
        if (!par.compativel) {
          incompativeis[i]!.add(j)
          incompativeis[j]!.add(i)
        } else if (par.nota >= limiar && par.nota > 0) {
          candidatos.push({ i, j, nota: par.nota })
        }
      }
    }
  }
  candidatos.sort((a, b) => b.nota - a.nota || a.i - b.i || a.j - b.j)

  const raiz = (i: number): number => {
    while (pai[i] !== i) {
      pai[i] = pai[pai[i]!]!
      i = pai[i]!
    }
    return i
  }
  for (const { i, j } of candidatos) {
    const ri = raiz(i)
    const rj = raiz(j)
    if (ri === rj || incompativeis[ri]!.has(rj)) continue
    const [fica, sai] = ri < rj ? [ri, rj] : [rj, ri]
    pai[sai] = fica
    membros[fica]!.push(...membros[sai]!)
    membros[sai] = []
    for (const outra of incompativeis[sai]!) {
      incompativeis[outra]!.delete(sai)
      incompativeis[outra]!.add(fica)
      incompativeis[fica]!.add(outra)
    }
    incompativeis[sai]!.clear()
  }

  const grupos: Grupo<T>[] = []
  lista.forEach((_, i) => {
    if (raiz(i) === i) grupos.push(montarGrupo(membros[i]!.map((k) => lista[k]!)))
  })
  return grupos.sort(compararGrupos)
}
