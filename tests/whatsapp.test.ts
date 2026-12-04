import { describe, expect, it } from 'vitest'
import { linkDaOferta, linkWhatsApp, mensagemWhatsApp } from '@/lib/whatsapp'

const dados = { fornecedorNome: 'Atacado Ponte Alta', ofertaNome: 'Celular Nebula X10 128 GB - preto', precoCentavos: 184900, unidade: 'un' }

describe('linkWhatsApp', () => {
  it('usa só os dígitos do telefone', () => {
    expect(linkWhatsApp('+55 (00) 90000-0001', 'oi')).toBe('https://wa.me/5500900000001?text=oi')
    expect(linkWhatsApp('5500900000002', 'oi')).toBe('https://wa.me/5500900000002?text=oi')
  })

  it('codifica acentos, espaços, & e aspas na mensagem', () => {
    const url = new URL(linkWhatsApp('5500900000001', 'Olá & "tchau" ção?#x=1'))
    expect(url.origin).toBe('https://wa.me')
    expect(url.pathname).toBe('/5500900000001')
    // A mensagem volta inteira pelo parâmetro `text`: nada vazou para outro parâmetro nem para o fragmento.
    expect([...url.searchParams.keys()]).toEqual(['text'])
    expect(url.searchParams.get('text')).toBe('Olá & "tchau" ção?#x=1')
    expect(url.hash).toBe('')
    expect(url.search).toContain('%26')
    expect(url.search).toContain('%C3%A1')
  })

  it('recusa telefone sem dígitos', () => {
    expect(() => linkWhatsApp('sem número', 'oi')).toThrow(RangeError)
  })

  it('não lança com surrogate solto no texto', () => {
    expect(() => linkWhatsApp('5500900000001', 'a\ud800b')).not.toThrow()
  })
})

describe('mensagemWhatsApp', () => {
  it('traz fornecedor, oferta entre aspas, preço em reais e a pergunta sobre o estoque', () => {
    expect(mensagemWhatsApp(dados)).toBe(
      'Olá, Atacado Ponte Alta! Vi a oferta "Celular Nebula X10 128 GB - preto" a R$ 1.849,00 no Comparador de Preços. Ainda tem un em estoque?',
    )
  })

  it('linkDaOferta junta o telefone do fornecedor e a mensagem pronta', () => {
    const url = new URL(linkDaOferta('5500900000002', dados))
    expect(url.pathname).toBe('/5500900000002')
    expect(url.searchParams.get('text')).toBe(mensagemWhatsApp(dados))
  })
})
