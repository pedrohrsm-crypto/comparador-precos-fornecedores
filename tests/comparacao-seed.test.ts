import type { DatabaseSync } from 'node:sqlite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { OFERTAS } from '../db/seed/dados'
import { agrupar, termos } from '@/lib/comparacao'
import { diretorioMigrations } from '@/lib/db/caminho'
import { abrirBanco, prepararBanco } from '@/lib/db/migrar'
import { lerOfertas } from '@/lib/ofertas/leitura'

let db: DatabaseSync
beforeAll(() => {
  db = abrirBanco(':memory:')
  prepararBanco(db, diretorioMigrations(process.cwd()))
})
afterAll(() => db.close())

describe('lerOfertas', () => {
  it('traz todas as ofertas do seed com o fornecedor, em ordem de id', () => {
    const ofertas = lerOfertas(db)
    expect(ofertas).toHaveLength(OFERTAS.length)
    expect(ofertas.map((o) => o.id)).toEqual([...ofertas.map((o) => o.id)].sort((a, b) => a - b))
    const kavora = ofertas.find((o) => o.nome === 'KAVORA X-10 128GB PRETO')
    expect(kavora).toEqual({
      id: expect.any(Number),
      nome: 'KAVORA X-10 128GB PRETO',
      marca: 'Kávora',
      marcaDoNome: null,
      categoria: 'Eletrônicos',
      unidade: 'un',
      precoCentavos: 179990,
      estoque: 5,
      fornecedorId: 3,
      fornecedorNome: 'Comercial Rio Sereno',
      cidade: 'Curitiba',
      uf: 'PR',
    })
  })

  it('filtra por categoria com comparação exata', () => {
    const limpeza = lerOfertas(db, { categoria: 'Limpeza' })
    expect(limpeza.length).toBe(OFERTAS.filter((o) => o.categoria === 'Limpeza').length)
    expect(new Set(limpeza.map((o) => o.categoria))).toEqual(new Set(['Limpeza']))
    expect(lerOfertas(db, { categoria: 'limpeza' })).toEqual([])
    expect(lerOfertas(db, { categoria: "Limpeza' OR '1'='1" })).toEqual([])
  })
})

describe('agrupamento sobre o seed no banco', () => {
  it('nenhum grupo mistura tokens numéricos diferentes (capacidade, voltagem, volume, peso, modelo)', () => {
    // Oráculo independente do algoritmo: compara os termos com número e unidade (ou letra + número)
    // entre as ofertas do grupo que trazem esse tipo de termo.
    const tipos: [string, RegExp][] = [
      ['capacidade', /^\d+(?:,\d+)?(?:gb|tb|mb)$/],
      ['voltagem', /^\d+v$/],
      ['potência', /^\d+w$/],
      ['volume', /^\d+(?:,\d+)?(?:ml|l)$/],
      ['peso', /^\d+(?:,\d+)?(?:g|kg)$/],
      ['modelo', /^(?:x|n|m|b|c|fi)\d+$/],
    ]
    const grupos = agrupar(lerOfertas(db))
    for (const grupo of grupos) {
      for (const [tipo, padrao] of tipos) {
        const conjuntos = grupo.ofertas
          .map((o) => termos(o.nome).filter((t) => padrao.test(t)).sort().join(' '))
          .filter((c) => c !== '')
        expect(new Set(conjuntos).size, `${grupo.nome} (${tipo}): ${[...new Set(conjuntos)].join(' × ')}`).toBeLessThanOrEqual(1)
      }
    }
  })

  it('o resultado bate com o gabarito do seed (nome por nome)', () => {
    const gabarito = new Map(OFERTAS.map((o) => [o.nome, o.produto]))
    const grupos = agrupar(lerOfertas(db))
    expect(grupos).toHaveLength(new Set(OFERTAS.map((o) => o.produto)).size)
    for (const grupo of grupos) {
      expect(new Set(grupo.ofertas.map((o) => gabarito.get(o.nome))).size, grupo.nome).toBe(1)
    }
  })
})
