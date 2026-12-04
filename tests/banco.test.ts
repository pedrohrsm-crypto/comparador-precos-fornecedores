import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { caminhoDoBanco, diretorioMigrations } from '@/lib/db/caminho'
import { escrever } from '@/lib/db/escrita'
import { abrirBanco, emTransacao, lerMigrations, migrar, prepararBanco, versoesAplicadas } from '@/lib/db/migrar'

const MIGRATIONS = diretorioMigrations(process.cwd())

let db: DatabaseSync
beforeEach(() => {
  db = abrirBanco(':memory:')
})
afterEach(() => {
  db.close()
})

function tabelas(): string[] {
  return db
    .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name")
    .all()
    .map((l) => String(l.name))
}

describe('migrations', () => {
  it('aplica todas num banco vazio e registra a versão', () => {
    const aplicadas = migrar(db, lerMigrations(MIGRATIONS))
    expect(aplicadas).toEqual(['0001_esquema_inicial'])
    expect(versoesAplicadas(db)).toEqual(['0001_esquema_inicial'])
    expect(tabelas()).toEqual(['favoritos', 'fornecedores', 'ofertas', 'schema_migrations', 'usuarios'])
  })

  it('é idempotente: a segunda rodada não aplica nada', () => {
    migrar(db, lerMigrations(MIGRATIONS))
    expect(migrar(db, lerMigrations(MIGRATIONS))).toEqual([])
  })

  it('migration que falha é desfeita inteira e não é registrada', () => {
    const quebrada = { versao: '0002_quebrada', sql: 'CREATE TABLE temporaria (id INTEGER); SELECT * FROM inexistente;' }
    migrar(db, lerMigrations(MIGRATIONS))
    expect(() => migrar(db, [quebrada])).toThrow()
    expect(versoesAplicadas(db)).toEqual(['0001_esquema_inicial'])
    expect(tabelas()).not.toContain('temporaria')
  })

  it('migration que reconstrói tabela não apaga os filhos em cascata', () => {
    prepararBanco(db, MIGRATIONS)
    const usuario = db.prepare("SELECT id FROM usuarios WHERE papel = 'comprador' LIMIT 1").get()?.id
    db.prepare('INSERT INTO favoritos (usuario_id, oferta_id) VALUES (?, 1)').run(Number(usuario))
    const reconstruir = {
      versao: '0002_reconstroi_ofertas',
      sql: `CREATE TABLE ofertas_nova (
              id INTEGER PRIMARY KEY, fornecedor_id INTEGER NOT NULL REFERENCES fornecedores (id),
              nome TEXT, categoria TEXT, unidade TEXT, preco_centavos INTEGER, estoque INTEGER,
              criado_em TEXT, atualizado_em TEXT);
            INSERT INTO ofertas_nova SELECT * FROM ofertas;
            DROP TABLE ofertas;
            ALTER TABLE ofertas_nova RENAME TO ofertas;`,
    }
    expect(migrar(db, [...lerMigrations(MIGRATIONS), reconstruir])).toEqual(['0002_reconstroi_ofertas'])
    expect(db.prepare('SELECT count(*) AS n FROM favoritos').get()?.n).toBe(1)
    expect(db.prepare('PRAGMA foreign_keys').get()?.foreign_keys).toBe(1)
  })

  it('migration que deixa chave estrangeira quebrada é desfeita', () => {
    prepararBanco(db, MIGRATIONS)
    const quebra = { versao: '0002_quebra_fk', sql: 'DELETE FROM fornecedores WHERE id = 1;' }
    expect(() => migrar(db, [...lerMigrations(MIGRATIONS), quebra])).toThrow(/chave\(s\) estrangeira/)
    expect(versoesAplicadas(db)).toEqual(['0001_esquema_inicial'])
    expect(db.prepare('SELECT count(*) AS n FROM fornecedores WHERE id = 1').get()?.n).toBe(1)
  })

  it('recusa seguir se uma migration aplicada foi renomeada no disco', () => {
    migrar(db, lerMigrations(MIGRATIONS))
    const renomeada = { versao: '0001_esquema_base', sql: 'SELECT 1;' }
    expect(() => migrar(db, [renomeada])).toThrow(/foi renomeada/)
  })

  it('recusa arquivo fora do padrão NNNN_nome.sql e números repetidos', () => {
    const dir = mkdtempSync(join(tmpdir(), 'migr-'))
    writeFileSync(join(dir, 'sem_numero.sql'), 'SELECT 1;')
    expect(() => lerMigrations(dir)).toThrow(/fora do padrão/)

    const dir2 = mkdtempSync(join(tmpdir(), 'migr-'))
    writeFileSync(join(dir2, '0001_a.sql'), 'SELECT 1;')
    writeFileSync(join(dir2, '0001_b.sql'), 'SELECT 1;')
    expect(() => lerMigrations(dir2)).toThrow(/mesmo número/)
  })

  it('liga as chaves estrangeiras (PRAGMA foreign_keys = ON)', () => {
    expect(db.prepare('PRAGMA foreign_keys').get()?.foreign_keys).toBe(1)
  })
})

