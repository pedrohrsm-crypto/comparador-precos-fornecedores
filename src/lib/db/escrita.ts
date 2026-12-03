import type { SQLInputValue, StatementSync } from 'node:sqlite'

/**
 * Executa uma escrita e confere o número de linhas afetadas (regra inegociável do projeto).
 * Lança se `changes` for diferente do esperado, para a transação em volta ser desfeita.
 */
export function escrever(
  stmt: StatementSync,
  parametros: SQLInputValue[],
  linhasEsperadas = 1,
): { changes: number; lastInsertRowid: number } {
  const { changes, lastInsertRowid } = stmt.run(...parametros)
  if (Number(changes) !== linhasEsperadas) {
    throw new Error(`Escrita afetou ${changes} linha(s); esperado ${linhasEsperadas}: ${stmt.sourceSQL}`)
  }
  return { changes: Number(changes), lastInsertRowid: Number(lastInsertRowid) }
}
