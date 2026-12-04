// Validação de uma oferta digitada (formulário) ou lida do CSV. Pura: sem banco, sem cookie.
// As regras de nome, marca, preço, estoque, categoria e unidade moram aqui e só aqui.
import { normalizarMarca } from '../comparacao/marca.ts'
import { lerPreco } from '../dinheiro.ts'

export const CAMPOS = ['nome', 'marca', 'categoria', 'unidade', 'preco', 'estoque'] as const
export type CampoOferta = (typeof CAMPOS)[number]

/** Campos que todo CSV precisa ter; `marca` é opcional (o cabeçalho antigo, sem ela, continua aceito). */
export const CAMPOS_OBRIGATORIOS = ['nome', 'categoria', 'unidade', 'preco', 'estoque'] as const

/**
 * Os campos como texto, do jeito que chegam do formulário ou do CSV. `marca` ausente (CSV sem a coluna)
 * é diferente de `marca` vazia: ausente não mexe na marca gravada; vazia apaga.
 */
export type OfertaBruta = Record<(typeof CAMPOS_OBRIGATORIOS)[number], string> & { marca?: string }

export type OfertaValida = {
  nome: string
  /**
   * `string`: a marca informada. `null`: sem marca (campo vazio). `undefined`: a origem não traz o campo
   * (CSV sem a coluna `marca`): ao atualizar uma oferta, a marca gravada fica como está.
   */
  marca?: string | null
  categoria: string
  unidade: string
  precoCentavos: number
  estoque: number
}

export type ErrosDaOferta = Partial<Record<CampoOferta, string>>

export type ResultadoValidacao = { ok: true; oferta: OfertaValida } | { ok: false; erros: ErrosDaOferta }

export const NOME_MIN = 3
export const NOME_MAX = 120
export const MARCA_MAX = 60
export const CATEGORIA_MAX = 40
export const UNIDADE_MAX = 12
/** Teto do estoque: acima disso é quase certamente erro de digitação. */
export const ESTOQUE_MAX = 999_999_999

const ESTOQUE_INTEIRO = /^\d+$/

/** Tira as pontas e junta espaços repetidos ("  a   b " → "a b"). */
function limpar(texto: string): string {
  return texto.replace(/\s+/g, ' ').trim()
}

export function validarOferta(bruta: OfertaBruta): ResultadoValidacao {
  const erros: ErrosDaOferta = {}

  const nome = limpar(bruta.nome)
  if (nome.length < NOME_MIN || nome.length > NOME_MAX) {
    erros.nome = `O nome deve ter de ${NOME_MIN} a ${NOME_MAX} caracteres.`
  }

  // Marca opcional: vazia, ou sem letra nem dígito ("-", "®"), vira `null`, porque a comparação a leria
  // como sem marca; ausente fica `undefined` (ver `OfertaValida`).
  const limpa = bruta.marca === undefined ? undefined : limpar(bruta.marca)
  const marca = limpa === undefined ? undefined : normalizarMarca(limpa) === null ? null : limpa
  if (marca && marca.length > MARCA_MAX) erros.marca = `A marca deve ter até ${MARCA_MAX} caracteres.`

  const categoria = limpar(bruta.categoria)
  if (categoria === '') erros.categoria = 'Informe a categoria.'
  else if (categoria.length > CATEGORIA_MAX) erros.categoria = `A categoria deve ter até ${CATEGORIA_MAX} caracteres.`

  const unidade = limpar(bruta.unidade)
  if (unidade === '') erros.unidade = 'Informe a unidade (por exemplo, un, kg, cx).'
  else if (unidade.length > UNIDADE_MAX) erros.unidade = `A unidade deve ter até ${UNIDADE_MAX} caracteres.`

  const preco = lerPreco(bruta.preco)
  if (!preco.ok) erros.preco = preco.erro

  const textoEstoque = bruta.estoque.trim()
  const estoque = ESTOQUE_INTEIRO.test(textoEstoque) ? Number(textoEstoque) : Number.NaN
  if (!Number.isSafeInteger(estoque) || estoque > ESTOQUE_MAX) {
    erros.estoque = 'O estoque deve ser um número inteiro maior ou igual a zero.'
  }

  if (Object.keys(erros).length > 0 || !preco.ok) return { ok: false, erros }
  const oferta: OfertaValida = { nome, categoria, unidade, precoCentavos: preco.centavos, estoque }
  if (marca !== undefined) oferta.marca = marca
  return { ok: true, oferta }
}

/**
 * `id` de oferta vindo do cliente (o `id` vinculado com `bind` numa Server Action pode ser trocado no
 * navegador): só vale inteiro positivo seguro. NaN, fração, negativo, zero, texto e número acima de
 * 2^53 não valem.
 */
export function idDeOfertaValido(id: unknown): id is number {
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0
}

/** Junta os erros de campo numa frase só (usada pela linha de erro da importação). */
export function resumirErros(erros: ErrosDaOferta): string {
  return CAMPOS.flatMap((campo) => (erros[campo] ? [erros[campo]] : [])).join(' ')
}
