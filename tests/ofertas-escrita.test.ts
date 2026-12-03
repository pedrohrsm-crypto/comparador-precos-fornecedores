import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { UsuarioAcesso } from '@/lib/acesso'
import { lerCsvDeOfertas, type LinhaCsv } from '@/lib/csv/ofertas'
import { diretorioMigrations } from '@/lib/db/caminho'
import { abrirBanco, prepararBanco } from '@/lib/db/migrar'
import {
  aplicarImportacao,
  buscarOfertaDoFornecedor,
  criarOferta,
  editarOferta,
  excluirOferta,
  listarCategorias,
  listarOfertasDoFornecedor,
  planejarImportacao,
  textoDoResumo,
} from '@/lib/ofertas/escrita'
import type { OfertaValida } from '@/lib/ofertas/validar'

// Seed: fornecedor 1 (Bruno, usuário 3) e fornecedor 2 (Carla, usuário 4); usuário 1 é comprador.
const bruno: UsuarioAcesso = { id: 3, papel: 'fornecedor', fornecedorId: 1 }
const carla: UsuarioAcesso = { id: 4, papel: 'fornecedor', fornecedorId: 2 }
const marina: UsuarioAcesso = { id: 1, papel: 'comprador', fornecedorId: null }

const lampada: OfertaValida = { nome: 'Lâmpada Lumina LED 9W', categoria: 'Eletrônicos', unidade: 'un', precoCentavos: 890, estoque: 100 }

let db: DatabaseSync
beforeEach(() => {
  db = abrirBanco(':memory:')
  prepararBanco(db, diretorioMigrations(process.cwd()))
})
afterEach(() => {
  db.close()
})

function linhaDaOferta(id: number) {
  return db.prepare('SELECT * FROM ofertas WHERE id = ?').get(id)
}

function totalDeOfertas(fornecedorId: number): number {
  return Number(db.prepare('SELECT count(*) AS n FROM ofertas WHERE fornecedor_id = ?').get(fornecedorId)?.n)
}

function csv(...linhas: string[]): LinhaCsv[] {
  const leitura = lerCsvDeOfertas(['nome;categoria;unidade;preco;estoque', ...linhas].join('\n'))
  if (!leitura.ok) throw new Error(leitura.erro)
  return leitura.linhas
}

function criada(usuario: UsuarioAcesso, oferta: OfertaValida): number {
  const resultado = criarOferta(db, usuario, oferta)
  if (!resultado.ok) throw new Error(`criarOferta recusou: ${resultado.motivo}`)
  return resultado.id
}

