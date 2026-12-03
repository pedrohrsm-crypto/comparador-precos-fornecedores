import 'server-only'
import type { DatabaseSync } from 'node:sqlite'
import { caminhoDoBanco, diretorioMigrations } from './caminho.ts'
import { abrirBanco, prepararBanco } from './migrar.ts'

// Uma conexão por processo. Em desenvolvimento o módulo é recarregado a cada edição; guardar em
// globalThis evita abrir uma conexão nova a cada recarga.
const global = globalThis as typeof globalThis & { __bancoComparador?: DatabaseSync }

/**
 * Conexão do app. Na primeira chamada abre o arquivo e, se for novo ou vazio, migra e semeia
 * (auto-inicialização usada pela demonstração, com `DATABASE_PATH=/tmp/app.db`).
 */
export function banco(): DatabaseSync {
  if (!global.__bancoComparador) {
    const db = abrirBanco(caminhoDoBanco())
    try {
      prepararBanco(db, diretorioMigrations())
    } catch (erro) {
      db.close()
      throw erro
    }
    global.__bancoComparador = db
  }
  return global.__bancoComparador
}
