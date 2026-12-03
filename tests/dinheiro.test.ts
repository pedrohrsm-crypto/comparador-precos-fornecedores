import { describe, expect, it } from 'vitest'
import { formatarCentavos, lerPreco } from '@/lib/dinheiro'

const NBSP = ' '

describe('formatarCentavos', () => {
  it.each([
    [12990, `R$${NBSP}129,90`],
    [0, `R$${NBSP}0,00`],
    [5, `R$${NBSP}0,05`],
    [100, `R$${NBSP}1,00`],
    [123456, `R$${NBSP}1.234,56`],
    [123456789, `R$${NBSP}1.234.567,89`],
    [-990, `-R$${NBSP}9,90`],
  ])('%i → %s', (centavos, esperado) => {
    expect(formatarCentavos(centavos)).toBe(esperado)
  })

  it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 2])('rejeita %s', (valor) => {
    expect(() => formatarCentavos(valor)).toThrow(RangeError)
  })
})

describe('lerPreco', () => {
  it.each([
    ['1.234,56', 123456],
    ['1234.56', 123456],
    ['12,9', 1290],
    ['12,90', 1290],
    ['12.5', 1250],
    ['1234', 123400],
    ['1.234', 123400],
    ['1.234.567,8', 123456780],
    ['0', 0],
    ['0,01', 1],
    ['R$ 129,90', 12990],
    [`R$${NBSP}129,90`, 12990],
    ['  7,5  ', 750],
  ])('"%s" → %i centavos', (texto, centavos) => {
    expect(lerPreco(texto)).toEqual({ ok: true, centavos })
  })

  it.each(['-1', '-1,00', 'R$ -5'])('rejeita negativo "%s"', (texto) => {
    expect(lerPreco(texto)).toEqual({ ok: false, erro: 'O preço não pode ser negativo.' })
  })

  it.each([
    '',
    '   ',
    'abc',
    '12,345',
    '1,234',
    '1,234.56',
    '1.23.4',
    '12,3,4',
    '1e3',
    '12.',
    ',5',
    '10 reais',
    '1.2345',
    '0.500',
    '0.050',
    '01.234',
  ])('rejeita texto inválido "%s"', (texto) => {
    expect(lerPreco(texto).ok).toBe(false)
  })

  it('rejeita valor acima do inteiro seguro', () => {
    expect(lerPreco('99999999999999999')).toEqual({ ok: false, erro: 'Preço grande demais.' })
  })

  it('ida e volta: o que formata, lê de volta', () => {
    for (const centavos of [0, 1, 99, 12990, 123456, 987654321]) {
      expect(lerPreco(formatarCentavos(centavos))).toEqual({ ok: true, centavos })
    }
  })
})
