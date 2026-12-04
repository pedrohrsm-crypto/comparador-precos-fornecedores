// Leitura das ofertas com o fornecedor, para a comparação. Recebe a conexão para rodar também nos
// testes (banco em memória); o app passa `banco()`. SQL só com parâmetros `?`.
import type { DatabaseSync } from 'node:sqlite'
import type { OfertaBase } from '../comparacao/agrupar.ts'

export type OfertaComFornecedor = OfertaBase & {
  unidade: string
  fornecedorNome: string
  cidade: string
  uf: string
}

/** Filtros da consulta; todos opcionais e combinados com E. Preço em centavos, limites incluídos. */
export type FiltrosOfertas = {
  ids?: readonly number[]
  categoria?: string
  precoMinCentavos?: number
  precoMaxCentavos?: number
  soComEstoque?: boolean
  uf?: string
}

const SELECT_OFERTAS = `
  SELECT o.id, o.nome, o.categoria, o.unidade, o.preco_centavos, o.estoque, o.fornecedor_id,
         f.nome AS fornecedor_nome, f.cidade, f.uf
  FROM ofertas o
  JOIN fornecedores f ON f.id = o.fornecedor_id`

function inteiro(linha: Record<string, unknown>, coluna: string): number {
  const valor = linha[coluna]
  const numero = typeof valor === 'bigint' ? Number(valor) : valor
  if (typeof numero !== 'number' || !Number.isSafeInteger(numero)) {
    throw new Error(`Coluna ${coluna} não é inteiro: ${String(valor)}`)
  }
  return numero
}

function texto(linha: Record<string, unknown>, coluna: string): string {
  const valor = linha[coluna]
  if (typeof valor !== 'string') throw new Error(`Coluna ${coluna} não é texto: ${String(valor)}`)
  return valor
}

function paraOferta(linha: Record<string, unknown>): OfertaComFornecedor {
  return {
    id: inteiro(linha, 'id'),
    nome: texto(linha, 'nome'),
    categoria: texto(linha, 'categoria'),
    unidade: texto(linha, 'unidade'),
    precoCentavos: inteiro(linha, 'preco_centavos'),
    estoque: inteiro(linha, 'estoque'),
    fornecedorId: inteiro(linha, 'fornecedor_id'),
    fornecedorNome: texto(linha, 'fornecedor_nome'),
    cidade: texto(linha, 'cidade'),
    uf: texto(linha, 'uf'),
  }
}

/** Ofertas com o fornecedor, em ordem de id. */
export function lerOfertas(db: DatabaseSync, filtros: FiltrosOfertas = {}): OfertaComFornecedor[] {
  const condicoes: string[] = []
  const parametros: (string | number)[] = []
  if (filtros.ids !== undefined) {
    // Lista vazia: nenhuma oferta (e `IN ()` é erro de sintaxe no SQLite).
    if (filtros.ids.length === 0) return []
    condicoes.push(`o.id IN (${filtros.ids.map(() => '?').join(', ')})`)
    parametros.push(...filtros.ids)
  }
  if (filtros.categoria !== undefined) {
    // Sem diferenciar maiúsculas: a lista de categorias da tela junta "Limpeza" e "limpeza" numa só.
    condicoes.push('o.categoria = ? COLLATE NOCASE')
    parametros.push(filtros.categoria)
  }
  if (filtros.precoMinCentavos !== undefined) {
    condicoes.push('o.preco_centavos >= ?')
    parametros.push(filtros.precoMinCentavos)
  }
  if (filtros.precoMaxCentavos !== undefined) {
    condicoes.push('o.preco_centavos <= ?')
    parametros.push(filtros.precoMaxCentavos)
  }
  if (filtros.soComEstoque) condicoes.push('o.estoque > 0')
  if (filtros.uf !== undefined) {
    condicoes.push('f.uf = ?')
    parametros.push(filtros.uf)
  }
  const onde = condicoes.length > 0 ? ` WHERE ${condicoes.join(' AND ')}` : ''
  return db
    .prepare(`${SELECT_OFERTAS}${onde} ORDER BY o.id`)
    .all(...parametros)
    .map(paraOferta)
}
