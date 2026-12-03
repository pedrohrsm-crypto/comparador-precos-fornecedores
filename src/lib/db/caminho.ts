import { tmpdir } from 'node:os'
import { isAbsolute, join } from 'node:path'

/**
 * Caminho do arquivo do banco: `DATABASE_PATH` (absoluto ou relativo à raiz) ou `data/app.db`.
 * Na Vercel (`VERCEL` definido) a raiz é somente leitura: sem `DATABASE_PATH`, o padrão vira `/tmp/app.db`.
 */
export function caminhoDoBanco(env: Record<string, string | undefined> = process.env, raiz = process.cwd()): string {
  const valor = env.DATABASE_PATH?.trim() || (env.VERCEL ? join(tmpdir(), 'app.db') : 'data/app.db')
  if (valor === ':memory:') return valor
  // O arquivo do banco é dado de execução, não código: fica fora do rastreamento de arquivos do build.
  return isAbsolute(valor) ? valor : join(/* turbopackIgnore: true */ raiz, valor)
}

/** Diretório das migrations SQL (incluído no rastreamento do build por `next.config.ts`). */
export function diretorioMigrations(raiz = process.cwd()): string {
  return join(raiz, 'db', 'migrations')
}
