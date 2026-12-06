// Demonstração pública somente leitura (D4): com o modo ligado, nenhuma escrita de domínio passa; com ele
// desligado, todas passam. A migração e o seed de inicialização continuam gravando.
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { UsuarioAcesso } from '@/lib/acesso'
import { lerCsvDeOfertas } from '@/lib/csv/ofertas'
import { diretorioMigrations } from '@/lib/db/caminho'
import { abrirBanco, prepararBanco } from '@/lib/db/migrar'
import { AVISO_SOMENTE_LEITURA, enderecoComAviso, modoSomenteLeitura } from '@/lib/demo'
import { alternarFavorito } from '@/lib/favoritos'
import { aplicarImportacao, criarOferta, editarOferta, excluirOferta } from '@/lib/ofertas/escrita'
import type { OfertaValida } from '@/lib/ofertas/validar'

const marina: UsuarioAcesso = { id: 1, papel: 'comprador', fornecedorId: null }
const bruno: UsuarioAcesso = { id: 3, papel: 'fornecedor', fornecedorId: 1 }
const nova: OfertaValida = { nome: 'Lâmpada Lumina LED 9W', categoria: 'Eletrônicos', unidade: 'un', precoCentavos: 890, estoque: 100 }

let db: DatabaseSync
afterEach(() => {
  vi.unstubAllEnvs()
  if (db?.isOpen) db.close()
})

function ligar() {
  vi.stubEnv('DEMO_SOMENTE_LEITURA', '1')
  vi.stubEnv('VERCEL', '')
}
function desligar() {
  vi.stubEnv('DEMO_SOMENTE_LEITURA', '')
  vi.stubEnv('VERCEL', '')
}
function abrir() {
  db = abrirBanco(':memory:')
  prepararBanco(db, diretorioMigrations(process.cwd()))
}
const contar = (tabela: 'ofertas' | 'favoritos') => Number(db.prepare(`SELECT count(*) AS n FROM ${tabela}`).get()?.n)
const primeiraOferta = (fornecedorId: number) => Number(db.prepare('SELECT min(id) AS id FROM ofertas WHERE fornecedor_id = ?').get(fornecedorId)?.id)
const planilha = () => {
  const leitura = lerCsvDeOfertas('nome;categoria;unidade;preco;estoque\nLâmpada Lumina LED 9W;Eletrônicos;un;8,90;100')
  if (!leitura.ok) throw new Error(leitura.erro)
  return leitura.linhas
}

describe('modoSomenteLeitura', () => {
  it('liga com DEMO_SOMENTE_LEITURA=1 ou VERCEL=1 e fica desligado nos demais casos', () => {
    expect(modoSomenteLeitura({})).toBe(false)
    expect(modoSomenteLeitura({ DEMO_SOMENTE_LEITURA: '1' })).toBe(true)
    expect(modoSomenteLeitura({ VERCEL: '1' })).toBe(true)
    expect(modoSomenteLeitura({ DEMO_SOMENTE_LEITURA: '0', VERCEL: '' })).toBe(false)
    expect(modoSomenteLeitura({ DEMO_SOMENTE_LEITURA: 'true' })).toBe(false)
  })

  it('lê o ambiente do processo quando não recebe um', () => {
    ligar()
    expect(modoSomenteLeitura()).toBe(true)
    desligar()
    expect(modoSomenteLeitura()).toBe(false)
  })
})

