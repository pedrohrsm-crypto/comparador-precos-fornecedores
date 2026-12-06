// A ilustração da home usa quatro ofertas escritas à mão: precisam ser as do seed (nome, fornecedor e preço).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { OFERTAS } from '../db/seed/dados'

const fonte = readFileSync('src/components/IlustracaoAgrupamento.tsx', 'utf8')

describe('ilustração da home', () => {
  const blocos = [...fonte.matchAll(/\{ id: (\d+), fornecedor: '([^']+)', fornecedorId: (\d+), trechos: \[(.*?)\], precoCentavos: (\d+) \}/g)]

  it('declara quatro grafias', () => {
    expect(blocos).toHaveLength(4)
  })

  it.each(blocos.map((b) => [b[2]!, b[3]!, b[4]!, b[5]!] as const))('%s: grafia e preço existem no seed', (_forn, fornecedorId, trechos, preco) => {
    const nome = [...trechos.matchAll(/'([^']*)'|divergente: '([^']*)'/g)].map((m) => m[1] ?? m[2]).join('')
    const achada = OFERTAS.find((o) => o.fornecedorId === Number(fornecedorId) && o.nome === nome)
    expect(achada, `grafia "${nome}" não está no seed`).toBeDefined()
    expect(achada!.precoCentavos).toBe(Number(preco))
  })
})
