import type { DatabaseSync } from 'node:sqlite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { OFERTAS } from '../db/seed/dados'
import { agrupar, especificacao, termos } from '@/lib/comparacao'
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
    const nebula = ofertas.find((o) => o.nome === 'NEBULA X-10 128GB PRETO')
    expect(nebula).toEqual({
      id: expect.any(Number),
      nome: 'NEBULA X-10 128GB PRETO',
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
  it('nenhum grupo mistura especificações numéricas diferentes', () => {
    for (const grupo of agrupar(lerOfertas(db))) {
      const especificacoes = new Set(grupo.ofertas.map((o) => especificacao(termos(o.nome)).join(' ')))
      // Uma só especificação, ou duas em que uma contém a outra (nome que omite um número, ex.: "USB 3.0").
      const lista = [...especificacoes].map((e) => new Set(e.split(' ').filter(Boolean)))
      for (const a of lista) {
        for (const b of lista) {
          const [menor, maior] = a.size <= b.size ? [a, b] : [b, a]
          expect([...menor].every((v) => maior.has(v)), `${grupo.nome}: ${[...especificacoes].join(' × ')}`).toBe(true)
        }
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
