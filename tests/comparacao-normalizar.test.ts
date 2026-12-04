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

  it('palavra igual a propriedade de objeto continua sendo texto (04 8.5)', () => {
    for (const nome of ['Kit Constructor 12 peças', 'Jogo __proto__ toString valueOf hasOwnProperty'])
      for (const termo of termos(nome)) expect(typeof termo, `${nome}: ${String(termo)}`).toBe('string')
    expect(termos('Kit Constructor 12 peças')).toEqual(['kit', 'constructor', '12pecas'])
    expect(termos('12 constructor')).toEqual(['12', 'constructor'])
  })

  it('termos devolve a lista na ordem do nome', () => {
    expect(termos('Mouse Kordel M-3 preto')).toEqual(['mouse', 'kordel', 'm3', 'preto'])
  })
})

describe('especificacao', () => {
  const espec = (nome: string) => especificacao(termos(nome))

  it('medidas: dimensão e valor na unidade-base; número sem unidade na dimensão n', () => {
    expect(espec('Smartphone Nebula X10 128GB').medidas).toEqual(['gb:128', 'n:10'])
    expect(espec('Furadeira FI-650 650W 110V').medidas).toEqual(['n:650', 'v:110', 'w:650'])
    expect(espec('Mouse Kordel').medidas).toEqual([])
  })

  it('bloco AxBxC é uma medida só, na ordem escrita, em mm quando tem unidade (frente marca, #15)', () => {
    expect(espec('Caixa 30 x 20 x 15 cm').medidas).toEqual(['dimensoes:mm:300x200x150'])
    expect(espec('Caixa 300x200x150 mm').medidas).toEqual(['dimensoes:mm:300x200x150'])
    expect(espec('CAIXA 30X20X15 C/25').medidas).toEqual(['dimensoes:?:30x20x15'])
    expect(espec('Plástico bolha 1,30 m x 100 m').medidas).toEqual(['dimensoes:mm:1300x100000'])
    expect(espec('PLASTICO BOLHA 1,30X100M').medidas).toEqual(['dimensoes:mm:1300x100000'])
    expect(espec('Fita 48 mm x 100 m').medidas).toEqual(['mm:100000', 'mm:48'])
  })

  it('multiconjunto: a repetição conta', () => {
    expect(espec('Notebook 8GB 8GB').medidas).toEqual(['gb:8', 'gb:8'])
    expect(espec('Caixa 20x20x20').medidas).not.toEqual(espec('Caixa 20x30x40').medidas)
  })

  it('qualificadores de modelo e de pilha', () => {
    expect(espec('Smartphone Nebula X10 Pro Max').qualificadores).toEqual(['max', 'pro'])
    expect(espec('Pilha AAA').qualificadores).toEqual(['aaa'])
    expect(espec('Smartphone Nebula X10').qualificadores).toEqual([])
  })

  it('converte dentro da mesma dimensão: litro, quilo, terabyte, metro', () => {
    expect(espec('Detergente 1 L').medidas).toEqual(['ml:1000'])
    expect(espec('Água 1,5 L').medidas).toEqual(['ml:1500'])
    expect(espec('Arroz 5 kg').medidas).toEqual(['g:5000'])
    expect(espec('HD 1TB').medidas).toEqual(espec('HD 1000GB').medidas)
    expect(espec('Pendrive 32 MB').medidas).toEqual(['gb:0,032'])
    expect(espec('Trena 5 m').medidas).toEqual(['mm:5000'])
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
    expect(espec('Kit 2 x 500ml').medidas).toEqual(['ml:500'])
    expect(espec('Fita 30m 12 rolos').quantidades).toEqual(espec('Fita 30m c/ 12').quantidades)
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