describe('restrições do schema', () => {
  beforeEach(() => {
    migrar(db, lerMigrations(MIGRATIONS))
    db.prepare("INSERT INTO fornecedores (id, nome, cidade, uf, whatsapp) VALUES (1, 'F', 'C', 'SP', '5500900000001')").run()
  })

  const inserirOferta = (preco: number, estoque: number) =>
    db
      .prepare(
        "INSERT INTO ofertas (fornecedor_id, nome, categoria, unidade, preco_centavos, estoque) VALUES (1, 'X', 'Limpeza', 'un', ?, ?)",
      )
      .run(preco, estoque)

  it('recusa preço negativo, estoque negativo e preço não inteiro', () => {
    expect(() => inserirOferta(-1, 0)).toThrow(/CHECK/)
    expect(() => inserirOferta(100, -1)).toThrow(/CHECK/)
    expect(() => inserirOferta(10.5, 0)).toThrow(/CHECK/)
    expect(inserirOferta(0, 0).changes).toBe(1)
  })

  it('recusa papel desconhecido e comprador com fornecedor (ou fornecedor sem)', () => {
    const inserir = db.prepare('INSERT INTO usuarios (nome, papel, fornecedor_id) VALUES (?, ?, ?)')
    expect(() => inserir.run('A', 'admin', null)).toThrow(/CHECK/)
    expect(() => inserir.run('A', 'comprador', 1)).toThrow(/CHECK/)
    expect(() => inserir.run('A', 'fornecedor', null)).toThrow(/CHECK/)
    expect(inserir.run('A', 'comprador', null).changes).toBe(1)
  })

  it('recusa WhatsApp com caractere que não é dígito', () => {
    const inserir = db.prepare("INSERT INTO fornecedores (nome, cidade, uf, whatsapp) VALUES ('G', 'C', 'SP', ?)")
    expect(() => inserir.run('+5500900000002')).toThrow(/CHECK/)
    expect(() => inserir.run('55 00 90000-0002')).toThrow(/CHECK/)
  })

  it('recusa oferta de fornecedor inexistente (chave estrangeira)', () => {
    expect(() =>
      db
        .prepare(
          "INSERT INTO ofertas (fornecedor_id, nome, categoria, unidade, preco_centavos, estoque) VALUES (99, 'X', 'L', 'un', 1, 1)",
        )
        .run(),
    ).toThrow(/FOREIGN KEY/)
  })

  it('apagar a oferta apaga os favoritos dela (ON DELETE CASCADE)', () => {
    const oferta = inserirOferta(100, 1).lastInsertRowid
    const usuario = db.prepare("INSERT INTO usuarios (nome, papel) VALUES ('C', 'comprador')").run().lastInsertRowid
    db.prepare('INSERT INTO favoritos (usuario_id, oferta_id) VALUES (?, ?)').run(usuario, oferta)
    expect(() => db.prepare('INSERT INTO favoritos (usuario_id, oferta_id) VALUES (?, ?)').run(usuario, oferta)).toThrow(
      /UNIQUE|PRIMARY KEY/,
    )
    db.prepare('DELETE FROM ofertas WHERE id = ?').run(oferta)
    expect(db.prepare('SELECT count(*) AS n FROM favoritos').get()?.n).toBe(0)
  })
})