describe('criar, editar e excluir (guarda de acesso)', () => {
  it('o fornecedor cria a oferta no próprio nome e ela aparece na lista dele', () => {
    const id = criada(bruno, lampada)
    expect(linhaDaOferta(id)).toMatchObject({ fornecedor_id: 1, nome: lampada.nome, preco_centavos: 890, estoque: 100 })
    expect(buscarOfertaDoFornecedor(db, 1, id)).toMatchObject({ id, nome: lampada.nome })
    expect(listarOfertasDoFornecedor(db, 1).map((o) => o.id)).toContain(id)
    expect(listarOfertasDoFornecedor(db, 2).map((o) => o.id)).not.toContain(id)
  })

  it('comprador e visitante não criam, editam nem excluem — e a resposta não depende de o id existir', () => {
    const antes = Number(db.prepare('SELECT count(*) AS n FROM ofertas').get()?.n)
    for (const quem of [marina, null]) {
      expect(criarOferta(db, quem, lampada)).toEqual({ ok: false, motivo: 'proibido' })
      expect(editarOferta(db, quem, 1, lampada)).toEqual({ ok: false, motivo: 'proibido' })
      expect(excluirOferta(db, quem, 1)).toEqual({ ok: false, motivo: 'proibido' })
      expect(editarOferta(db, quem, 999_999, lampada)).toEqual({ ok: false, motivo: 'proibido' })
      expect(excluirOferta(db, quem, 999_999)).toEqual({ ok: false, motivo: 'proibido' })
    }
    expect(Number(db.prepare('SELECT count(*) AS n FROM ofertas').get()?.n)).toBe(antes)
    expect(linhaDaOferta(1)).not.toMatchObject({ nome: lampada.nome })
  })

  it('o fornecedor B não edita a oferta do A, nem forjando o id', () => {
    const idDeA = criada(bruno, lampada)
    const antes = linhaDaOferta(idDeA)

    const ataque = { ...lampada, nome: 'Preço adulterado', precoCentavos: 1 }
    expect(editarOferta(db, carla, idDeA, ataque)).toEqual({ ok: false, motivo: 'nao-encontrada' })
    expect(linhaDaOferta(idDeA)).toEqual(antes)

    // Oferta que nem existe: mesma resposta, para o id de terceiros não poder ser sondado.
    expect(editarOferta(db, carla, 999_999, ataque)).toEqual({ ok: false, motivo: 'nao-encontrada' })
  })

  it('o fornecedor B não exclui a oferta do A', () => {
    const idDeA = criada(bruno, lampada)
    expect(excluirOferta(db, carla, idDeA)).toEqual({ ok: false, motivo: 'nao-encontrada' })
    expect(linhaDaOferta(idDeA)).toBeDefined()
    expect(excluirOferta(db, carla, 999_999)).toEqual({ ok: false, motivo: 'nao-encontrada' })
  })

  it('o dono edita (preço, estoque e atualizado_em) e exclui', () => {
    const id = criada(bruno, lampada)
    db.prepare("UPDATE ofertas SET atualizado_em = '2020-01-01T00:00:00.000Z' WHERE id = ?").run(id)

    expect(editarOferta(db, bruno, id, { ...lampada, precoCentavos: 950, estoque: 0 })).toEqual({ ok: true })
    const editada = linhaDaOferta(id)
    expect(editada).toMatchObject({ preco_centavos: 950, estoque: 0 })
    expect(String(editada?.atualizado_em) > '2020-01-01T00:00:00.000Z').toBe(true)

    expect(excluirOferta(db, bruno, id)).toEqual({ ok: true })
    expect(linhaDaOferta(id)).toBeUndefined()
  })

  it('excluir a oferta apaga os favoritos dela e nada além', () => {
    const id = criada(bruno, lampada)
    db.prepare('INSERT INTO favoritos (usuario_id, oferta_id) VALUES (1, ?)').run(id)
    db.prepare('INSERT INTO favoritos (usuario_id, oferta_id) VALUES (1, 1)').run()
    expect(excluirOferta(db, bruno, id)).toEqual({ ok: true })
    expect(Number(db.prepare('SELECT count(*) AS n FROM favoritos').get()?.n)).toBe(1)
  })

  it('recusa nome repetido do mesmo fornecedor (sem caixa nem acento), mas não de outro', () => {
    criada(bruno, lampada)
    expect(criarOferta(db, bruno, { ...lampada, nome: 'LAMPADA lumina led 9w' })).toEqual({ ok: false, motivo: 'nome-repetido' })
    expect(criarOferta(db, carla, lampada).ok).toBe(true)
  })

  it('editar outra oferta para o nome de uma existente é recusado; manter o próprio nome (com outra caixa) não', () => {
    const a = criada(bruno, lampada)
    const b = criada(bruno, { ...lampada, nome: 'Lâmpada Lumina LED 12W' })
    expect(editarOferta(db, bruno, b, { ...lampada, nome: 'lampada lumina led 9w' })).toEqual({ ok: false, motivo: 'nome-repetido' })
    expect(editarOferta(db, bruno, a, { ...lampada, nome: 'LÂMPADA LUMINA LED 9W' })).toEqual({ ok: true })
  })

  it('lista as categorias já usadas, sem repetir — "Limpeza" e "limpeza" contam como uma', () => {
    criada(bruno, { ...lampada, categoria: 'limpeza' })
    criada(carla, { ...lampada, categoria: 'LIMPEZA' })
    const categorias = listarCategorias(db)
    expect(categorias).toContain('Papelaria')
    expect(categorias.filter((c) => c.toLowerCase() === 'limpeza')).toHaveLength(1)
    expect(new Set(categorias.map((c) => c.toLowerCase())).size).toBe(categorias.length)
  })
})

