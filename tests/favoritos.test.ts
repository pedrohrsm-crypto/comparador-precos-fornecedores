import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { UsuarioAcesso } from '@/lib/acesso'
import { diretorioMigrations } from '@/lib/db/caminho'
import { abrirBanco, prepararBanco } from '@/lib/db/migrar'
import { alternarFavorito, idsFavoritos, listarFavoritos } from '@/lib/favoritos'
import { excluirOferta } from '@/lib/ofertas/escrita'

// Seed: usuários 1 e 2 são compradores; 3 é o fornecedor 1 (dono das ofertas 1 a 4, entre outras).
const marina: UsuarioAcesso = { id: 1, papel: 'comprador', fornecedorId: null }
const rafael: UsuarioAcesso = { id: 2, papel: 'comprador', fornecedorId: null }
const bruno: UsuarioAcesso = { id: 3, papel: 'fornecedor', fornecedorId: 1 }

let db: DatabaseSync
beforeEach(() => {
  db = abrirBanco(':memory:')
  prepararBanco(db, diretorioMigrations(process.cwd()))
})
afterEach(() => {
  db.close()
})

const totalDeFavoritos = () => Number(db.prepare('SELECT count(*) AS n FROM favoritos').get()?.n)
const ofertaDe = (fornecedorId: number) => Number(db.prepare('SELECT min(id) AS id FROM ofertas WHERE fornecedor_id = ?').get(fornecedorId)?.id)

describe('alternarFavorito', () => {
  it('favoritar duas vezes alterna: favorita, depois remove', () => {
    const oferta = ofertaDe(1)
    expect(alternarFavorito(db, marina, oferta)).toEqual({ ok: true, favorito: true })
    expect([...idsFavoritos(db, marina.id)]).toEqual([oferta])
    expect(alternarFavorito(db, marina, oferta)).toEqual({ ok: true, favorito: false })
    expect(idsFavoritos(db, marina.id).size).toBe(0)
    expect(totalDeFavoritos()).toBe(0)
    expect(alternarFavorito(db, marina, oferta)).toEqual({ ok: true, favorito: true })
  })

  it('fornecedor não favorita, e visitante também não', () => {
    const oferta = ofertaDe(2)
    expect(alternarFavorito(db, bruno, oferta)).toEqual({ ok: false, motivo: 'proibido' })
    expect(alternarFavorito(db, null, oferta)).toEqual({ ok: false, motivo: 'proibido' })
    expect(totalDeFavoritos()).toBe(0)
  })

  it('cada comprador tem os seus favoritos; mexer nos de um não mexe nos do outro', () => {
    const oferta = ofertaDe(1)
    alternarFavorito(db, marina, oferta)
    alternarFavorito(db, rafael, oferta)
    expect(alternarFavorito(db, marina, oferta)).toEqual({ ok: true, favorito: false })
    expect([...idsFavoritos(db, rafael.id)]).toEqual([oferta])
  })

  it('oferta que não existe é recusada, sem gravar nada', () => {
    expect(alternarFavorito(db, marina, 999999)).toEqual({ ok: false, motivo: 'nao-encontrada' })
    expect(alternarFavorito(db, marina, Number.NaN)).toEqual({ ok: false, motivo: 'nao-encontrada' })
    expect(alternarFavorito(db, marina, 1.5)).toEqual({ ok: false, motivo: 'nao-encontrada' })
    expect(totalDeFavoritos()).toBe(0)
  })

  it('o favorito some junto quando o fornecedor exclui a oferta (cascade)', () => {
    const oferta = ofertaDe(1)
    alternarFavorito(db, marina, oferta)
    alternarFavorito(db, rafael, oferta)
    expect(totalDeFavoritos()).toBe(2)
    expect(excluirOferta(db, bruno, oferta)).toEqual({ ok: true })
    expect(totalDeFavoritos()).toBe(0)
    expect(listarFavoritos(db, marina.id)).toEqual([])
  })
})

describe('listarFavoritos', () => {
  it('traz o preço e o estoque de agora, a última favoritada primeiro', () => {
    const primeira = ofertaDe(1)
    const segunda = ofertaDe(2)
    alternarFavorito(db, marina, primeira)
    alternarFavorito(db, marina, segunda)
    db.prepare('UPDATE ofertas SET preco_centavos = 12345, estoque = 0 WHERE id = ?').run(primeira)

    const lista = listarFavoritos(db, marina.id)
    expect(lista.map((o) => o.id)).toEqual([segunda, primeira])
    expect(lista[1]).toMatchObject({ precoCentavos: 12345, estoque: 0, fornecedorNome: 'Distribuidora Horizonte' })
  })

  it('sem favoritos devolve lista vazia', () => {
    expect(listarFavoritos(db, marina.id)).toEqual([])
  })
})
