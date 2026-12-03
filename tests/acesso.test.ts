import { describe, expect, it } from 'vitest'
import { podeEditarOferta, podeFavoritar, type UsuarioAcesso } from '@/lib/acesso'

const comprador: UsuarioAcesso = { id: 1, papel: 'comprador', fornecedorId: null }
const fornecedorA: UsuarioAcesso = { id: 3, papel: 'fornecedor', fornecedorId: 1 }
const fornecedorB: UsuarioAcesso = { id: 4, papel: 'fornecedor', fornecedorId: 2 }
const ofertaDeA = { fornecedorId: 1 }
const ofertaDeB = { fornecedorId: 2 }

describe('podeEditarOferta (matriz usuário × oferta)', () => {
  it.each([
    ['sem perfil', null, ofertaDeA, false],
    ['comprador', comprador, ofertaDeA, false],
    ['fornecedor A na própria oferta', fornecedorA, ofertaDeA, true],
    ['fornecedor A na oferta de B', fornecedorA, ofertaDeB, false],
    ['fornecedor B na oferta de A', fornecedorB, ofertaDeA, false],
    ['fornecedor B na própria oferta', fornecedorB, ofertaDeB, true],
  ] as const)('%s → %s', (_caso, usuario, oferta, esperado) => {
    expect(podeEditarOferta(usuario, oferta)).toBe(esperado)
  })

  it('fornecedor com fornecedorId nulo (dado inconsistente) não edita nada', () => {
    const quebrado: UsuarioAcesso = { id: 9, papel: 'fornecedor', fornecedorId: null }
    expect(podeEditarOferta(quebrado, ofertaDeA)).toBe(false)
  })
})

describe('podeFavoritar', () => {
  it.each([
    ['sem perfil', null, false],
    ['comprador', comprador, true],
    ['fornecedor', fornecedorA, false],
  ] as const)('%s → %s', (_caso, usuario, esperado) => {
    expect(podeFavoritar(usuario)).toBe(esperado)
  })
})
