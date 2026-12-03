import { describe, expect, it } from 'vitest'
import { especificacao, normalizar, termos } from '@/lib/comparacao'

describe('normalizar', () => {
  it('minúsculas, sem acento e sem pontuação', () => {
    expect(normalizar('Smartphone Nébula X10 (128GB) Preto')).toBe('smartphone nebula x10 128gb preto')
    expect(normalizar('Água Sanitária Orvalha!')).toBe('agua sanitaria orvalha')
  })

  it('cola a unidade ao número', () => {
    expect(normalizar('Celular 128 GB')).toBe('smartphone 128gb')
    expect(normalizar('Detergente 500 ML')).toBe('detergente 500ml')
    expect(normalizar('Detergente 1 L')).toBe('detergente 1l')
    expect(normalizar('Detergente 1 litro')).toBe('detergente 1l')
    expect(normalizar('Água 1.000 ml')).toBe('agua 1000ml')
    expect(normalizar('Furadeira 650 W - 110 V')).toBe('furadeira 650w 110v')
    expect(normalizar('Fita 48MMX100M')).toBe('fita 48mm 100m')
  })

  it('modelo sem hífen', () => {
    expect(normalizar('NEBULA X-10')).toBe('nebula x10')
    expect(normalizar('Furadeira FI-650')).toBe('furadeira fi650')
  })

  it('sinônimos de categoria e de abreviação viram uma palavra só', () => {
    expect(normalizar('Celular Nebula')).toBe(normalizar('Smartphone Nebula'))
    expect(normalizar('Laptop Kordel')).toBe(normalizar('Notebook Kordel'))
    expect(normalizar('Mouse sem fio')).toBe(normalizar('Mouse S/ FIO'))
    expect(normalizar('Mouse sem fio')).toBe(normalizar('Mouse wireless'))
    expect(normalizar('Pen drive Arquimem')).toBe('pendrive arquimem')
  })

  it('tira stopwords', () => {
    expect(normalizar('Caneta azul - caixa com 50')).toBe('caneta azul caixa 50')
    expect(normalizar('Saco de lixo para cozinha')).toBe('saco lixo cozinha')
  })

  it('decimal com vírgula ou ponto vira a mesma grafia', () => {
    expect(normalizar('Plástico 1,30 m')).toBe(normalizar('Plástico 1,3 m'))
    expect(normalizar('USB 3.0')).toBe('usb 3')
  })

  it('termos devolve a lista na ordem do nome', () => {
    expect(termos('Mouse Kordel M-3 preto')).toEqual(['mouse', 'kordel', 'm3', 'preto'])
  })
})

describe('especificacao', () => {
  const espec = (nome: string) => especificacao(termos(nome))

  it('reúne os números do nome (modelo, capacidade, voltagem, medidas)', () => {
    expect(espec('Smartphone Nebula X10 128GB')).toEqual(['10', '128'])
    expect(espec('Furadeira FI-650 650W 110V')).toEqual(['110', '650'])
    expect(espec('Caixa 30 x 20 x 15 cm')).toEqual(['15', '20', '30'])
    expect(espec('Mouse Kordel preto')).toEqual([])
  })

  it('litro e quilo na mesma base de mililitro e grama', () => {
    expect(espec('Detergente 1 L')).toEqual(espec('Detergente 1000 ml'))
    expect(espec('Detergente 1 L')).not.toEqual(espec('Detergente 500 ml'))
    expect(espec('Arroz 5 kg')).toEqual(['5000'])
    expect(espec('Água 1,5 L')).toEqual(['1500'])
  })
})
