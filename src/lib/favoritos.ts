// Favoritos do comprador: favorito é de oferta, não de grupo. A guarda `podeFavoritar` vale aqui,
// na camada que escreve, e não só na tela (a Server Action é um endpoint público).
import type { DatabaseSync } from 'node:sqlite'
import { podeFavoritar, type UsuarioAcesso } from './acesso.ts'
import { modoSomenteLeitura } from './demo.ts'
import { escrever } from './db/escrita.ts'
import { lerOfertas, type OfertaComFornecedor } from './ofertas/leitura.ts'

export type ResultadoFavoritar = { ok: true; favorito: boolean } | { ok: false; motivo: 'proibido' | 'nao-encontrada' | 'somente-leitura' }

/**
 * Alterna o favorito da oferta: favorita se não era, remove se era. Só comprador; oferta que não
 * existe (ou foi excluída) é recusada. Cada passo é uma instrução só, então um clique duplo
 * sempre termina em um dos dois estados.
 */
export function alternarFavorito(db: DatabaseSync, usuario: UsuarioAcesso | null, ofertaId: number): ResultadoFavoritar {
  if (usuario === null || !podeFavoritar(usuario)) return { ok: false, motivo: 'proibido' }
  // Demonstração pública: favoritar e remover são escritas, e nenhuma delas passa.
  if (modoSomenteLeitura()) return { ok: false, motivo: 'somente-leitura' }
  if (!Number.isSafeInteger(ofertaId)) return { ok: false, motivo: 'nao-encontrada' }

  const removidos = db.prepare('DELETE FROM favoritos WHERE usuario_id = ? AND oferta_id = ?').run(usuario.id, ofertaId)
  if (Number(removidos.changes) === 1) return { ok: true, favorito: false }

  if (db.prepare('SELECT 1 FROM ofertas WHERE id = ?').get(ofertaId) === undefined) {
    return { ok: false, motivo: 'nao-encontrada' }
  }
  escrever(db.prepare('INSERT INTO favoritos (usuario_id, oferta_id) VALUES (?, ?)'), [usuario.id, ofertaId])
  return { ok: true, favorito: true }
}

/** Ids das ofertas que o usuário favoritou (para marcar os botões). */
export function idsFavoritos(db: DatabaseSync, usuarioId: number): Set<number> {
  const linhas = db.prepare('SELECT oferta_id FROM favoritos WHERE usuario_id = ?').all(usuarioId)
  return new Set(linhas.map((linha) => Number(linha.oferta_id)))
}

/** As ofertas favoritas com preço e estoque de agora, a favoritada há menos tempo primeiro. */
export function listarFavoritos(db: DatabaseSync, usuarioId: number): OfertaComFornecedor[] {
  const ordem = db
    .prepare('SELECT oferta_id FROM favoritos WHERE usuario_id = ? ORDER BY criado_em DESC, rowid DESC')
    .all(usuarioId)
    .map((linha) => Number(linha.oferta_id))
  const porId = new Map(lerOfertas(db, { ids: ordem }).map((oferta) => [oferta.id, oferta]))
  return ordem.flatMap((id) => {
    const oferta = porId.get(id)
    return oferta ? [oferta] : []
  })
}
