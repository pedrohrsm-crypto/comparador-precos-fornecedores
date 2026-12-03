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
    expect(normalizar('Caneta azul - caixa com 50')).toBe('caneta azul caixa 50un')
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

  it('medidas: número escrito e valor na unidade-base; sem unidade, base vazia', () => {
    expect(espec('Smartphone Nebula X10 128GB').medidas).toEqual(['10|', '128|128gb'])
    expect(espec('Furadeira FI-650 650W 110V').medidas).toEqual(['110|110v', '650|', '650|650w'])
    expect(espec('Caixa 30 x 20 x 15 cm').medidas).toEqual(['15|', '20|', '30|'])
    expect(espec('Mouse Kordel').medidas).toEqual([])
  })

  it('converte dentro da mesma dimensão: litro, quilo, terabyte, metro', () => {
    expect(espec('Detergente 1 L').medidas).toEqual(['1|1000ml'])
    expect(espec('Água 1,5 L').medidas).toEqual(['1,5|1500ml'])
    expect(espec('Arroz 5 kg').medidas).toEqual(['5|5000g'])
    expect(espec('HD 1TB').medidas).toEqual(['1|1000gb'])
    expect(espec('Pendrive 32 MB').medidas).toEqual(['32|0,032gb'])
    expect(espec('Trena 5 m').medidas).toEqual(['5|5000mm'])
  })

  it('milhar com mais de um separador', () => {
    expect(termos('Fita 1.000.000 m')).toEqual(['fita', '1000000m'])
    expect(termos('Fita 1.000 m')).toEqual(['fita', '1000m'])
  })

  it('quantidade da embalagem, em qualquer grafia', () => {
    for (const nome of ['Caneta azul cx 50', 'CANETA AZUL CAIXA C/50', 'Caneta azul - caixa com 50', 'Caneta 50 un'])
      expect(espec(nome).quantidades, nome).toEqual(['50'])
    expect(espec('Detergente 500ml cx 12 un').quantidades).toEqual(['12'])
    expect(espec('Kit 2 x 500ml').quantidades).toEqual(['2'])
    expect(espec('Kit 2 x 500ml').medidas).toEqual(['500|500ml'])
    expect(espec('Papel A4 500 folhas').quantidades).toEqual(['500'])
    expect(espec('Arroz pacote 5 kg').quantidades).toEqual([])
  })

  it('atributos que distinguem variantes: cor (com gênero), tamanho e sabor', () => {
    expect(espec('Cadeira preta').atributos).toEqual(['cor:preto'])
    expect(espec('Camiseta branca P').atributos).toEqual(['cor:branco', 'tamanho:p'])
    expect(espec('Detergente limão').atributos).toEqual(['sabor:limao'])
    expect(espec('Suporte p/ notebook').atributos).toEqual([])
    expect(espec('Papel 75 g/m²').atributos).toEqual([])
  })
})
