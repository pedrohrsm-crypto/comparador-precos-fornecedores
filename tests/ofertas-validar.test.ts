import { describe, expect, it } from 'vitest'
import { normalizarNome } from '@/lib/ofertas/nome'
import { ESTOQUE_MAX, lerIdPositivo, resumirErros, validarOferta, type OfertaBruta } from '@/lib/ofertas/validar'

const valida: OfertaBruta = { nome: 'Caneta Aurora azul', categoria: 'Papelaria', unidade: 'cx', preco: '12,90', estoque: '40' }

function erros(parcial: Partial<OfertaBruta>) {
  const resultado = validarOferta({ ...valida, ...parcial })
  if (resultado.ok) throw new Error('Esperava erro de validação')
  return resultado.erros
}

describe('validarOferta', () => {
  it('aceita uma oferta válida e devolve o preço em centavos', () => {
    expect(validarOferta(valida)).toEqual({
      ok: true,
      oferta: { nome: 'Caneta Aurora azul', categoria: 'Papelaria', unidade: 'cx', precoCentavos: 1290, estoque: 40 },
    })
  })

  it('limpa espaços das pontas e repetidos', () => {
    const resultado = validarOferta({ ...valida, nome: '  Caneta   Aurora  azul ', unidade: ' cx ' })
    expect(resultado).toMatchObject({ ok: true, oferta: { nome: 'Caneta Aurora azul', unidade: 'cx' } })
  })

  it('nome: 3 a 120 caracteres, contados depois de limpar', () => {
    expect(validarOferta({ ...valida, nome: 'abc' }).ok).toBe(true)
    expect(validarOferta({ ...valida, nome: 'a'.repeat(120) }).ok).toBe(true)
    expect(erros({ nome: 'ab' }).nome).toMatch(/3 a 120/)
    expect(erros({ nome: '  a    ' }).nome).toMatch(/3 a 120/)
    expect(erros({ nome: 'a'.repeat(121) }).nome).toMatch(/3 a 120/)
    expect(erros({ nome: '' }).nome).toMatch(/3 a 120/)
  })

  it('preço passa por lerPreco: vírgula, ponto e mensagens de erro', () => {
    expect(validarOferta({ ...valida, preco: '0' }).ok).toBe(true)
    expect(erros({ preco: '' }).preco).toBe('Informe o preço.')
    expect(erros({ preco: '-5' }).preco).toBe('O preço não pode ser negativo.')
    expect(erros({ preco: 'dez' }).preco).toMatch(/inválido/)
  })

  it('estoque: inteiro de 0 até o teto; recusa negativo, decimal, texto e vazio', () => {
    expect(validarOferta({ ...valida, estoque: '0' })).toMatchObject({ ok: true, oferta: { estoque: 0 } })
    expect(validarOferta({ ...valida, estoque: String(ESTOQUE_MAX) }).ok).toBe(true)
    for (const ruim of ['-1', '1,5', '1.5', 'abc', '', ' ', String(ESTOQUE_MAX + 1), '1e3']) {
      expect(erros({ estoque: ruim }).estoque, `estoque "${ruim}"`).toMatch(/inteiro/)
    }
  })

  it('categoria e unidade são obrigatórias e têm teto de tamanho', () => {
    expect(erros({ categoria: ' ' }).categoria).toMatch(/Informe a categoria/)
    expect(erros({ categoria: 'c'.repeat(41) }).categoria).toMatch(/até 40/)
    expect(erros({ unidade: '' }).unidade).toMatch(/Informe a unidade/)
    expect(erros({ unidade: 'u'.repeat(13) }).unidade).toMatch(/até 12/)
  })

  it('junta todos os erros, um por campo', () => {
    const todos = erros({ nome: 'a', categoria: '', unidade: '', preco: 'x', estoque: '-1' })
    expect(Object.keys(todos).sort()).toEqual(['categoria', 'estoque', 'nome', 'preco', 'unidade'])
    expect(resumirErros(todos).split('. ').length).toBeGreaterThanOrEqual(5)
  })
})

describe('normalizarNome', () => {
  it('ignora caixa, acento e espaços repetidos', () => {
    expect(normalizarNome('  ÁGUA   Sanitária Orvalha 2L ')).toBe('agua sanitaria orvalha 2l')
    expect(normalizarNome('Café Trevilha')).toBe(normalizarNome('CAFE TREVILHA'))
  })

  it('não junta nomes que só parecem iguais', () => {
    expect(normalizarNome('Caneta 12')).not.toBe(normalizarNome('Caneta 1 2'))
    expect(normalizarNome('Arroz 1kg')).not.toBe(normalizarNome('Arroz 5kg'))
  })
})

describe('lerIdPositivo', () => {
  it('só inteiro positivo; o resto é null', () => {
    expect(lerIdPositivo('7')).toBe(7)
    for (const ruim of [undefined, null, '', '0', '-1', '1 OR 1=1', '01', '1.5', '12345678901']) {
      expect(lerIdPositivo(ruim), String(ruim)).toBeNull()
    }
  })
})
