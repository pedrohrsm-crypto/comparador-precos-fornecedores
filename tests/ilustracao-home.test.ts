// A ilustração da home usa quatro ofertas escritas à mão: precisam ser as do seed (nome, fornecedor e preço).
import { describe, expect, it } from 'vitest'
import { OFERTAS } from '../db/seed/dados'
import { GRAFIAS } from '../src/components/IlustracaoAgrupamento.dados'

const nomeDe = (trechos: (typeof GRAFIAS)[number]['trechos']) => trechos.map((t) => (typeof t === 'string' ? t : t.divergente)).join('')

describe('ilustração da home', () => {
  it('declara quatro grafias', () => {
    expect(GRAFIAS).toHaveLength(4)
  })

  it.each(GRAFIAS.map((g) => [g.fornecedor, g] as const))('%s: grafia e preço existem no seed', (_forn, g) => {
    const achada = OFERTAS.find((o) => o.fornecedorId === g.fornecedorId && o.nome === nomeDe(g.trechos))
    expect(achada, `grafia "${nomeDe(g.trechos)}" não está no seed`).toBeDefined()
    expect(achada!.precoCentavos).toBe(g.precoCentavos)
  })
})