describe('escrever (confere linhas afetadas)', () => {
  it('lança quando a escrita não afeta o número esperado de linhas', () => {
    migrar(db, lerMigrations(MIGRATIONS))
    const atualizar = db.prepare('UPDATE ofertas SET estoque = ? WHERE id = ?')
    expect(() => escrever(atualizar, [1, 12345])).toThrow(/afetou 0 linha/)
  })
})

describe('prepararBanco (auto-inicialização)', () => {
  it('num banco novo migra e semeia; na segunda vez não faz nada', () => {
    expect(prepararBanco(db, MIGRATIONS)).toEqual({ migrou: ['0001_esquema_inicial'], semeou: true })
    expect(prepararBanco(db, MIGRATIONS)).toEqual({ migrou: [], semeou: false })
  })

  it('num arquivo novo em disco também (o caso da demonstração em /tmp)', () => {
    const arquivo = join(mkdtempSync(join(tmpdir(), 'banco-')), 'sub', 'app.db')
    const emDisco = abrirBanco(arquivo)
    try {
      expect(prepararBanco(emDisco, MIGRATIONS).semeou).toBe(true)
    } finally {
      emDisco.close()
    }
    const reaberto = abrirBanco(arquivo)
    try {
      expect(prepararBanco(reaberto, MIGRATIONS)).toEqual({ migrou: [], semeou: false })
    } finally {
      reaberto.close()
    }
  })
})

describe('emTransacao', () => {
  it('relança o erro original e desfaz a transação', () => {
    migrar(db, lerMigrations(MIGRATIONS))
    const original = new Error('falha no meio')
    expect(() =>
      emTransacao(db, () => {
        db.prepare("INSERT INTO fornecedores (nome, cidade, uf, whatsapp) VALUES ('F', 'C', 'SP', '5500900000009')").run()
        throw original
      }),
    ).toThrow(original)
    expect(db.isTransaction).toBe(false)
    expect(db.prepare('SELECT count(*) AS n FROM fornecedores').get()?.n).toBe(0)
  })

  it('mantém o erro original quando o próprio SQL já encerrou a transação', () => {
    expect(() =>
      emTransacao(db, () => {
        db.exec('COMMIT')
        throw new Error('erro de verdade')
      }),
    ).toThrow('erro de verdade')
  })
})

describe('caminhoDoBanco', () => {
  it('usa data/app.db por padrão, relativo à raiz', () => {
    expect(caminhoDoBanco({}, '/raiz')).toBe('/raiz/data/app.db')
  })
  it('respeita DATABASE_PATH absoluto e relativo', () => {
    expect(caminhoDoBanco({ DATABASE_PATH: '/tmp/app.db' }, '/raiz')).toBe('/tmp/app.db')
    expect(caminhoDoBanco({ DATABASE_PATH: 'data/e2e.db' }, '/raiz')).toBe('/raiz/data/e2e.db')
    expect(caminhoDoBanco({ DATABASE_PATH: '  ' }, '/raiz')).toBe('/raiz/data/app.db')
  })
  it('na Vercel, sem DATABASE_PATH, usa o diretório temporário (a raiz é somente leitura)', () => {
    expect(caminhoDoBanco({ VERCEL: '1' }, '/var/task')).toMatch(/^\/tmp\/app\.db$/)
    expect(caminhoDoBanco({ VERCEL: '1', DATABASE_PATH: '/tmp/outro.db' }, '/var/task')).toBe('/tmp/outro.db')
  })
})
