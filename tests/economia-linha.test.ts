// Texto da economia da 1ª linha do cartão: só formatação dos números que o módulo da comparação já calculou.
import { describe, expect, it } from 'vitest'
import { agrupar } from '../src/lib/comparacao'
import { economiaDaLinha } from '../src/components/comparacao/economia'

const oferta = (id: number, precoCentavos: number) => ({ id, nome: 'Celular Kavora X10 128 GB preto', categoria: 'Eletrônicos', unidade: 'un', precoCentavos, estoque: 5, fornecedorId: id })

describe('economiaDaLinha', () => {
  it('mostra a economia com sinal, valor e percentual', () => {
    const [grupo] = agrupar([oferta(1, 100000), oferta(2, 112500)])
    const texto = economiaDaLinha(grupo!)
    expect(texto).toMatch(/^− R\$\s125,00 \(11%\)$/)
  })

  it('sem economia (uma oferta só ou preços iguais) não mostra nada', () => {
    expect(economiaDaLinha(agrupar([oferta(1, 100000)])[0]!)).toBeNull()
    expect(economiaDaLinha(agrupar([oferta(1, 100000), oferta(2, 100000)])[0]!)).toBeNull()
  })
})