describe('com o modo ligado, nenhuma escrita de domínio passa', () => {
  beforeEach(() => {
    ligar()
    abrir()
  })

  it('a migração e o seed de inicialização gravaram mesmo assim', () => {
    expect(contar('ofertas')).toBeGreaterThan(0)
  })

  it('favoritar e remover favorito', () => {
    expect(alternarFavorito(db, marina, primeiraOferta(1))).toEqual({ ok: false, motivo: 'somente-leitura' })
    expect(contar('favoritos')).toBe(0)
    desligar()
    expect(alternarFavorito(db, marina, primeiraOferta(1))).toEqual({ ok: true, favorito: true })
    ligar()
    expect(alternarFavorito(db, marina, primeiraOferta(1))).toEqual({ ok: false, motivo: 'somente-leitura' })
    expect(contar('favoritos')).toBe(1)
  })

  it('criar oferta', () => {
    const antes = contar('ofertas')
    expect(criarOferta(db, bruno, nova)).toEqual({ ok: false, motivo: 'somente-leitura' })
    expect(contar('ofertas')).toBe(antes)
  })

  it('editar oferta', () => {
    const id = primeiraOferta(1)
    const antes = db.prepare('SELECT * FROM ofertas WHERE id = ?').get(id)
    expect(editarOferta(db, bruno, id, nova)).toEqual({ ok: false, motivo: 'somente-leitura' })
    expect(db.prepare('SELECT * FROM ofertas WHERE id = ?').get(id)).toEqual(antes)
  })

  it('excluir oferta', () => {
    const antes = contar('ofertas')
    expect(excluirOferta(db, bruno, primeiraOferta(1))).toEqual({ ok: false, motivo: 'somente-leitura' })
    expect(contar('ofertas')).toBe(antes)
  })

  it('aplicar a importação de CSV (a pré-visualização não grava e segue funcionando)', () => {
    const antes = contar('ofertas')
    expect(aplicarImportacao(db, bruno, planilha())).toEqual({ ok: false, motivo: 'somente-leitura' })
    expect(contar('ofertas')).toBe(antes)
  })

  it('quem não tem permissão continua levando "proibido", não o aviso da demonstração', () => {
    expect(criarOferta(db, marina, nova)).toEqual({ ok: false, motivo: 'proibido' })
    expect(alternarFavorito(db, null, primeiraOferta(1))).toEqual({ ok: false, motivo: 'proibido' })
  })
})

describe('com o modo desligado, as mesmas escritas passam', () => {
  beforeEach(() => {
    desligar()
    abrir()
  })

  it('favoritar, criar, editar, excluir e importar', () => {
    expect(alternarFavorito(db, marina, primeiraOferta(1))).toEqual({ ok: true, favorito: true })
    const criada = criarOferta(db, bruno, nova)
    expect(criada.ok).toBe(true)
    if (!criada.ok) return
    expect(editarOferta(db, bruno, criada.id, { ...nova, precoCentavos: 990 })).toEqual({ ok: true })
    expect(excluirOferta(db, bruno, criada.id)).toEqual({ ok: true })
    const importada = aplicarImportacao(db, bruno, planilha())
    expect(importada.ok).toBe(true)
  })
})

describe('enderecoComAviso', () => {
  it('volta para a página de onde veio o clique, mantendo a busca, com o aviso', () => {
    expect(enderecoComAviso('https://demo.exemplo/comparar?q=kavora&estoque=1', 'demo.exemplo', '/comparar')).toBe(
      `/comparar?q=kavora&estoque=1&aviso=${AVISO_SOMENTE_LEITURA}`,
    )
  })

  it('troca o aviso que já estava na página, sem repetir', () => {
    expect(enderecoComAviso(`https://demo.exemplo/favoritos?aviso=${AVISO_SOMENTE_LEITURA}`, 'demo.exemplo', '/comparar')).toBe(
      `/favoritos?aviso=${AVISO_SOMENTE_LEITURA}`,
    )
  })

  it('nunca devolve endereço de outro site: sem referer, de outro host ou ilegível, vale o padrão', () => {
    const padrao = `/comparar?aviso=${AVISO_SOMENTE_LEITURA}`
    expect(enderecoComAviso(null, 'demo.exemplo', '/comparar')).toBe(padrao)
    expect(enderecoComAviso('https://outro.exemplo/x', 'demo.exemplo', '/comparar')).toBe(padrao)
    expect(enderecoComAviso('isto não é um endereço', 'demo.exemplo', '/comparar')).toBe(padrao)
    expect(enderecoComAviso('https://demo.exemplo/x', null, '/comparar')).toBe(padrao)
  })

  it('caminho que começa com // ou /\\ seria outro site para o navegador: vale o padrão', () => {
    const padrao = `/comparar?aviso=${AVISO_SOMENTE_LEITURA}`
    expect(enderecoComAviso('https://demo.exemplo//outro.exemplo/x', 'demo.exemplo', '/comparar')).toBe(padrao)
    expect(enderecoComAviso('https://demo.exemplo/\\outro.exemplo/x', 'demo.exemplo', '/comparar')).toBe(padrao)
  })
})
