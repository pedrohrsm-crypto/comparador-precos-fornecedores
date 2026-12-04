// Leitura das ofertas com o fornecedor, para a comparação. Recebe a conexão para rodar também nos
// testes (banco em memória); o app passa `banco()`. SQL só com parâmetros `?`.
import type { DatabaseSync } from 'node:sqlite'
import type { OfertaBase } from '../comparacao/agrupar.ts'
import { dicionarioDeMarcas, extrairMarca } from '../comparacao/marca.ts'
import { colunasDaOferta, inteiro, listarMarcas, paraOfertaLida, texto, type LinhaSql, type OfertaLida } from './linha.ts'

export type OfertaComFornecedor = OfertaBase &
  OfertaLida & {
    /**
     * Sem marca informada: a marca achada no nome pelas marcas do catálogo inteiro, já normalizada
     * ("grao serrano"); `null` se não achou ou se a marca foi informada. `marca` fica como o fornecedor deixou.
     */
    marcaDoNome: string | null
    fornecedorNome: string
    cidade: string
    uf: string
  }

/** Filtros da consulta. Hoje só categoria; a frente de busca e filtros (Frente 4) acrescenta aqui. */
export type FiltrosOfertas = {
  categoria?: string
}

const selectOfertas = (db: DatabaseSync) => `
  SELECT ${colunasDaOferta(db, 'o.')}, o.fornecedor_id,
         f.nome AS fornecedor_nome, f.cidade, f.uf
  FROM ofertas o
  JOIN fornecedores f ON f.id = o.fornecedor_id`

function paraOferta(linha: LinhaSql): OfertaComFornecedor {
  return {
    ...paraOfertaLida(linha),
    marcaDoNome: null,
    fornecedorId: inteiro(linha, 'fornecedor_id'),
    fornecedorNome: texto(linha, 'fornecedor_nome'),
    cidade: texto(linha, 'cidade'),
    uf: texto(linha, 'uf'),
  }
}

/**
 * Ofertas com o fornecedor, em ordem de id. Quem não informou a marca recebe em `marcaDoNome` a marca
 * achada no nome pelas marcas do catálogo inteiro, não só das ofertas filtradas: com um filtro, a oferta de outra marca
 * poderia ficar de fora do dicionário e a marca deixaria de barrar o agrupamento (decisão #14).
 */
export function lerOfertas(db: DatabaseSync, filtros: FiltrosOfertas = {}): OfertaComFornecedor[] {
  const condicoes: string[] = []
  const parametros: string[] = []
  if (filtros.categoria !== undefined) {
    condicoes.push('o.categoria = ?')
    parametros.push(filtros.categoria)
  }
  const onde = condicoes.length > 0 ? ` WHERE ${condicoes.join(' AND ')}` : ''
  const ofertas = db
    .prepare(`${selectOfertas(db)}${onde} ORDER BY o.id`)
    .all(...parametros)
    .map(paraOferta)
  if (ofertas.every((o) => o.marca !== null)) return ofertas
  const dicionario = dicionarioDeMarcas(listarMarcas(db))
  return ofertas.map((o) => (o.marca !== null ? o : { ...o, marcaDoNome: extrairMarca(o.nome, dicionario) }))
}