describe('importação por CSV', () => {
  it('planeja nova, atualiza e erro; atualiza pelo nome sem diferenciar caixa e acento', () => {
    const id = criada(bruno, lampada)
    const plano = planejarImportacao(
      db,
      1,
      csv(
        'LAMPADA LUMINA LED 9W;Eletrônicos;un;9,50;80', // mesmo nome normalizado → atualiza
        'Fita Pratex dupla face;Papelaria;un;4,00;30', // nome novo
        'AB;Papelaria;un;1,00;1', // nome curto → erro
        'lâmpada lumina led 9w;Eletrônicos;un;1,00;1', // repete a linha 2 → erro
      ),
    )
    expect(plano.map((l) => l.status)).toEqual(['atualiza', 'nova', 'erro', 'erro'])
    expect(plano[0]).toMatchObject({ numero: 2, ofertaId: id })
    expect(plano[3]).toMatchObject({ numero: 5, erro: 'O nome repete o da linha 2.' })
  })

  it('confirmar grava as válidas e devolve o resumo "N novas, N atualizadas, N com erro"', () => {
    const id = criada(bruno, lampada)
    const antes = totalDeOfertas(1)
    const resultado = aplicarImportacao(
      db,
      bruno,
      csv(
        'lampada lumina led 9w;Eletrônicos;un;9,50;80',
        'Fita Pratex dupla face;Papelaria;un;4,00;30',
        'Cola Pratex bastão;Papelaria;un;3,25;12',
        'AB;Papelaria;un;1,00;1',
      ),
    )
    expect(resultado).toEqual({ ok: true, resumo: { novas: 2, atualizadas: 1, erros: 1 } })
    if (resultado.ok) expect(textoDoResumo(resultado.resumo)).toBe('2 novas, 1 atualizada, 1 com erro')
    expect(totalDeOfertas(1)).toBe(antes + 2)
    expect(linhaDaOferta(id)).toMatchObject({ nome: 'lampada lumina led 9w', preco_centavos: 950, estoque: 80 })
  })

  it('importação só acrescenta e atualiza: não exclui o que ficou fora do arquivo', () => {
    const antes = totalDeOfertas(1)
    aplicarImportacao(db, bruno, csv('Fita Pratex dupla face;Papelaria;un;4,00;30'))
    expect(totalDeOfertas(1)).toBe(antes + 1)
  })

  it('atualiza só dentro do próprio fornecedor: nome igual ao de outro fornecedor vira oferta nova', () => {
    const idDeA = criada(bruno, lampada)
    const antesDeA = linhaDaOferta(idDeA)
    const totalB = totalDeOfertas(2)

    const resultado = aplicarImportacao(db, carla, csv(`${lampada.nome};Eletrônicos;un;1,00;1`))
    expect(resultado).toEqual({ ok: true, resumo: { novas: 1, atualizadas: 0, erros: 0 } })
    expect(linhaDaOferta(idDeA)).toEqual(antesDeA)
    expect(totalDeOfertas(2)).toBe(totalB + 1)
    expect(db.prepare('SELECT fornecedor_id FROM ofertas WHERE nome = ? AND id <> ?').get(lampada.nome, idDeA)?.fornecedor_id).toBe(2)
  })

  it('o fornecedor da importação vem da sessão: comprador e visitante não importam', () => {
    const total = Number(db.prepare('SELECT count(*) AS n FROM ofertas').get()?.n)
    for (const quem of [marina, null]) {
      expect(aplicarImportacao(db, quem, csv('Fita Pratex dupla face;Papelaria;un;4,00;30'))).toEqual({ ok: false, motivo: 'proibido' })
    }
    expect(Number(db.prepare('SELECT count(*) AS n FROM ofertas').get()?.n)).toBe(total)
  })

  it('falha no meio desfaz tudo (transação única)', () => {
    const antes = totalDeOfertas(1)
    // Um gatilho recusa a segunda oferta nova: a primeira, já inserida, precisa ser desfeita.
    db.exec(`CREATE TRIGGER recusa_segunda BEFORE INSERT ON ofertas WHEN NEW.nome = 'Cola Pratex bastão'
             BEGIN SELECT RAISE(ABORT, 'falha simulada'); END`)
    expect(() =>
      aplicarImportacao(
        db,
        bruno,
        csv('Fita Pratex dupla face;Papelaria;un;4,00;30', 'Cola Pratex bastão;Papelaria;un;3,25;12'),
      ),
    ).toThrow(/falha simulada/)
    expect(totalDeOfertas(1)).toBe(antes)
  })

  it('rodar a mesma importação duas vezes não duplica: a segunda só atualiza', () => {
    const linhas = csv('Fita Pratex dupla face;Papelaria;un;4,00;30', 'Cola Pratex bastão;Papelaria;un;3,25;12')
    expect(aplicarImportacao(db, bruno, linhas)).toMatchObject({ resumo: { novas: 2, atualizadas: 0 } })
    expect(aplicarImportacao(db, bruno, linhas)).toMatchObject({ resumo: { novas: 0, atualizadas: 2 } })
  })
})

describe('textoDoResumo', () => {
  it('concorda singular e plural', () => {
    expect(textoDoResumo({ novas: 12, atualizadas: 3, erros: 2 })).toBe('12 novas, 3 atualizadas, 2 com erro')
    expect(textoDoResumo({ novas: 1, atualizadas: 1, erros: 1 })).toBe('1 nova, 1 atualizada, 1 com erro')
    expect(textoDoResumo({ novas: 0, atualizadas: 0, erros: 0 })).toBe('0 novas, 0 atualizadas, 0 com erro')
  })
})
