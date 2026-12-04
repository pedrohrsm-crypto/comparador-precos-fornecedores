// Mapeamento de uma linha da tabela `ofertas` para objeto, num lugar só (o painel do fornecedor e a
// comparação usavam cada um o seu). Cada coluna é conferida pelo tipo: valor inesperado lança erro,
// não vira `NaN` nem "undefined" em silêncio.
//
// Tolera o schema antigo (antes da migration 0002, sem a coluna `marca`): a leitura devolve `marca: null`
// e a escrita grava sem a coluna, desde que não haja marca a gravar (ver `escrita.ts`).
import type { DatabaseSync, StatementSync } from 'node:sqlite'

/** Uma linha devolvida pelo driver (`get`/`all`), sem nomear o tipo de tabela. */
export type LinhaSql = NonNullable<ReturnType<StatementSync['get']>>

export function inteiro(linha: LinhaSql, coluna: string): number {
  const valor = Object.hasOwn(linha, coluna) ? linha[coluna] : undefined
  const numero = typeof valor === 'bigint' ? Number(valor) : valor
  if (typeof numero !== 'number' || !Number.isSafeInteger(numero)) {
    throw new Error(`Coluna ${coluna} não é inteiro: ${String(valor)}`)
  }
  return numero
}

export function texto(linha: LinhaSql, coluna: string): string {
  const valor = Object.hasOwn(linha, coluna) ? linha[coluna] : undefined
  if (typeof valor !== 'string') throw new Error(`Coluna ${coluna} não é texto: ${String(valor)}`)
  return valor
}

export function textoOuNulo(linha: LinhaSql, coluna: string): string | null {
  const valor = Object.hasOwn(linha, coluna) ? linha[coluna] : undefined
  if (valor === null) return null
  if (typeof valor !== 'string') throw new Error(`Coluna ${coluna} não é texto nem nula: ${String(valor)}`)
  return valor
}

/** O banco já tem a coluna `ofertas.marca` (migration 0002)? Consulta o schema a cada chamada: é barato. */
export function temColunaMarca(db: DatabaseSync): boolean {
  return db
    .prepare("SELECT 1 AS sim FROM pragma_table_info('ofertas') WHERE name = 'marca'")
    .get() !== undefined
}

/**
 * Colunas da oferta para o SELECT, com o prefixo da tabela (`o.` na consulta com JOIN). Sem a coluna
 * `marca` no banco, ela sai como `NULL AS marca`.
 */
export function colunasDaOferta(db: DatabaseSync, prefixo = ''): string {
  const marca = temColunaMarca(db) ? `${prefixo}marca` : 'NULL AS marca'
  return ['id', 'nome', 'categoria', 'unidade', 'preco_centavos', 'estoque']
    .map((coluna) => `${prefixo}${coluna}`)
    .concat(marca)
    .join(', ')
}

/** Os campos que toda leitura de oferta traz. */
export type OfertaLida = {
  id: number
  nome: string
  /** Como o fornecedor informou; `null` se não informou (ou o banco ainda não tem a coluna). */
  marca: string | null
  categoria: string
  unidade: string
  precoCentavos: number
  estoque: number
}

export function paraOfertaLida(linha: LinhaSql): OfertaLida {
  return {
    id: inteiro(linha, 'id'),
    nome: texto(linha, 'nome'),
    marca: textoOuNulo(linha, 'marca'),
    categoria: texto(linha, 'categoria'),
    unidade: texto(linha, 'unidade'),
    precoCentavos: inteiro(linha, 'preco_centavos'),
    estoque: inteiro(linha, 'estoque'),
  }
}

/** Marcas distintas informadas no catálogo inteiro (o dicionário da comparação). Vazio no schema antigo. */
export function listarMarcas(db: DatabaseSync): string[] {
  if (!temColunaMarca(db)) return []
  return db
    .prepare('SELECT DISTINCT marca FROM ofertas WHERE marca IS NOT NULL ORDER BY marca')
    .all()
    .map((linha) => texto(linha, 'marca'))
}
