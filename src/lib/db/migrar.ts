// Núcleo do banco: abrir, migrar e semear. Sem `server-only` de propósito: este módulo também é usado
// pelo script `db:reset` (Node puro) e pelos testes (Vitest). O app só chega aqui por `src/lib/db/index.ts`,
// que é `server-only`.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { semear } from '../../../db/seed/semear.ts'
import { escrever } from './escrita.ts'

export type Migration = { versao: string; sql: string }

const PADRAO_ARQUIVO = /^(\d{4})_[a-z0-9_]+\.sql$/

/** Lê as migrations `NNNN_nome.sql` de um diretório, em ordem de versão. */
export function lerMigrations(diretorio: string): Migration[] {
  const arquivos = readdirSync(diretorio).filter((nome) => nome.endsWith('.sql'))
  const migrations: Migration[] = []
  for (const arquivo of arquivos) {
    if (!PADRAO_ARQUIVO.test(arquivo)) {
      throw new Error(`Migration com nome fora do padrão NNNN_nome.sql: ${arquivo}`)
    }
    migrations.push({ versao: arquivo.replace(/\.sql$/, ''), sql: readFileSync(join(diretorio, arquivo), 'utf8') })
  }
  migrations.sort((a, b) => a.versao.localeCompare(b.versao))
  for (let i = 1; i < migrations.length; i++) {
    if (migrations[i]!.versao.slice(0, 4) === migrations[i - 1]!.versao.slice(0, 4)) {
      throw new Error(`Duas migrations com o mesmo número: ${migrations[i - 1]!.versao} e ${migrations[i]!.versao}`)
    }
  }
  return migrations
}

/** Abre (ou cria) o banco com as pragmas do projeto. `:memory:` serve para os testes. */
export function abrirBanco(caminho: string): DatabaseSync {
  if (caminho !== ':memory:') mkdirSync(dirname(caminho), { recursive: true })
  const db = new DatabaseSync(caminho)
  db.exec('PRAGMA foreign_keys = ON')
  db.exec('PRAGMA busy_timeout = 5000')
  if (caminho !== ':memory:') db.exec('PRAGMA journal_mode = WAL')
  return db
}

/** Executa `fn` numa transação de escrita; desfaz tudo se lançar. */
export function emTransacao<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const resultado = fn()
    db.exec('COMMIT')
    return resultado
  } catch (erro) {
    // O SQLite pode já ter desfeito a transação sozinho (disco cheio, E/S): o ROLLBACK então falha.
    // O erro que importa é o original; a falha do ROLLBACK vai junto como causa, sem substituí-lo.
    if (db.isTransaction) {
      try {
        db.exec('ROLLBACK')
      } catch (erroRollback) {
        throw new Error(`Falha ao desfazer a transação depois de: ${String(erro)}`, {
          cause: { original: erro, rollback: erroRollback },
        })
      }
    }
    throw erro
  }
}

function garantirTabelaDeControle(db: DatabaseSync): void {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    versao     TEXT PRIMARY KEY,
    aplicada_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`)
}

/** Versões já aplicadas, em ordem. */
export function versoesAplicadas(db: DatabaseSync): string[] {
  garantirTabelaDeControle(db)
  return db
    .prepare('SELECT versao FROM schema_migrations ORDER BY versao')
    .all()
    .map((linha) => String(linha.versao))
}

/**
 * Aplica, em ordem, as migrations ainda não registradas. Cada uma roda na sua transação junto com o
 * registro em `schema_migrations`. Devolve as versões aplicadas agora.
 */
export function migrar(db: DatabaseSync, migrations: Migration[]): string[] {
  garantirTabelaDeControle(db)
  conferirNomesAplicados(versoesAplicadas(db), migrations)
  const aplicadasAgora: string[] = []
  // `PRAGMA foreign_keys` é ignorado dentro de transação: desliga antes, para uma migration que
  // reconstrói tabela (CREATE nova; INSERT; DROP antiga; RENAME) não apagar filhos em cascata.
  // A integridade é conferida por `foreign_key_check` antes de cada COMMIT.
  db.exec('PRAGMA foreign_keys = OFF')
  try {
    for (const migration of migrations) {
      const aplicou = emTransacao(db, () => {
        // Reconsulta dentro da transação: outro processo pode ter aplicado enquanto esperávamos o lock.
        const ja = db.prepare('SELECT 1 FROM schema_migrations WHERE versao = ?').get(migration.versao)
        if (ja) return false
        db.exec(migration.sql)
        const violacoes = db.prepare('PRAGMA foreign_key_check').all()
        if (violacoes.length > 0) {
          throw new Error(`Migration ${migration.versao} deixou ${violacoes.length} chave(s) estrangeira(s) quebrada(s)`)
        }
        escrever(db.prepare('INSERT INTO schema_migrations (versao) VALUES (?)'), [migration.versao])
        return true
      })
      if (aplicou) aplicadasAgora.push(migration.versao)
    }
  } finally {
    db.exec('PRAGMA foreign_keys = ON')
  }
  return aplicadasAgora
}

/**
 * Recusa seguir se uma migration já aplicada foi renomeada no disco (mesmo número, outro nome):
 * sem isto ela pareceria nova e rodaria de novo sobre o schema existente.
 */
function conferirNomesAplicados(aplicadas: string[], migrations: Migration[]): void {
  const noDisco = new Map(migrations.map((m) => [m.versao.slice(0, 4), m.versao]))
  for (const versao of aplicadas) {
    const nome = noDisco.get(versao.slice(0, 4))
    if (nome !== undefined && nome !== versao) {
      throw new Error(`A migration aplicada ${versao} foi renomeada para ${nome}; volte o nome do arquivo.`)
    }
  }
}

/** O banco está vazio quando não há nenhum usuário (o seed sempre cria usuários). */
export function bancoVazio(db: DatabaseSync): boolean {
  const linha = db.prepare('SELECT count(*) AS total FROM usuarios').get()
  return Number(linha?.total ?? 0) === 0
}

/**
 * Deixa o banco pronto para uso: aplica migrations pendentes e, se não houver dados, semeia.
 * É idempotente e seguro com dois processos abrindo o mesmo arquivo (o seed roda sob `BEGIN IMMEDIATE`
 * e reconfere se o banco continua vazio).
 */
export function prepararBanco(db: DatabaseSync, diretorioMigrations: string): { migrou: string[]; semeou: boolean } {
  const migrou = migrar(db, lerMigrations(diretorioMigrations))
  const semeou = emTransacao(db, () => {
    if (!bancoVazio(db)) return false
    semear(db)
    return true
  })
  return { migrou, semeou }
}
