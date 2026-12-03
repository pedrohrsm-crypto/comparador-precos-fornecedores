// Validação de uma oferta digitada (formulário) ou lida do CSV. Pura: sem banco, sem cookie.
// As regras de nome, preço, estoque, categoria e unidade moram aqui e só aqui.
import { lerPreco } from '../dinheiro.ts'

export const CAMPOS = ['nome', 'categoria', 'unidade', 'preco', 'estoque'] as const
export type CampoOferta = (typeof CAMPOS)[number]

/** Os cinco campos como texto, do jeito que chegam do formulário ou do CSV. */
export type OfertaBruta = Record<CampoOferta, string>

export type OfertaValida = {
  nome: string
  categoria: string
  unidade: string
  precoCentavos: number
  estoque: number
}

export type ErrosDaOferta = Partial<Record<CampoOferta, string>>

export type ResultadoValidacao = { ok: true; oferta: OfertaValida } | { ok: false; erros: ErrosDaOferta }

export const NOME_MIN = 3
export const NOME_MAX = 120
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
  return { ok: true, oferta: { nome, categoria, unidade, precoCentavos: preco.centavos, estoque } }
}

/** Junta os erros de campo numa frase só (usada pela linha de erro da importação). */
export function resumirErros(erros: ErrosDaOferta): string {
  return CAMPOS.flatMap((campo) => (erros[campo] ? [erros[campo]] : [])).join(' ')
}

/** Id de rota ou formulário: só inteiro positivo; o resto é `null`. */
export function lerIdPositivo(valor: string | undefined | null): number | null {
  if (!valor || !/^[1-9]\d{0,9}$/.test(valor)) return null
  return Number(valor)
}
